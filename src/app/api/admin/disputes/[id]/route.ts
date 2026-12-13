import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { DisputeStatus } from "@prisma/client"
import { z } from "zod"
import { readJson } from "@/lib/http"

const resolveDisputeSchema = z.object({
  status: z.nativeEnum(DisputeStatus),
  resolutionNotes: z.string().trim().max(4000).optional().nullable(),
  refundAmount: z.coerce.number().finite().min(0).max(10_000_000).optional().nullable(),
})

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = resolveDisputeSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid dispute update payload" },
        { status: 400 }
      )
    }

    const { id } = await params
    const { status, resolutionNotes, refundAmount } = parsed.data

    const dispute = await prisma.disputeTicket.findUnique({
      where: { id },
      include: {
        booking: {
          select: {
            id: true,
            paidAmount: true,
            totalAmount: true,
            walletApplied: true,
            walletDebited: true,
            providerPayout: true,
            package: { select: { title: true } },
            disputes: {
              select: {
                id: true,
                refundAmount: true,
              },
            },
          },
        },
        provider: { select: { id: true, userId: true, businessName: true } },
      },
    })

    if (!dispute) {
      return NextResponse.json({ error: "Dispute not found" }, { status: 404 })
    }

    const requestedRefund = refundAmount !== undefined && refundAmount !== null ? round2(refundAmount) : 0
    if (requestedRefund > 0) {
      if (dispute.refundAmount !== null && Number(dispute.refundAmount) > 0) {
        return NextResponse.json(
          { error: "A refund has already been issued for this dispute" },
          { status: 409 }
        )
      }

      const actualPaidValue = round2(
        Number(dispute.booking.paidAmount) +
          (dispute.booking.walletDebited ? Number(dispute.booking.walletApplied) : 0)
      )
      const alreadyIssuedRefunds = round2(
        dispute.booking.disputes.reduce(
          (sum, d) => sum + (d.refundAmount !== null ? Number(d.refundAmount) : 0),
          0
        )
      )
      const maxRefundable = round2(Math.max(0, actualPaidValue - alreadyIssuedRefunds))

      if (requestedRefund > maxRefundable) {
        return NextResponse.json(
          { error: `Refund amount cannot exceed paid booking value (₹${maxRefundable})` },
          { status: 400 }
        )
      }
    }

    const updatedDispute = await prisma.$transaction(async (tx) => {
      if (requestedRefund > 0) {
        const claimedDispute = await tx.disputeTicket.updateMany({
          where: {
            id,
            OR: [{ refundAmount: null }, { refundAmount: 0 }],
          },
          data: {
            status,
            ...(resolutionNotes !== undefined ? { resolutionNotes } : {}),
            refundAmount: requestedRefund,
          },
        })
        if (claimedDispute.count === 0) {
          throw new Error("REFUND_ALREADY_ISSUED")
        }
      } else {
        await tx.disputeTicket.update({
          where: { id },
          data: {
            status,
            ...(resolutionNotes !== undefined ? { resolutionNotes } : {}),
          },
        })
      }

      const updated = await tx.disputeTicket.findUniqueOrThrow({ where: { id } })

      if (requestedRefund > 0) {
        const wallet = await tx.wallet.upsert({
          where: { userId: dispute.userId },
          update: { balance: { increment: requestedRefund } },
          create: {
            userId: dispute.userId,
            balance: requestedRefund,
            currency: "INR",
          },
        })

        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: "CREDIT",
            amount: requestedRefund,
            source: "REFUND",
            bookingId: dispute.bookingId,
          },
        })

        await tx.paymentTransaction.create({
          data: {
            bookingId: dispute.bookingId,
            type: "DISPUTE_REFUND",
            amount: requestedRefund,
          },
        })

        const payout = dispute.booking.providerPayout
        if (payout && payout.status !== "PAID") {
          const nextGross = round2(Math.max(0, Number(payout.grossAmount) - requestedRefund))
          const nextCommission = round2(nextGross * 0.1)
          const nextTds = round2(nextGross * 0.01)
          const nextNet = round2(Math.max(0, nextGross - nextCommission - nextTds))
          await tx.providerPayout.update({
            where: { id: payout.id },
            data: {
              grossAmount: nextGross,
              commissionAmount: nextCommission,
              tdsAmount: nextTds,
              netPayoutAmount: nextNet,
              notes: `Adjusted by dispute ${dispute.referenceCode} refund of ₹${requestedRefund}`,
            },
          })
        }
      }

      await tx.adminAuditLog.create({
        data: {
          adminId: session.user.id,
          action: "DISPUTE_UPDATED",
          targetType: "DISPUTE",
          targetId: id,
          reason: resolutionNotes ?? null,
          metadata: {
            referenceCode: dispute.referenceCode,
            previousStatus: dispute.status,
            newStatus: status,
            refundAmount: requestedRefund > 0 ? requestedRefund : null,
          },
        },
      })

      const refundMsg =
        requestedRefund > 0
          ? ` A refund of ₹${Math.round(requestedRefund).toLocaleString("en-IN")} has been credited to your Travelytrip Wallet.`
          : ""
      await tx.appNotification.create({
        data: {
          userId: dispute.userId,
          category: "DISPUTE",
          title: `Dispute ${dispute.referenceCode}: ${status}`,
          body: `Your dispute for ${dispute.booking.package.title} is now ${status}.${resolutionNotes ? ` Resolution: ${resolutionNotes}.` : ""}${refundMsg}`,
          href: "/bookings",
        },
      })

      await tx.appNotification.create({
        data: {
          userId: dispute.provider.userId,
          category: "DISPUTE",
          title: `Dispute ${dispute.referenceCode}: ${status}`,
          body: `Dispute on ${dispute.booking.package.title} updated to ${status}.${resolutionNotes ? ` Notes: ${resolutionNotes}` : ""}`,
          href: "/provider/bookings",
        },
      })

      return updated
    })

    return NextResponse.json({
      success: true,
      dispute: {
        ...updatedDispute,
        refundAmount:
          updatedDispute.refundAmount !== null ? Number(updatedDispute.refundAmount) : null,
      },
    })
  } catch (error) {
    if (error instanceof Error && error.message === "REFUND_ALREADY_ISSUED") {
      return NextResponse.json(
        { error: "A refund has already been issued for this dispute" },
        { status: 409 }
      )
    }
    console.error("Admin dispute update error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
