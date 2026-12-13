import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { isUserAdmin } from "@/lib/providerAuth"
import { PackageCategory } from "@prisma/client"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { safeMediaUrlSchema } from "@/lib/urlSecurity"

const itineraryDaySchema = z.object({
  day: z.coerce.number().int().positive(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(4000),
  meals: z.array(z.string().trim().max(100)).optional().default([]),
  activities: z.array(z.string().trim().max(200)).optional().default([]),
})

const updatePackageSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(10000),
  country: z.string().trim().min(2).max(100),
  destination: z.string().trim().min(2).max(120),
  category: z.nativeEnum(PackageCategory),
  durationDays: z.coerce.number().int().min(1).max(60),
  pricePerPerson: z.coerce.number().positive().max(10_000_000),
  maxTravelers: z.coerce.number().int().min(1).max(500),
  inclusions: z.array(z.string().trim().min(1).max(300)).max(50).optional().default([]),
  exclusions: z.array(z.string().trim().min(1).max(300)).max(50).optional().default([]),
  images: z.array(safeMediaUrlSchema).min(1).max(20),
  itinerary: z.array(itineraryDaySchema).max(60).optional(),
})

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const isAdmin = isUserAdmin(session.user.role, session.user.email)

    const provider = isAdmin
      ? null
      : await prisma.provider.findUnique({ where: { userId: session.user.id } })

    if (!isAdmin && (!provider || provider.status !== "VERIFIED")) {
      return NextResponse.json({ error: "Provider not verified" }, { status: 403 })
    }

    const existingPkg = await prisma.package.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(isAdmin ? {} : { providerId: provider!.id }),
      },
    })

    if (!existingPkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = updatePackageSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid package update payload" },
        { status: 400 }
      )
    }

    const d = parsed.data
    const coreFieldsChanged =
      d.title !== existingPkg.title ||
      d.description !== existingPkg.description ||
      Number(d.pricePerPerson) !== Number(existingPkg.pricePerPerson) ||
      d.images.length !== existingPkg.images.length ||
      d.images.some((img, idx) => img !== existingPkg.images[idx])

    const requiresReapproval =
      !isAdmin && existingPkg.moderationStatus === "APPROVED" && coreFieldsChanged

    await prisma.$transaction(async (tx) => {
      await tx.package.update({
        where: { id },
        data: {
          title: d.title,
          description: d.description,
          country: d.country,
          destination: d.destination,
          category: d.category,
          durationDays: d.durationDays,
          pricePerPerson: d.pricePerPerson,
          maxTravelers: d.maxTravelers,
          inclusions: d.inclusions,
          exclusions: d.exclusions,
          images: d.images,
          ...(requiresReapproval
            ? { moderationStatus: "PENDING_REVIEW", isActive: false }
            : {}),
        },
      })

      await tx.itinerary.deleteMany({
        where: { packageId: id },
      })

      if (d.itinerary && d.itinerary.length > 0) {
        await tx.itinerary.createMany({
          data: d.itinerary.map((day) => ({
            packageId: id,
            day: day.day,
            title: day.title,
            description: day.description,
            meals: day.meals,
            activities: day.activities,
          })),
        })
      }

      if (requiresReapproval) {
        const admins = await tx.user.findMany({
          where: { role: "ADMIN", deletedAt: null },
          select: { id: true },
        })
        if (admins.length > 0) {
          await tx.appNotification.createMany({
            data: admins.map((admin) => ({
              userId: admin.id,
              category: "PACKAGE",
              title: "Edited Package Awaiting Re-Approval",
              body: `"${d.title}" was edited by ${provider?.businessName || "a provider"} and paused pending re-moderation.`,
              href: "/admin/packages",
            })),
          })
        }
      }
    })

    return NextResponse.json({
      message: requiresReapproval
        ? "Package updated and sent for admin re-approval because core listing details were changed."
        : "Package updated successfully",
      requiresReapproval,
      moderationStatus: requiresReapproval
        ? "PENDING_REVIEW"
        : existingPkg.moderationStatus,
    })
  } catch (error) {
    console.error("Update package error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
