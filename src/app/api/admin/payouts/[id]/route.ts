import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { PayoutStatus } from "@prisma/client"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { isAdminRole } from "@/lib/authRoles"

const payoutUpdateSchema = z
  .object({
    status: z.nativeEnum(PayoutStatus),
    utrNumber: z.string().trim().max(100).optional().nullable(),
    notes: z.string().trim().max(2000).optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.status === "PAID" && (!val.utrNumber || val.utrNumber.trim().length < 4)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "UTR number (at least 4 characters) is required when marking a payout as PAID",
        path: ["utrNumber"],
      })
    }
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
    if (!isAdminRole(session.user.role)) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = payoutUpdateSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid payout update payload" },
        { status: 400 }
      )
    }

    const { id } = await params
    const { status, utrNumber, notes } = parsed.data

    const existing = await prisma.providerPayout.findUnique({
      where: { id },
      include: {
        provider: { select: { id: true, userId: true, businessName: true } },
        booking: { select: { package: { select: { title: true } } } },
      },
    })

    if (!existing) {
      return NextResponse.json({ error: "Payout record not found" }, { status: 404 })
    }

    const updatedPayout = await prisma.$transaction(async (tx) => {
      const updated = await tx.providerPayout.update({
        where: { id },
        data: {
          status,
          ...(utrNumber !== undefined ? { utrNumber } : {}),
          ...(notes !== undefined ? { notes } : {}),
          paidAt: status === "PAID" ? existing.paidAt ?? new Date() : existing.paidAt,
        },
      })

      await tx.adminAuditLog.create({
        data: {
          adminId: session.user.id,
          action: "PAYOUT_STATUS_UPDATED",
          targetType: "PROVIDER_PAYOUT",
          targetId: id,
          reason: notes ?? null,
          metadata: {
            previousStatus: existing.status,
            newStatus: status,
            utrNumber: utrNumber ?? existing.utrNumber,
            netPayoutAmount: Number(existing.netPayoutAmount),
          },
        },
      })

      const formattedNet = `₹${Math.round(Number(existing.netPayoutAmount)).toLocaleString("en-IN")}`
      await tx.appNotification.create({
        data: {
          userId: existing.provider.userId,
          category: "PAYOUT",
          title:
            status === "PAID"
              ? `Payout Settled: ${formattedNet}`
              : `Payout Status Updated: ${status}`,
          body:
            status === "PAID"
              ? `Payout of ${formattedNet} for ${existing.booking.package.title} has been settled (UTR: ${utrNumber}).`
              : `Payout of ${formattedNet} for ${existing.booking.package.title} is now ${status}.${notes ? ` Notes: ${notes}` : ""}`,
          href: "/provider/earnings",
        },
      })

      return updated
    })

    return NextResponse.json({
      success: true,
      payout: {
        ...updatedPayout,
        grossAmount: Number(updatedPayout.grossAmount),
        commissionAmount: Number(updatedPayout.commissionAmount),
        tdsAmount: Number(updatedPayout.tdsAmount),
        netPayoutAmount: Number(updatedPayout.netPayoutAmount),
      },
    })
  } catch (error) {
    console.error("Admin payout update error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
