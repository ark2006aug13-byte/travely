import { NextRequest, NextResponse, connection } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await connection()
    const { slug } = await params

    const pkg = await prisma.package.findFirst({
      where: {
        slug,
        isActive: true,
        deletedAt: null,
        moderationStatus: "APPROVED",
        provider: { status: "VERIFIED" },
      },
      include: {
        provider: {
          select: {
            id: true,
            businessName: true,
            status: true,
            baseCity: true,
            yearsInBusiness: true,
            avgRating: true,
            totalReviews: true,
            avgResponseMinutes: true,
            specializations: true,
            languages: true,
          },
        },
        itinerary: { orderBy: { day: "asc" } },
        availableDates: {
          where: { isAvailable: true, startDate: { gte: new Date() } },
          orderBy: { startDate: "asc" },
          take: 6,
        },
        reviews: {
          take: 10,
          orderBy: { createdAt: "desc" },
          include: {
            user: { select: { name: true, image: true } },
          },
        },
        faqs: {
          where: { isPublished: true },
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            question: true,
            answer: true,
            createdAt: true,
            user: { select: { name: true } },
          },
        },
      },
    })

    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 })
    }

    return NextResponse.json({
      ...pkg,
      provider: {
        ...pkg.provider,
        avgRating: Number(pkg.provider.avgRating),
      },
    })
  } catch (error) {
    console.error("Package API error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
