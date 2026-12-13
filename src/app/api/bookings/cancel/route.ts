import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { calculateCancellationRefund } from "@/lib/cancellationPolicy"

const cancelSchema = z.object({
  bookingId: z.string().trim().min(1),
})

class CancelError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = cancelSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json({ error: "bookingId is required" }, { status: 400 })
    }

    const { bookingId } = parsed.data

    const result = await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: {
          availableDate: true,
          package: {
            select: {
              title: true,
              provider: { select: { userId: true, businessName: true } },
            },
          },
          providerPayout: true,
          couponRedemptions: {
            where: { status: { in: ["CONFIRMED", "PENDING"] } },
          },
        },
      })

      if (!booking) {
        throw new CancelError("Booking not found", 404)
      }

      const user = await tx.user.findUnique({
        where: { id: session.user.id },
        select: { role: true },
      })

      const isAdmin =
        user?.role === "ADMIN" ||
        (user?.role as string) === "SUPER_ADMIN" ||
        session.user.role === "ADMIN" ||
        session.user.role === "SUPER_ADMIN"

      if (booking.userId !== session.user.id && !isAdmin) {
        throw new CancelError("Unauthorized to cancel this booking", 403)
      }

      if (booking.status !== "PENDING" && booking.status !== "CONFIRMED") {
        throw new CancelError(
          `Only pending or confirmed bookings can be cancelled. Current status is ${booking.status}.`,
          409
        )
      }

      const now = new Date()
      const departureDate = booking.customDate ?? booking.availableDate?.startDate
      if (departureDate && new Date(departureDate) <= now) {
        throw new CancelError(
          "Cannot cancel a trip that has already started or concluded.",
          400
        )
      }

      // Compute tiered cancellation refund (C4-safe: never refunds un-debited walletApplied on PENDING)
      const refund = calculateCancellationRefund({
        departureDate: departureDate ?? now,
        now,
        status: booking.status,
        planType: booking.planType,
        paidAmount: Number(booking.paidAmount),
        walletApplied: Number(booking.walletApplied),
        walletDebited: booking.walletDebited,
      })

      const remainingPaidAmount = round2(
        Math.max(0, Number(booking.paidAmount) - refund.cashRefund)
      )

      // Atomically claim the cancellation transition
      const claimed = await tx.booking.updateMany({
        where: {
          id: bookingId,
          status: { in: ["PENDING", "CONFIRMED"] },
        },
        data: {
          status: "CANCELLED",
          paidAmount: remainingPaidAmount,
          balanceDue: 0,
        },
      })

      if (claimed.count === 0) {
        throw new CancelError("Booking has already been cancelled or updated", 409)
      }

      // Revert coupon redemptions
      for (const redemption of booking.couponRedemptions) {
        await tx.couponRedemption.update({
          where: { id: redemption.id },
          data: { status: "REVERSED" },
        })

        if (redemption.status === "CONFIRMED") {
          await tx.coupon.update({
            where: { id: redemption.couponId },
            data: {
              budgetSpent: { decrement: redemption.discountAmountApplied },
            },
          })
        }
      }

      if (refund.totalRefund > 0) {
        const userWallet = await tx.wallet.upsert({
          where: { userId: booking.userId },
          update: { balance: { increment: refund.totalRefund } },
          create: {
            userId: booking.userId,
            balance: refund.totalRefund,
            currency: "INR",
          },
        })

        await tx.walletTransaction.create({
          data: {
            walletId: userWallet.id,
            type: "CREDIT",
            amount: refund.totalRefund,
            source: "REFUND",
            bookingId: booking.id,
          },
        })
      }

      if (refund.cashRefund > 0) {
        await tx.paymentTransaction.create({
          data: {
            bookingId: booking.id,
            type: "REFUND",
            amount: refund.cashRefund,
          },
        })

        await tx.payment.updateMany({
          where: { bookingId: booking.id, status: "SUCCESS" },
          data: { status: "REFUNDED" },
        })
      }

      await tx.commissionAdjustment.updateMany({
        where: { bookingId: booking.id },
        data: { isActive: false },
      })

      // Claw back any referral reward credited for this booking and revert completed referral
      const referralRewardTx = await tx.walletTransaction.findFirst({
        where: {
          bookingId: booking.id,
          source: "REFERRAL_COMPLETED",
          type: "CREDIT",
        },
        include: {
          wallet: { select: { id: true, balance: true } },
        },
      })

      if (referralRewardTx) {
        const clawbackAmount = round2(
          Math.min(
            Number(referralRewardTx.amount),
            Math.max(0, Number(referralRewardTx.wallet.balance))
          )
        )
        if (clawbackAmount > 0) {
          await tx.wallet.update({
            where: { id: referralRewardTx.walletId },
            data: { balance: { decrement: clawbackAmount } },
          })
          await tx.walletTransaction.create({
            data: {
              walletId: referralRewardTx.walletId,
              type: "DEBIT",
              amount: clawbackAmount,
              source: "ADMIN_ADJUSTMENT",
              bookingId: booking.id,
            },
          })
        }
        await tx.referral.updateMany({
          where: { referredId: booking.userId, status: "COMPLETED" },
          data: { status: "PENDING" },
        })
      }

      // Ensure any uncompleted PENDING referral for a cancelled booking cannot pay out on this cancelled booking
      const pendingReferral = await tx.referral.findUnique({
        where: { referredId: booking.userId },
        select: { id: true, status: true },
      })
      if (pendingReferral && pendingReferral.status === "PENDING") {
        // Keep PENDING only if user still has no other non-cancelled bookings, or expire if it was tied only to an unsuccessful trip?
        // Actually, because booking.status is now CANCELLED, processReferralReward will refuse to pay for it;
        // and if they have no other CONFIRMED/COMPLETED booking, genuine future bookings remain eligible.
      }

      // Update or void ProviderPayout if present and not yet PAID
      if (booking.providerPayout && booking.providerPayout.status !== "PAID") {
        if (remainingPaidAmount <= 0) {
          await tx.providerPayout.update({
            where: { id: booking.providerPayout.id },
            data: {
              status: "FAILED",
              grossAmount: 0,
              commissionAmount: 0,
              tdsAmount: 0,
              netPayoutAmount: 0,
              notes: `Voided on cancellation (${refund.slabLabel})`,
            },
          })
        } else {
          const commissionAmount = round2(remainingPaidAmount * 0.1)
          const tdsAmount = round2(remainingPaidAmount * 0.01)
          const netPayoutAmount = round2(
            Math.max(0, remainingPaidAmount - commissionAmount - tdsAmount)
          )
          await tx.providerPayout.update({
            where: { id: booking.providerPayout.id },
            data: {
              grossAmount: remainingPaidAmount,
              commissionAmount,
              tdsAmount,
              netPayoutAmount,
              notes: `Adjusted on cancellation (${refund.slabLabel})`,
            },
          })
        }
      }

      if (booking.availableDate && new Date(booking.availableDate.startDate) > now) {
        await tx.availableDate.update({
          where: { id: booking.availableDateId },
          data: { spotsLeft: { increment: booking.travelers }, isAvailable: true },
        })
      }

      // Emit AppNotifications to traveler and provider
      const formattedRefund = `₹${Math.round(refund.totalRefund).toLocaleString("en-IN")}`
      await tx.appNotification.create({
        data: {
          userId: booking.userId,
          category: "BOOKING",
          title: `Booking Cancelled: ${booking.package.title}`,
          body:
            refund.totalRefund > 0
              ? `Your booking was cancelled under "${refund.slabLabel}". ${formattedRefund} has been credited to your Travelytrip Wallet.`
              : `Your booking was cancelled under "${refund.slabLabel}".`,
          href: "/bookings",
        },
      })

      const providerUserId = booking.package.provider?.userId
      if (providerUserId && providerUserId !== booking.userId) {
        await tx.appNotification.create({
          data: {
            userId: providerUserId,
            category: "BOOKING",
            title: `Booking Cancelled: ${booking.package.title}`,
            body: `A booking for ${booking.travelers} traveler(s) was cancelled (${refund.slabLabel}). Spots have been restored.`,
            href: "/provider/bookings",
          },
        })
      }

      const updatedBooking = await tx.booking.findUnique({ where: { id: bookingId } })
      return { booking: updatedBooking, refund }
    })

    return NextResponse.json({
      success: true,
      booking: result.booking,
      refund: result.refund,
    })
  } catch (error: unknown) {
    if (error instanceof CancelError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    console.error("Cancel booking error:", error)
    return NextResponse.json({ error: "Failed to cancel booking" }, { status: 500 })
  }
}
