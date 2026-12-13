import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { PackageModerationStatus } from "@prisma/client"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { isAdminRole } from "@/lib/authRoles"

const moderationSchema = z
  .object({
    isActive: z.boolean().optional(),
    moderationStatus: z.nativeEnum(PackageModerationStatus).optional(),
    moderationNotes: z.string().trim().max(2000).optional().nullable(),
  })
  .refine(
    (d) =>
      d.isActive !== undefined ||
      d.moderationStatus !== undefined ||
      d.moderationNotes !== undefined,
    { message: "At least one field (isActive, moderationStatus, moderationNotes) is required" }
  )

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

    const parsed = moderationSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid package moderation payload" },
        { status: 400 }
      )
    }

    const { id } = await params
    const pkg = await prisma.package.findFirst({
      where: { id, deletedAt: null },
      include: {
        provider: {
          select: { id: true, userId: true, status: true, businessName: true },
        },
      },
    })

    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 })
    }

    const { isActive, moderationStatus, moderationNotes } = parsed.data

    if (isActive === true && pkg.provider.status !== "VERIFIED") {
      return NextResponse.json(
        { error: "Cannot activate package: its provider is not VERIFIED" },
        { status: 400 }
      )
    }

    if (
      moderationStatus === "APPROVED" &&
      isActive !== false &&
      pkg.provider.status !== "VERIFIED"
    ) {
      return NextResponse.json(
        { error: "Cannot approve and publish package while its provider is not VERIFIED" },
        { status: 400 }
      )
    }

    let nextModerationStatus = moderationStatus ?? pkg.moderationStatus
    let nextIsActive = isActive !== undefined ? isActive : pkg.isActive

    if (nextModerationStatus === "CHANGES_REQUESTED" || nextModerationStatus === "SUSPENDED") {
      nextIsActive = false
    } else if (moderationStatus === "APPROVED" && isActive === undefined) {
      nextIsActive = true
    } else if (isActive === true && moderationStatus === undefined) {
      nextModerationStatus = "APPROVED"
    }

    const updatedPkg = await prisma.$transaction(async (tx) => {
      const updated = await tx.package.update({
        where: { id },
        data: {
          isActive: nextIsActive,
          moderationStatus: nextModerationStatus,
          ...(moderationNotes !== undefined ? { moderationNotes } : {}),
        },
      })

      await tx.adminAuditLog.create({
        data: {
          adminId: session.user.id,
          action: "PACKAGE_MODERATION_UPDATED",
          targetType: "PACKAGE",
          targetId: id,
          reason: moderationNotes ?? null,
          metadata: {
            previousStatus: pkg.moderationStatus,
            newStatus: nextModerationStatus,
            previousActive: pkg.isActive,
            newActive: nextIsActive,
          },
        },
      })

      const statusTitleMap: Record<PackageModerationStatus, string> = {
        APPROVED: `Package Approved: ${pkg.title}`,
        CHANGES_REQUESTED: `Changes Requested: ${pkg.title}`,
        SUSPENDED: `Package Suspended: ${pkg.title}`,
        PENDING_REVIEW: `Package Moved to Review: ${pkg.title}`,
        DRAFT: `Package Moved to Draft: ${pkg.title}`,
      }

      const noteSuffix = moderationNotes ? ` Notes: ${moderationNotes}` : ""
      await tx.appNotification.create({
        data: {
          userId: pkg.provider.userId,
          category: "PACKAGE",
          title: statusTitleMap[nextModerationStatus],
          body: `Moderation status is now ${nextModerationStatus} (${nextIsActive ? "Live" : "Inactive"}).${noteSuffix}`,
          href: "/provider/packages",
        },
      })

      return updated
    })

    return NextResponse.json({
      success: true,
      package: {
        ...updatedPkg,
        pricePerPerson: Number(updatedPkg.pricePerPerson),
        avgRating: Number(updatedPkg.avgRating),
      },
    })
  } catch (error) {
    console.error("Admin package moderation error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
