import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import crypto from "crypto"

interface RazorpayWebhookPayload {
  event?: string
  payload?: {
    payment?: {
      entity?: {
        id?: string
        order_id?: string
        amount?: number
        status?: string
        method?: string
        error_description?: string
      }
    }
    refund?: {
      entity?: {
        id?: string
        payment_id?: string
        amount?: number
      }
    }
    order?: {
      entity?: {
        id?: string
        receipt?: string
      }
    }
  }
}
import { processReferralReward } from "@/lib/referral"
import { sendBookingNotification } from "@/lib/notifications/index"
import { ensureProviderPayoutsForBooking } from "@/lib/autoCompleteBookings"

class WebhookRaceError extends Error {}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text()
    const signature = req.headers.get("x-razorpay-signature")?.trim()
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim()

    if (!webhookSecret) {
      console.error("Razorpay webhook error: RAZORPAY_WEBHOOK_SECRET is not configured.")
      return NextResponse.json({ error: "Webhook secret not configured" }, { status: 500 })
    }

    if (!signature) {
      return NextResponse.json({ error: "Missing x-razorpay-signature header" }, { status: 401 })
    }

    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex")

    const expectedBuf = Buffer.from(expectedSignature)
    const actualBuf = Buffer.from(signature)

    if (
      expectedBuf.length !== actualBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, actualBuf)
    ) {
      console.warn("Razorpay webhook invalid signature attempt rejected.")
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 })
    }

    let payload: RazorpayWebhookPayload
    try {
      payload = JSON.parse(rawBody) as RazorpayWebhookPayload
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 })
    }

    const event: string = typeof payload?.event === "string" ? payload.event : "unknown"
    const headerEventId = req.headers.get("x-razorpay-event-id")?.trim()
    const eventId =
      headerEventId || crypto.createHash("sha256").update(rawBody).digest("hex")

    const txResult = await prisma.$transaction(async (tx) => {
      // Idempotent webhook deduplication
      const existingEvent = await tx.paymentWebhookEvent.findUnique({
        where: { eventId },
        select: { id: true },
      })
      if (existingEvent) {
        return { duplicate: true, confirmedBookingId: null as string | null, notifyContext: null as {
          toEmail?: string | null
          toPhone?: string | null
          travelerName?: string | null
          packageTitle: string
          amountPaid: number
          planType: string
          balanceDue: number
        } | null }
      }

      await tx.paymentWebhookEvent.create({
        data: {
          eventId,
          eventType: event,
          payload: payload as unknown as Prisma.InputJsonValue,
        },
      })

      let confirmedBookingId: string | null = null
      let notifyContext: {
        toEmail?: string | null
        toPhone?: string | null
        travelerName?: string | null
        packageTitle: string
        amountPaid: number
        planType: string
        balanceDue: number
      } | null = null

      if (event === "payment.captured" || event === "order.paid") {
        const paymentEntity = payload.payload?.payment?.entity
        const orderEntity = payload.payload?.order?.entity
        const orderId: string | undefined = paymentEntity?.order_id || orderEntity?.id
        const paymentId: string | undefined = paymentEntity?.id

        if (!orderId) {
          return { duplicate: false, warning: "No order ID found in webhook payload", confirmedBookingId: null, notifyContext: null }
        }

        const paymentRecord = await tx.payment.findFirst({
          where: { gatewayOrderId: orderId },
        })

        let targetBookingId = paymentRecord?.bookingId
        if (!targetBookingId && orderEntity?.receipt) {
          const directBooking = await tx.booking.findUnique({
            where: { id: String(orderEntity.receipt) },
            select: { id: true },
          })
          if (directBooking) {
            targetBookingId = directBooking.id
          }
        }

        if (!targetBookingId) {
          return { duplicate: false, warning: "Booking not found for order", confirmedBookingId: null, notifyContext: null }
        }

        const booking = await tx.booking.findUnique({
          where: { id: targetBookingId },
          include: {
            user: { select: { name: true, email: true, phone: true } },
            package: {
              select: {
                title: true,
                pricePerPerson: true,
                providerId: true,
                provider: { select: { userId: true } },
              },
            },
            couponRedemptions: {
              where: { status: "PENDING" },
              include: { coupon: true },
            },
          },
        })

        if (!booking) {
          return { duplicate: false, confirmedBookingId: null, notifyContext: null }
        }

        // Handle BALANCE capture when a Payment row has isPartial: false on a CONFIRMED booking with balanceDue > 0
        if (
          booking.status === "CONFIRMED" &&
          Number(booking.balanceDue) > 0 &&
          paymentRecord &&
          !paymentRecord.isPartial
        ) {
          if (Math.abs(Number(paymentRecord.amount) - Number(booking.balanceDue)) > 1) {
            return { duplicate: false, warning: "Balance amount mismatch", confirmedBookingId: null, notifyContext: null }
          }

          const claimedPayment = await tx.payment.updateMany({
            where: { id: paymentRecord.id, status: "PENDING" },
            data: {
              gatewayPaymentId: paymentId || paymentRecord.gatewayPaymentId,
              status: "SUCCESS",
            },
          })

          if (claimedPayment.count === 0) {
            return { duplicate: false, confirmedBookingId: null, notifyContext: null }
          }

          const paidIncrement = Number(paymentRecord.amount)
          const claimedBooking = await tx.booking.updateMany({
            where: { id: booking.id, status: "CONFIRMED", balanceDue: { gt: 0 } },
            data: {
              paidAmount: { increment: paidIncrement },
              balanceDue: 0,
            },
          })

          if (claimedBooking.count === 0) {
            throw new WebhookRaceError(`Balance already captured for booking ${booking.id}`)
          }

          await tx.paymentTransaction.create({
            data: {
              paymentId: paymentRecord.id,
              bookingId: booking.id,
              type: "BALANCE_WEBHOOK_CAPTURED",
              amount: paidIncrement,
              gatewayOrderId: orderId,
              gatewayPaymentId: paymentId ?? null,
              rawPayload: payload as unknown as Prisma.InputJsonValue,
            },
          })

          await ensureProviderPayoutsForBooking(tx, booking.id)

          const formattedPaid = `₹${Math.round(paidIncrement).toLocaleString("en-IN")}`
          await tx.appNotification.create({
            data: {
              userId: booking.userId,
              category: "BOOKING",
              title: `Balance Paid: ${booking.package.title}`,
              body: `Final balance payment of ${formattedPaid} received. Your trip is fully paid!`,
              href: "/bookings",
            },
          })

          const providerUserId = booking.package.provider?.userId
          if (providerUserId && providerUserId !== booking.userId) {
            await tx.appNotification.create({
              data: {
                userId: providerUserId,
                category: "BOOKING",
                title: `Balance Received: ${booking.package.title}`,
                body: `Traveler completed remaining balance payment of ${formattedPaid}.`,
                href: "/provider/bookings",
              },
            })
          }

          confirmedBookingId = booking.id
          notifyContext = {
            toEmail: booking.user.email,
            toPhone: booking.user.phone,
            travelerName: booking.user.name,
            packageTitle: booking.package.title,
            amountPaid: paidIncrement,
            planType: booking.planType,
            balanceDue: 0,
          }
        } else if (booking.status === "PENDING") {
          const paidAmount = paymentRecord
            ? Number(paymentRecord.amount)
            : paymentEntity?.amount
              ? Number(paymentEntity.amount) / 100
              : Number(booking.totalAmount)

          if (paymentRecord) {
            const claimedPayment = await tx.payment.updateMany({
              where: { id: paymentRecord.id, status: "PENDING" },
              data: {
                gatewayPaymentId: paymentId || paymentRecord.gatewayPaymentId,
                status: "SUCCESS",
              },
            })

            if (claimedPayment.count === 0) {
              return { duplicate: false, confirmedBookingId: null, notifyContext: null }
            }
          }

          await tx.paymentTransaction.create({
            data: {
              paymentId: paymentRecord?.id ?? null,
              bookingId: booking.id,
              type: "WEBHOOK_CAPTURED",
              amount: paidAmount,
              gatewayOrderId: orderId,
              gatewayPaymentId: paymentId ?? null,
              rawPayload: payload as unknown as Prisma.InputJsonValue,
            },
          })

          const walletApplied = Number(booking.walletApplied)
          if (!booking.walletDebited && walletApplied > 0) {
            const walletDebit = await tx.wallet.updateMany({
              where: { userId: booking.userId, balance: { gte: walletApplied } },
              data: { balance: { decrement: walletApplied } },
            })
            if (walletDebit.count === 0) {
              throw new Error(
                `Insufficient wallet balance for booking ${booking.id}: expected ₹${walletApplied}`
              )
            }
            const userWallet = await tx.wallet.findUnique({
              where: { userId: booking.userId },
              select: { id: true },
            })
            if (userWallet) {
              await tx.walletTransaction.create({
                data: {
                  walletId: userWallet.id,
                  type: "DEBIT",
                  amount: walletApplied,
                  source: "BOOKING_REDEMPTION",
                  bookingId: booking.id,
                },
              })
            }
          }

          const claimedBooking = await tx.booking.updateMany({
            where: { id: booking.id, status: "PENDING" },
            data: {
              status: "CONFIRMED",
              paidAmount: { increment: paidAmount },
              walletDebited: booking.walletDebited || walletApplied > 0,
            },
          })

          if (claimedBooking.count === 0) {
            throw new WebhookRaceError(`Booking ${booking.id} already confirmed or cancelled`)
          }

          const redemption = booking.couponRedemptions[0]
          if (redemption) {
            const redemptionClaim = await tx.couponRedemption.updateMany({
              where: { id: redemption.id, status: "PENDING" },
              data: { status: "CONFIRMED" },
            })

            if (redemptionClaim.count === 1) {
              await tx.coupon.update({
                where: { id: redemption.couponId },
                data: {
                  budgetSpent: { increment: redemption.discountAmountApplied },
                },
              })
            }
          }

          const policySetting = await tx.systemSetting.findUnique({
            where: { key: "COMMISSION_POLICY" },
          })
          const commissionPolicy = policySetting?.value || "COMMISSION_ON_GROSS"

          const originalPrice = Number(booking.package.pricePerPerson) * booking.travelers
          const originalCommission = originalPrice * 0.1
          const couponDiscount = Number(booking.couponDiscount)
          const bankOfferDiscount = Number(booking.bankOfferDiscount)
          const totalDiscount = couponDiscount + bankOfferDiscount
          const fundedBy = redemption ? redemption.coupon.fundedBy : "ADMIN"

          let adjustedCommission = originalCommission
          let adjustedPayout = originalPrice * 0.9

          if (totalDiscount > 0) {
            if (fundedBy === "ADMIN") {
              adjustedCommission = Math.max(0, originalCommission - totalDiscount)
              adjustedPayout = originalPrice * 0.9
            } else if (fundedBy === "PROVIDER") {
              const providerAbsorbed = couponDiscount
              const platformAbsorbed = bankOfferDiscount
              if (commissionPolicy === "COMMISSION_ON_GROSS") {
                adjustedCommission = Math.max(0, originalCommission - platformAbsorbed)
                adjustedPayout = Math.max(0, originalPrice * 0.9 - providerAbsorbed)
              } else {
                adjustedCommission = Math.max(
                  0,
                  (originalPrice - providerAbsorbed) * 0.1 - platformAbsorbed
                )
                adjustedPayout = Math.max(0, (originalPrice - providerAbsorbed) * 0.9)
              }
            }
          }

          await tx.commissionAdjustment.upsert({
            where: { bookingId: booking.id },
            update: {
              isActive: true,
              originalPrice,
              discountAmount: totalDiscount,
              discountFundedBy: fundedBy,
              originalCommission,
              adjustedCommission,
              adjustedPayout,
            },
            create: {
              bookingId: booking.id,
              providerId: booking.package.providerId,
              originalPrice,
              discountAmount: totalDiscount,
              discountFundedBy: fundedBy,
              originalCommission,
              adjustedCommission,
              adjustedPayout,
              isActive: true,
            },
          })

          await ensureProviderPayoutsForBooking(tx, booking.id)

          confirmedBookingId = booking.id
          notifyContext = {
            toEmail: booking.user.email,
            toPhone: booking.user.phone,
            travelerName: booking.user.name,
            packageTitle: booking.package.title,
            amountPaid: paidAmount,
            planType: booking.planType,
            balanceDue: Number(booking.balanceDue),
          }
        } else {
          return { duplicate: false, confirmedBookingId: null, notifyContext: null }
        }
      } else if (event === "payment.failed") {
        const paymentEntity = payload.payload?.payment?.entity
        const orderId: string | undefined = paymentEntity?.order_id
        const paymentId: string | undefined = paymentEntity?.id
        if (orderId) {
          const paymentRecord = await tx.payment.findFirst({
            where: { gatewayOrderId: orderId },
          })
          if (paymentRecord && paymentRecord.status === "PENDING") {
            const failedClaim = await tx.payment.updateMany({
              where: { id: paymentRecord.id, status: "PENDING" },
              data: { status: "FAILED" },
            })
            if (failedClaim.count === 1) {
              await tx.paymentTransaction.create({
                data: {
                  paymentId: paymentRecord.id,
                  bookingId: paymentRecord.bookingId,
                  type: "FAILED",
                  amount: paymentRecord.amount,
                  gatewayOrderId: orderId,
                  gatewayPaymentId: paymentId ?? null,
                  rawPayload: payload as unknown as Prisma.InputJsonValue,
                },
              })
            }
          }
        }
      }

      return { duplicate: false, confirmedBookingId, notifyContext }
    })

    if (txResult.confirmedBookingId) {
      await processReferralReward(txResult.confirmedBookingId).catch((err) => {
        console.error("[Razorpay Webhook] Referral reward processing error:", err)
      })
      if (txResult.notifyContext) {
        sendBookingNotification({
          ...txResult.notifyContext,
          bookingId: txResult.confirmedBookingId,
        }).catch(() => null)
      }
    }

    return NextResponse.json({
      received: true,
      ...(txResult.duplicate ? { duplicate: true } : {}),
    })
  } catch (error: unknown) {
    if (error instanceof WebhookRaceError) {
      return NextResponse.json({ received: true, skipped: true })
    }
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json({ received: true, duplicate: true })
    }
    console.error("[Razorpay Webhook] Handler error:", error)
    return NextResponse.json({ error: "Webhook processing error" }, { status: 500 })
  }
}
