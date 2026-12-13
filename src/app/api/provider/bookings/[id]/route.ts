import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { isUserAdmin } from "@/lib/providerAuth"
import { z } from "zod"
import { readJson } from "@/lib/http"

const bookingStatusSchema = z.object({
  status: z.enum(["CONFIRMED", "REJECTED", "COMPLETED"]),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = bookingStatusSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 })
    }

    const { id } = await params
    const { status } = parsed.data
    const isAdmin = isUserAdmin(session.user.role, session.user.email)

    const provider = isAdmin
      ? null
      : await prisma.provider.findUnique({ where: { userId: session.user.id } })

    if (!isAdmin && (!provider || provider.status !== "VERIFIED")) {
      return NextResponse.json(
        { error: "Forbidden: Verified provider access required" },
        { status: 403 }
      )
    }

    const booking = await prisma.booking.findFirst({
      where: {
        id,
        ...(isAdmin ? {} : { package: { providerId: provider!.id } }),
      },
      include: {
        couponRedemptions: {
          where: { status: { in: ["CONFIRMED", "PENDING"] } },
        },
      },
    })

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 })
    }

    const hasWalletFullCover =
      booking.walletDebited &&
      Number(booking.walletApplied) > 0 &&
      Number(booking.totalAmount) <= 0

    if (status === "CONFIRMED") {
      if (booking.status !== "PENDING" && booking.status !== "CONFIRMED") {
        return NextResponse.json(
          { error: "Only pending bookings can be confirmed" },
          { status: 400 }
        )
      }
      if (Number(booking.totalAmount) <= 0 && !hasWalletFullCover) {
        return NextResponse.json(
          { error: "Cannot confirm a booking with invalid zero total amount" },
          { status: 400 }
        )
      }
      if (
        booking.status === "PENDING" &&
        Number(booking.totalAmount) > 0 &&
        Number(booking.paidAmount) <= 0
      ) {
        return NextResponse.json(
          { error: "Cannot confirm a booking before payment is completed" },
          { status: 400 }
        )
      }
    }

    if (status === "COMPLETED") {
      if (booking.status !== "CONFIRMED") {
        return NextResponse.json(
          { error: "Only confirmed bookings can be marked completed" },
          { status: 400 }
        )
      }
      if (Number(booking.totalAmount) <= 0 && !hasWalletFullCover) {
        return NextResponse.json(
          { error: "Cannot complete a booking with invalid zero total amount" },
          { status: 400 }
        )
      }
    }

    if (status === "REJECTED") {
      if (booking.status === "COMPLETED") {
        return NextResponse.json(
          { error: "Cannot reject a completed booking" },
          { status: 400 }
        )
      }
      if (
        booking.status === "REJECTED" ||
        booking.status === "CANCELLED" ||
        booking.status === "REFUNDED"
      ) {
        return NextResponse.json(
          { error: `Booking is already ${booking.status.toLowerCase()}` },
          { status: 409 }
        )
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (
        status === "REJECTED" &&
        booking.status !== "REJECTED" &&
        booking.status !== "CANCELLED" &&
        booking.status !== "REFUNDED" &&
        booking.status !== "COMPLETED"
      ) {
        // Guard against concurrent status change
        const claimed = await tx.booking.updateMany({
          where: { id, status: booking.status },
          data: { status: "REJECTED", paidAmount: 0.0, balanceDue: 0.0 },
        })
        if (claimed.count === 0) {
          throw new Error("Booking status changed concurrently")
        }

        // Void any unpaid provider payout tied to this booking
        await tx.providerPayout.updateMany({
          where: {
            bookingId: booking.id,
            status: { in: ["HELD_ESCROW", "ELIGIBLE"] },
          },
          data: {
            status: "FAILED",
            grossAmount: 0,
            commissionAmount: 0,
            tdsAmount: 0,
            netPayoutAmount: 0,
            notes: "Voided on booking rejection",
          },
        })

        // Restore spots and mark date available again
        await tx.availableDate.update({
          where: { id: booking.availableDateId },
          data: {
            spotsLeft: { increment: booking.travelers },
            isAvailable: true,
          },
        })

        // Revert coupon redemptions
        for (const red of booking.couponRedemptions) {
          await tx.couponRedemption.update({
            where: { id: red.id },
            data: { status: "REVERSED" },
          })
          if (red.status === "CONFIRMED") {
            await tx.coupon.update({
              where: { id: red.couponId },
              data: { budgetSpent: { decrement: red.discountAmountApplied } },
            })
          }
        }

        // Void commission adjustment
        await tx.commissionAdjustment.updateMany({
          where: { bookingId: booking.id },
          data: { isActive: false },
        })

        // Refund ONLY actually debited wallet + actually paid cash amount (fixes C4!)
        const walletRefund = booking.walletDebited ? Number(booking.walletApplied) : 0
        const paidRefund =
          booking.status === "CONFIRMED" || Number(booking.paidAmount) > 0
            ? Number(booking.paidAmount)
            : 0
        const refundAmount = walletRefund + paidRefund

        if (refundAmount > 0) {
          const userWallet = await tx.wallet.upsert({
            where: { userId: booking.userId },
            update: { balance: { increment: refundAmount } },
            create: {
              userId: booking.userId,
              balance: refundAmount,
              currency: "INR",
            },
          })

          await tx.walletTransaction.create({
            data: {
              walletId: userWallet.id,
              type: "CREDIT",
              amount: refundAmount,
              source: "REFUND",
              bookingId: booking.id,
            },
          })
        }

        return tx.booking.findUnique({ where: { id } })
      }

      return tx.booking.update({
        where: { id },
        data: { status },
      })
    })

    return NextResponse.json({ booking: updated })
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "Booking status changed concurrently") {
      return NextResponse.json({ error: error.message }, { status: 409 })
    }
    console.error("Update booking error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
