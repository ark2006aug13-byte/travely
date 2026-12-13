import { NextRequest, NextResponse, connection } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { syncCompletedBookingsForUser } from "@/lib/autoCompleteBookings"

const subRatingSchema = z.coerce.number().int().min(1).max(5).optional()

const createReviewSchema = z.object({
  packageId: z.string().trim().min(1),
  bookingId: z.string().trim().min(1),
  rating: z.coerce.number().int().min(1, "Rating must be between 1 and 5").max(5),
  providerRating: subRatingSchema,
  communicationRating: subRatingSchema,
  guideRating: subRatingSchema,
  safetyRating: subRatingSchema,
  valueRating: subRatingSchema,
  title: z.string().trim().max(150).optional().nullable(),
  body: z
    .string()
    .trim()
    .min(20, "Review must be at least 20 characters")
    .max(3000, "Review cannot exceed 3000 characters"),
})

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

    const parsed = createReviewSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Missing or invalid review fields" },
        { status: 400 }
      )
    }

    const {
      packageId,
      bookingId,
      rating,
      providerRating,
      communicationRating,
      guideRating,
      safetyRating,
      valueRating,
      title,
      body,
    } = parsed.data

    // Automatically mark any past confirmed trips for this user as COMPLETED before verifying
    await syncCompletedBookingsForUser(session.user.id)

    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        userId: session.user.id,
        packageId,
        status: "COMPLETED",
      },
      include: {
        package: {
          select: {
            id: true,
            title: true,
            providerId: true,
            provider: { select: { userId: true } },
          },
        },
      },
    })

    if (!booking) {
      return NextResponse.json(
        { error: "You can only review packages you have completed" },
        { status: 403 }
      )
    }

    const existing = await prisma.review.findUnique({
      where: { bookingId },
    })

    if (existing) {
      return NextResponse.json(
        { error: "You have already reviewed this booking" },
        { status: 409 }
      )
    }

    const providerId = booking.package.providerId

    const review = await prisma.$transaction(async (tx) => {
      const createdReview = await tx.review.create({
        data: {
          userId: session.user.id,
          packageId,
          bookingId,
          providerId,
          rating,
          providerRating: providerRating ?? rating,
          communicationRating: communicationRating ?? null,
          guideRating: guideRating ?? null,
          safetyRating: safetyRating ?? null,
          valueRating: valueRating ?? null,
          title: title || null,
          body,
        },
      })

      // Update Package avgRating and totalReviews atomically
      const pkgStats = await tx.review.aggregate({
        where: { packageId },
        _avg: { rating: true },
        _count: { rating: true },
      })

      const pkgAvgRating = round2(pkgStats._avg.rating ?? 0)
      const pkgTotalReviews = pkgStats._count.rating ?? 0

      await tx.package.update({
        where: { id: packageId },
        data: {
          avgRating: pkgAvgRating,
          totalReviews: pkgTotalReviews,
        },
      })

      // Update Provider avgRating and totalReviews atomically
      const providerReviews = await tx.review.findMany({
        where: {
          OR: [{ providerId }, { package: { providerId } }],
        },
        select: { rating: true, providerRating: true },
      })

      const providerTotalReviews = providerReviews.length
      const providerAvgRating =
        providerTotalReviews > 0
          ? round2(
              providerReviews.reduce(
                (sum, r) => sum + (r.providerRating ?? r.rating),
                0
              ) / providerTotalReviews
            )
          : 0

      await tx.provider.update({
        where: { id: providerId },
        data: {
          avgRating: providerAvgRating,
          totalReviews: providerTotalReviews,
        },
      })

      await tx.appNotification.create({
        data: {
          userId: booking.package.provider.userId,
          category: "REVIEW",
          title: `New ${rating}★ Review on ${booking.package.title}`,
          body: title ? `"${title}" — ${body.slice(0, 120)}` : body.slice(0, 140),
          href: "/provider/dashboard",
        },
      })

      return createdReview
    })

    return NextResponse.json({ review }, { status: 201 })
  } catch (error) {
    console.error("Review error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    await connection()
    const { searchParams } = new URL(req.url)
    const packageId = searchParams.get("packageId")
    const providerId = searchParams.get("providerId")

    if (!packageId && !providerId) {
      return NextResponse.json(
        { error: "packageId or providerId required" },
        { status: 400 }
      )
    }

    const reviews = await prisma.review.findMany({
      where: {
        ...(packageId ? { packageId } : {}),
        ...(providerId
          ? { OR: [{ providerId }, { package: { providerId } }] }
          : {}),
      },
      include: {
        user: { select: { name: true, image: true } },
        package: { select: { id: true, title: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    })

    return NextResponse.json({ reviews })
  } catch (error) {
    console.error("Get reviews error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
