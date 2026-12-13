import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { processReferralReward } from "@/lib/referral"
import { sendBookingNotification } from "@/lib/notifications/index"
import { ensureProviderPayoutsForBooking } from "@/lib/autoCompleteBookings"

const verifySchema = z.object({
  bookingId: z.string().trim().min(1),
  razorpay_order_id: z.string().trim().optional(),
  razorpay_payment_id: z.string().trim().optional(),
  razorpay_signature: z.string().trim().optional(),
  isZeroAmount: z.boolean().optional(),
  paymentStage: z.enum(["INITIAL", "BALANCE"]).optional(),
})

class VerifyError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = verifySchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid verification payload" }, { status: 400 })
    }

    const {
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      isZeroAmount,
      paymentStage,
    } = parsed.data

    const preBooking = await prisma.booking.findFirst({
      where: { id: bookingId, userId: session.user.id },
      select: {
        id: true,
        status: true,
        planType: true,
        depositAmount: true,
        totalAmount: true,
        walletApplied: true,
        paidAmount: true,
        balanceDue: true,
      },
    })

    if (!preBooking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 })
    }

    // Resolve whether this is INITIAL or BALANCE capture
    let resolvedStage: "INITIAL" | "BALANCE" = paymentStage ?? "INITIAL"
    if (
      !paymentStage &&
      preBooking.status === "CONFIRMED" &&
      Number(preBooking.balanceDue) > 0 &&
      !isZeroAmount &&
      razorpay_order_id
    ) {
      const pendingBalancePayment = await prisma.payment.findFirst({
        where: {
          bookingId,
          gatewayOrderId: razorpay_order_id,
          status: "PENDING",
          isPartial: false,
        },
        select: { amount: true },
      })
      if (
        pendingBalancePayment &&
        Math.abs(Number(pendingBalancePayment.amount) - Number(preBooking.balanceDue)) <= 1
      ) {
        resolvedStage = "BALANCE"
      }
    }

    const expectedChargeAmount =
      resolvedStage === "BALANCE"
        ? Math.max(0, Number(preBooking.balanceDue))
        : preBooking.planType === "lock999"
          ? Math.max(
              0,
              Number(preBooking.depositAmount) -
                Number(preBooking.walletApplied) -
                Number(preBooking.paidAmount)
            )
          : Math.max(0, Number(preBooking.totalAmount) - Number(preBooking.paidAmount))

    if (!isZeroAmount) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return NextResponse.json({ error: "Missing payment details" }, { status: 400 })
      }

      const secret = process.env.RAZORPAY_KEY_SECRET
      if (!secret) {
        console.error("Payment verification error: RAZORPAY_KEY_SECRET is not configured")
        return NextResponse.json(
          { error: "Payment gateway credentials error" },
          { status: 500 }
        )
      }

      const expectedSignature = crypto
        .createHmac("sha256", secret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex")

      const expectedBuf = Buffer.from(expectedSignature)
      const actualBuf = Buffer.from(razorpay_signature)

      if (
        expectedBuf.length !== actualBuf.length ||
        !crypto.timingSafeEqual(expectedBuf, actualBuf)
      ) {
        return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 })
      }
    } else if (expectedChargeAmount > 0) {
      return NextResponse.json({ error: "Booking requires payment" }, { status: 400 })
    }

    if (resolvedStage === "BALANCE") {
      const balanceResult = await prisma.$transaction(async (tx) => {
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: {
            user: { select: { name: true, email: true, phone: true } },
            package: {
              select: {
                title: true,
                providerId: true,
                provider: { select: { userId: true } },
              },
            },
            payments: true,
          },
        })

        if (!booking) {
          throw new VerifyError("Booking not found", 404)
        }

        if (booking.status !== "CONFIRMED") {
          throw new VerifyError(
            `Balance payment requires a CONFIRMED booking (current: ${booking.status})`,
            409
          )
        }

        const alreadyMatched = booking.payments.some(
          (p) =>
            p.gatewayOrderId === razorpay_order_id &&
            p.gatewayPaymentId === razorpay_payment_id &&
            p.status === "SUCCESS"
        )
        if (alreadyMatched) {
          return { booking, alreadyCaptured: true }
        }

        if (Number(booking.balanceDue) <= 0) {
          throw new VerifyError("No balance due on this booking", 409)
        }

        const paymentRecord = await tx.payment.findFirst({
          where: { bookingId, gatewayOrderId: razorpay_order_id },
        })

        if (!paymentRecord) {
          throw new VerifyError("Order does not belong to this booking", 400)
        }

        if (Math.abs(Number(paymentRecord.amount) - Number(booking.balanceDue)) > 1) {
          throw new VerifyError(
            "Payment record verification failed: balance amount discrepancy detected",
            400
          )
        }

        const claimedPayment = await tx.payment.updateMany({
          where: { id: paymentRecord.id, status: "PENDING" },
          data: {
            gatewayPaymentId: razorpay_payment_id,
            status: "SUCCESS",
          },
        })

        if (claimedPayment.count === 0) {
          const refreshedPayment = await tx.payment.findUnique({
            where: { id: paymentRecord.id },
          })
          const refreshedBooking = await tx.booking.findUnique({
            where: { id: bookingId },
          })
          if (
            refreshedPayment?.status === "SUCCESS" &&
            refreshedPayment.gatewayPaymentId === razorpay_payment_id &&
            refreshedBooking
          ) {
            return { booking: refreshedBooking, alreadyCaptured: true }
          }
          throw new VerifyError("Payment order already processed or expired", 409)
        }

        await tx.paymentTransaction.create({
          data: {
            paymentId: paymentRecord.id,
            bookingId,
            type: "BALANCE_CAPTURED",
            amount: paymentRecord.amount,
            gatewayOrderId: razorpay_order_id,
            gatewayPaymentId: razorpay_payment_id,
          },
        })

        const paidIncrement = Number(paymentRecord.amount)
        const bookingClaim = await tx.booking.updateMany({
          where: { id: bookingId, status: "CONFIRMED", balanceDue: { gt: 0 } },
          data: {
            paidAmount: { increment: paidIncrement },
            balanceDue: 0,
          },
        })

        if (bookingClaim.count === 0) {
          throw new VerifyError(
            "Balance already captured or booking is no longer confirmed",
            409
          )
        }

        const updatedBooking = await tx.booking.findUniqueOrThrow({
          where: { id: bookingId },
        })

        await ensureProviderPayoutsForBooking(tx, bookingId)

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

        return { booking: updatedBooking, alreadyCaptured: false }
      })

      if (!balanceResult.alreadyCaptured) {
        await processReferralReward(bookingId)
      }

      return NextResponse.json({
        success: true,
        booking: balanceResult.booking,
        paymentStage: "BALANCE",
      })
    }

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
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
          payments: true,
          couponRedemptions: {
            where: { status: "PENDING" },
            include: { coupon: true },
          },
        },
      })

      if (!booking) {
        throw new VerifyError("Booking not found", 404)
      }

      if (booking.status === "CONFIRMED") {
        if (isZeroAmount) {
          if (expectedChargeAmount <= 0) {
            return { booking, alreadyConfirmed: true }
          }
          throw new VerifyError("Booking is already confirmed", 409)
        }

        const alreadyMatched = booking.payments.some(
          (p) =>
            p.gatewayOrderId === razorpay_order_id &&
            p.gatewayPaymentId === razorpay_payment_id &&
            p.status === "SUCCESS"
        )
        if (alreadyMatched) {
          return { booking, alreadyConfirmed: true }
        }
        throw new VerifyError("Booking already confirmed with another payment", 409)
      }

      if (booking.status !== "PENDING") {
        throw new VerifyError(
          `Cannot verify payment for a booking in ${booking.status} state`,
          409
        )
      }

      let paidIncrement = 0
      if (!isZeroAmount) {
        const paymentRecord = await tx.payment.findFirst({
          where: { bookingId, gatewayOrderId: razorpay_order_id },
        })

        if (!paymentRecord) {
          throw new VerifyError("Order does not belong to this booking", 400)
        }

        if (Math.abs(Number(paymentRecord.amount) - expectedChargeAmount) > 1) {
          throw new VerifyError(
            "Payment record verification failed: amount discrepancy detected",
            400
          )
        }

        const claimedPayment = await tx.payment.updateMany({
          where: { id: paymentRecord.id, status: "PENDING" },
          data: {
            gatewayPaymentId: razorpay_payment_id,
            status: "SUCCESS",
          },
        })

        if (claimedPayment.count === 0) {
          throw new VerifyError("Payment order already processed or expired", 409)
        }

        await tx.paymentTransaction.create({
          data: {
            paymentId: paymentRecord.id,
            bookingId,
            type: "CAPTURED",
            amount: paymentRecord.amount,
            gatewayOrderId: razorpay_order_id,
            gatewayPaymentId: razorpay_payment_id,
          },
        })

        paidIncrement = Number(paymentRecord.amount)
      }

      // Debit wallet only if not already debited at booking creation
      const walletApplied = Number(booking.walletApplied)
      if (!booking.walletDebited && walletApplied > 0) {
        const walletDebit = await tx.wallet.updateMany({
          where: { userId: booking.userId, balance: { gte: walletApplied } },
          data: { balance: { decrement: walletApplied } },
        })
        if (walletDebit.count === 0) {
          throw new VerifyError("Insufficient wallet balance to complete checkout", 400)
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

      const bookingClaim = await tx.booking.updateMany({
        where: { id: bookingId, status: "PENDING" },
        data: {
          status: "CONFIRMED",
          paidAmount: { increment: paidIncrement },
          walletDebited: booking.walletDebited || walletApplied > 0,
        },
      })

      if (bookingClaim.count === 0) {
        throw new VerifyError("Booking already confirmed or cancelled", 409)
      }

      const updatedBooking = await tx.booking.findUniqueOrThrow({
        where: { id: bookingId },
      })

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
          originalPrice,
          discountAmount: totalDiscount,
          discountFundedBy: fundedBy,
          originalCommission,
          adjustedCommission,
          adjustedPayout,
          isActive: true,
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

      const formattedPaid = `₹${Math.round(paidIncrement).toLocaleString("en-IN")}`
      await tx.appNotification.create({
        data: {
          userId: booking.userId,
          category: "BOOKING",
          title: `Booking Confirmed: ${booking.package.title}`,
          body:
            booking.planType === "lock999" && Number(booking.balanceDue) > 0
              ? `Your seat is locked with ${formattedPaid}. Remaining balance ₹${Math.round(Number(booking.balanceDue)).toLocaleString("en-IN")} is due before departure.`
              : `Payment of ${formattedPaid} confirmed for ${booking.travelers} traveler(s).`,
          href: "/bookings",
        },
      })

      const providerUserId = booking.package.provider?.userId
      if (providerUserId && providerUserId !== booking.userId) {
        await tx.appNotification.create({
          data: {
            userId: providerUserId,
            category: "BOOKING",
            title: `New Confirmed Booking: ${booking.package.title}`,
            body: `${booking.user.name || "A traveler"} booked ${booking.travelers} spot(s) (${formattedPaid} captured).`,
            href: "/provider/bookings",
          },
        })
      }

      return {
        booking: updatedBooking,
        alreadyConfirmed: false,
        notifyContext: {
          toEmail: booking.user.email,
          toPhone: booking.user.phone,
          travelerName: booking.user.name,
          packageTitle: booking.package.title,
          amountPaid: paidIncrement,
          planType: booking.planType,
          balanceDue: Number(booking.balanceDue),
        },
      }
    })

    if (!result.alreadyConfirmed) {
      await processReferralReward(bookingId)
      if (result.notifyContext) {
        sendBookingNotification({
          ...result.notifyContext,
          bookingId,
        }).catch(() => null)
      }
    }

    return NextResponse.json({
      success: true,
      booking: result.booking,
      paymentStage: "INITIAL",
    })
  } catch (error: unknown) {
    if (error instanceof VerifyError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    console.error("Verify payment error:", error)
    return NextResponse.json({ error: "Payment verification failed" }, { status: 500 })
  }
}
