import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { isAdminRole } from "@/lib/authRoles"
import { maskBankAccountNumber, maskTaxId } from "@/lib/providerAuth"

const statusSchema = z
  .object({
    status: z.enum(["VERIFIED", "REJECTED", "SUSPENDED", "PENDING"]),
    reason: z.string().trim().max(2000).optional(),
  })
  .superRefine((val, ctx) => {
    if (
      (val.status === "REJECTED" || val.status === "SUSPENDED") &&
      (!val.reason || val.reason.trim().length < 10)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A reason of at least 10 characters is required when rejecting or suspending a provider",
        path: ["reason"],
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

    const parsed = statusSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid provider status payload" },
        { status: 400 }
      )
    }

    const { id } = await params
    const { status, reason } = parsed.data

    const provider = await prisma.provider.findUnique({
      where: { id },
      select: {
        id: true,
        userId: true,
        businessName: true,
        status: true,
        user: { select: { role: true } },
      },
    })

    if (!provider) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 })
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedProvider = await tx.provider.update({
        where: { id },
        data: {
          status,
          rejectionReason:
            status === "REJECTED"
              ? reason ?? null
              : status === "VERIFIED"
                ? null
                : undefined,
          suspensionReason:
            status === "SUSPENDED"
              ? reason ?? null
              : status === "VERIFIED"
                ? null
                : undefined,
        },
      })

      if (!isAdminRole(provider.user.role)) {
        if (status === "VERIFIED") {
          await tx.user.update({
            where: { id: provider.userId },
            data: { role: "PROVIDER" },
          })
        } else if (status === "REJECTED" || status === "SUSPENDED" || status === "PENDING") {
          await tx.user.update({
            where: { id: provider.userId },
            data: { role: "USER" },
          })
        }
      }

      if (status === "REJECTED" || status === "SUSPENDED") {
        await tx.package.updateMany({
          where: { providerId: id },
          data: { isActive: false, moderationStatus: "SUSPENDED" },
        })
      }

      const affectedActiveBookingsCount = await tx.booking.count({
        where: {
          package: { providerId: id },
          status: "CONFIRMED",
          availableDate: { startDate: { gte: new Date() } },
        },
      })

      await tx.adminAuditLog.create({
        data: {
          adminId: session.user.id,
          action: "PROVIDER_STATUS_UPDATED",
          targetType: "PROVIDER",
          targetId: id,
          reason: reason ?? null,
          metadata: {
            previousStatus: provider.status,
            newStatus: status,
            affectedActiveBookingsCount,
          },
        },
      })

      const notificationCopy: Record<typeof status, { title: string; body: string; href: string }> = {
        VERIFIED: {
          title: "Provider Account Verified!",
          body: `Congratulations! ${provider.businessName} is now verified on Travelytrip. You can publish packages and receive bookings.`,
          href: "/provider/dashboard",
        },
        REJECTED: {
          title: "Provider Application: Changes Requested",
          body: `Your application for ${provider.businessName} requires updates. Feedback from reviewer: ${reason}. You can update your details and resubmit anytime.`,
          href: "/become-provider",
        },
        SUSPENDED: {
          title: "Provider Account Suspended",
          body: `Your provider account (${provider.businessName}) has been suspended and active packages paused. Reason: ${reason}`,
          href: "/provider/dashboard",
        },
        PENDING: {
          title: "Provider Application Under Review",
          body: `Your provider status for ${provider.businessName} has been moved back to pending review.`,
          href: "/become-provider",
        },
      }

      await tx.appNotification.create({
        data: {
          userId: provider.userId,
          category: "PROVIDER",
          title: notificationCopy[status].title,
          body: notificationCopy[status].body,
          href: notificationCopy[status].href,
        },
      })

      return { updatedProvider, affectedActiveBookingsCount }
    })

    return NextResponse.json({
      success: true,
      affectedActiveBookingsCount: result.affectedActiveBookingsCount,
      provider: {
        ...result.updatedProvider,
        bankAccountNumber: maskBankAccountNumber(result.updatedProvider.bankAccountNumber),
        panNumber: maskTaxId(result.updatedProvider.panNumber),
        gstin: maskTaxId(result.updatedProvider.gstin),
      },
    })
  } catch (error) {
    console.error("Admin provider update error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
