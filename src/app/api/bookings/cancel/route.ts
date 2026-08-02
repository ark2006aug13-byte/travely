import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { bookingId } = await req.json()

    if (!bookingId) {
      return NextResponse.json({ error: "bookingId is required" }, { status: 400 })
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Fetch booking along with redemptions
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: {
          couponRedemptions: {
            where: { status: "CONFIRMED" },
            include: { coupon: true }
          }
        }
      })

      if (!booking) {
        throw new Error("Booking not found")
      }

      // Check if user is the booking owner, or if they are admin
      const user = await tx.user.findUnique({
        where: { id: session.user.id },
        select: { role: true }
      })

      if (booking.userId !== session.user.id && user?.role !== "ADMIN") {
        throw new Error("Unauthorized to cancel this booking")
      }

      if (booking.status === "CANCELLED") {
        return { booking }
      }

      // 2. Revert coupon redemptions if applied
      const redemption = booking.couponRedemptions[0]
      if (redemption) {
        // Mark redemption as REVERSED
        await tx.couponRedemption.update({
          where: { id: redemption.id },
          data: { status: "REVERSED" }
        })

        // Decrement budgetSpent on Coupon
        await tx.coupon.update({
          where: { id: redemption.couponId },
          data: {
            budgetSpent: { decrement: redemption.discountAmountApplied }
          }
        })
      }

      // 3. Revert Wallet usage if applied
      const walletApplied = Number(booking.walletApplied)
      if (walletApplied > 0) {
        const userWallet = await tx.wallet.findUnique({
          where: { userId: booking.userId }
        })

        if (userWallet) {
          // Credit wallet balance back
          await tx.wallet.update({
            where: { id: userWallet.id },
            data: {
              balance: { increment: walletApplied }
            }
          })

          // Record credit transaction (source: REFUND)
          await tx.walletTransaction.create({
            data: {
              walletId: userWallet.id,
              type: "CREDIT",
              amount: walletApplied,
              source: "REFUND",
              bookingId: booking.id
            }
          })
        }
      }

      // 4. Void payout adjustment
      await tx.commissionAdjustment.updateMany({
        where: { bookingId: booking.id },
        data: { isActive: false }
      })

      // 5. Release traveler slots
      await tx.availableDate.update({
        where: { id: booking.availableDateId },
        data: { spotsLeft: { increment: booking.travelers } }
      })

      // 6. Set booking status to CANCELLED and paidAmount to 0
      const updatedBooking = await tx.booking.update({
        where: { id: bookingId },
        data: {
          status: "CANCELLED",
          paidAmount: 0.00
        }
      })

      return { booking: updatedBooking }
    })

    return NextResponse.json({ success: true, booking: result.booking })

  } catch (error: any) {
    console.error("Cancel booking error:", error)
    return NextResponse.json({ error: error.message || "Failed to cancel booking" }, { status: 500 })
  }
}
