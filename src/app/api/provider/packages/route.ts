// src/app/api/provider/packages/route.ts
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { ensureVerifiedProvider, isUserAdmin } from "@/lib/providerAuth"
import { PackageCategory } from "@prisma/client"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { safeMediaUrlSchema } from "@/lib/urlSecurity"
import { revalidatePath } from "next/cache"

const itineraryDaySchema = z.object({
  day: z.coerce.number().int().positive(),
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(4000),
  meals: z.array(z.string().trim().max(100)).optional().default([]),
  activities: z.array(z.string().trim().max(200)).optional().default([]),
})

const departureBatchSchema = z.object({
  startDate: z.string().or(z.date()),
  endDate: z.string().or(z.date()).optional(),
  capacity: z.coerce.number().int().min(1).max(500).default(15),
})

function normalizeCategory(cat: string): PackageCategory {
  const c = (cat || "").toUpperCase().trim()
  if (c === "ADVENTURE") return PackageCategory.ADVENTURE
  if (c === "HERITAGE" || c === "CULTURAL") return PackageCategory.CULTURAL
  if (c === "SPIRITUAL" || c === "PILGRIMAGE") return PackageCategory.PILGRIMAGE
  if (c.includes("HONEYMOON")) return PackageCategory.HONEYMOON
  if (c.includes("BEACH")) return PackageCategory.BEACH
  if (c.includes("WEEKEND") || c === "GROUP") return PackageCategory.GROUP
  if (c === "FAMILY") return PackageCategory.FAMILY
  if (c === "LUXURY") return PackageCategory.LUXURY
  if (c === "WILDLIFE") return PackageCategory.WILDLIFE
  if (c === "BUDGET") return PackageCategory.BUDGET
  return PackageCategory.ADVENTURE
}

const createPackageSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(10000),
  country: z.string().trim().min(2).max(100).default("India"),
  destination: z.string().trim().min(2).max(120),
  category: z.string().min(1).default("ADVENTURE"),
  durationDays: z.coerce.number().int().min(1).max(60),
  pricePerPerson: z.coerce.number().positive().max(10_000_000),
  maxTravelers: z.coerce.number().int().min(1).max(500).default(20),
  inclusions: z.array(z.string().trim().min(1).max(300)).max(50).optional().default([]),
  exclusions: z.array(z.string().trim().min(1).max(300)).max(50).optional().default([]),
  images: z.array(safeMediaUrlSchema).min(1).max(20),
  itinerary: z.array(itineraryDaySchema).max(60).optional().default([]),
  departureBatches: z.array(departureBatchSchema).max(50).optional().default([]),
})

function generateSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim() +
    "-" +
    Date.now()
  )
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const provider = await ensureVerifiedProvider(session.user)

    if (!provider || provider.status !== "VERIFIED") {
      return NextResponse.json({ error: "Provider not verified" }, { status: 403 })
    }

    const isAdmin = isUserAdmin(session.user.role, session.user.email)

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = createPackageSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid package payload" },
        { status: 400 }
      )
    }

    const d = parsed.data
    const resolvedCategory = normalizeCategory(d.category)
    const slug = generateSlug(d.title)
    const isAutoApproved = isAdmin

    const pkg = await prisma.$transaction(async (tx) => {
      const createdPkg = await tx.package.create({
        data: {
          providerId: provider.id,
          title: d.title,
          slug,
          description: d.description,
          country: d.country,
          destination: d.destination,
          category: resolvedCategory,
          durationDays: d.durationDays,
          pricePerPerson: d.pricePerPerson,
          maxTravelers: d.maxTravelers,
          inclusions: d.inclusions,
          exclusions: d.exclusions,
          images: d.images,
          isActive: isAutoApproved,
          moderationStatus: isAutoApproved ? "APPROVED" : "PENDING_REVIEW",
          itinerary:
            d.itinerary && d.itinerary.length > 0
              ? {
                  create: d.itinerary.map((day) => ({
                    day: day.day,
                    title: day.title,
                    description: day.description,
                    meals: day.meals,
                    activities: day.activities,
                  })),
                }
              : undefined,
        },
      })

      // Create departure batch dates if provided
      if (d.departureBatches && d.departureBatches.length > 0) {
        for (const batch of d.departureBatches) {
          const sDate = new Date(batch.startDate)
          if (!Number.isNaN(sDate.getTime())) {
            const eDate = batch.endDate
              ? new Date(batch.endDate)
              : new Date(sDate.getTime() + (d.durationDays || 3) * 24 * 60 * 60 * 1000)
            await tx.availableDate.create({
              data: {
                packageId: createdPkg.id,
                startDate: sDate,
                endDate: eDate,
                spotsLeft: batch.capacity || d.maxTravelers,
                isAvailable: true,
              },
            })
          }
        }
      } else {
        // Create at least one default upcoming date batch so travelers can immediately book
        const defaultStart = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000)
        const defaultEnd = new Date(defaultStart.getTime() + (d.durationDays || 3) * 24 * 60 * 60 * 1000)
        await tx.availableDate.create({
          data: {
            packageId: createdPkg.id,
            startDate: defaultStart,
            endDate: defaultEnd,
            spotsLeft: d.maxTravelers || 15,
            isAvailable: true,
          },
        })
      }

      // Notify admins if this package is awaiting moderation
      if (!isAutoApproved) {
        const admins = await tx.user.findMany({
          where: { role: "ADMIN", deletedAt: null },
          select: { id: true },
        })
        if (admins.length > 0) {
          await tx.appNotification.createMany({
            data: admins.map((admin) => ({
              userId: admin.id,
              category: "PACKAGE",
              title: "New Package Awaiting Moderation",
              body: `${provider.businessName} submitted "${createdPkg.title}" for review.`,
              href: "/admin/packages?moderation=PENDING_REVIEW",
            })),
          })
        }
      }

      return createdPkg
    })

    // Revalidate paths so the new package appears immediately across the platform
    try {
      revalidatePath("/provider/dashboard")
      revalidatePath("/provider/packages")
      revalidatePath("/packages")
      revalidatePath("/")
    } catch (e) {
      console.warn("Revalidate error:", e)
    }

    return NextResponse.json(
      {
        success: true,
        packageId: pkg.id,
        slug: pkg.slug,
        title: pkg.title,
        moderationStatus: pkg.moderationStatus,
        isActive: pkg.isActive,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Create package error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const provider = await prisma.provider.findUnique({
      where: { userId: session.user.id },
    })

    if (!provider) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 })
    }

    const packages = await prisma.package.findMany({
      where: { providerId: provider.id, deletedAt: null },
      include: {
        _count: { select: { bookings: true, reviews: true } },
        availableDates: { where: { isAvailable: true }, orderBy: { startDate: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json({
      packages: packages.map((p) => ({
        ...p,
        avgRating: Number(p.avgRating),
        pricePerPerson: Number(p.pricePerPerson),
      })),
    })
  } catch (error) {
    console.error("Get packages error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
