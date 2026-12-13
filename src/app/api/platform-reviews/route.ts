import { NextRequest, NextResponse, connection } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { z } from "zod"
import { readJson } from "@/lib/http"

const createPlatformReviewSchema = z.object({
  bookingId: z.string().trim().min(1).optional().nullable(),
  rating: z.coerce.number().int().min(1, "Rating must be between 1 and 5").max(5),
  npsScore: z.coerce.number().int().min(0).max(10).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(60)).max(10).optional().default([]),
  comment: z.string().trim().max(2000).optional().nullable(),
})

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

export async function GET() {
  try {
    await connection()

    const [reviews, stats] = await Promise.all([
      prisma.platformReview.findMany({
        where: { isPublished: true },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          user: { select: { name: true, image: true } },
        },
      }),
      prisma.platformReview.aggregate({
        where: { isPublished: true },
        _avg: { rating: true, npsScore: true },
        _count: { id: true },
      }),
    ])

    return NextResponse.json({
      reviews,
      avgRating: round2(stats._avg.rating ?? 0),
      totalReviews: stats._count.id ?? 0,
      avgNps: stats._avg.npsScore !== null ? round2(stats._avg.npsScore) : null,
    })
  } catch (error) {
    console.error("Get platform reviews error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = createPlatformReviewSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid platform review payload" },
        { status: 400 }
      )
    }

    const { bookingId, rating, npsScore, tags, comment } = parsed.data

    if (bookingId) {
      const booking = await prisma.booking.findFirst({
        where: { id: bookingId, userId: session.user.id },
        select: { id: true },
      })
      if (!booking) {
        return NextResponse.json(
          { error: "Booking not found for this user" },
          { status: 404 }
        )
      }

      const existing = await prisma.platformReview.findUnique({
        where: { bookingId },
        select: { id: true },
      })
      if (existing) {
        return NextResponse.json(
          { error: "Platform feedback has already been submitted for this booking" },
          { status: 409 }
        )
      }
    } else {
      const existingGeneral = await prisma.platformReview.findFirst({
        where: { userId: session.user.id, bookingId: null },
        select: { id: true },
      })
      if (existingGeneral) {
        return NextResponse.json(
          { error: "You have already submitted general platform feedback" },
          { status: 409 }
        )
      }
    }

    const platformReview = await prisma.platformReview.create({
      data: {
        userId: session.user.id,
        bookingId: bookingId ?? null,
        rating,
        npsScore: npsScore ?? null,
        tags,
        comment: comment?.trim() ? comment.trim() : null,
        isPublished: true,
      },
    })

    return NextResponse.json({ success: true, platformReview }, { status: 201 })
  } catch (error) {
    console.error("Create platform review error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
