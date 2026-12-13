import { NextRequest, NextResponse, connection } from "next/server"
import { z } from "zod"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { readJson } from "@/lib/http"

const wishlistMutationSchema = z.object({
  packageId: z.string().trim().min(1, "packageId is required"),
  action: z.enum(["toggle", "add", "remove"]).optional().default("toggle"),
})

async function fetchUserWishlistResponse(userId: string) {
  const rows = await prisma.wishlistItem.findMany({
    where: { userId },
    include: {
      package: {
        select: {
          id: true,
          title: true,
          slug: true,
          destination: true,
          country: true,
          category: true,
          durationDays: true,
          pricePerPerson: true,
          images: true,
          avgRating: true,
          totalReviews: true,
          isActive: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  const items = rows
    .filter((r) => r.package && r.package.isActive)
    .map((r) => ({
      id: r.package.id,
      wishlistItemId: r.id,
      title: r.package.title,
      slug: r.package.slug,
      destination: r.package.destination,
      country: r.package.country,
      category: r.package.category,
      durationDays: r.package.durationDays,
      pricePerPerson: Number(r.package.pricePerPerson),
      images: r.package.images,
      avgRating: Number(r.package.avgRating),
      totalReviews: r.package.totalReviews,
      savedAt: r.createdAt.toISOString(),
    }))

  return {
    wishlistIds: items.map((i) => i.id),
    items,
  }
}

export async function GET() {
  await connection()
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const data = await fetchUserWishlistResponse(session.user.id)
    return NextResponse.json(data, { status: 200 })
  } catch (error) {
    console.error("GET /api/user/wishlist error:", error)
    return NextResponse.json(
      { error: "Failed to fetch wishlist" },
      { status: 500 }
    )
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

    const parsed = wishlistMutationSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid wishlist request" },
        { status: 400 }
      )
    }

    const { packageId, action } = parsed.data
    const userId = session.user.id

    const pkg = await prisma.package.findFirst({
      where: { id: packageId, isActive: true, deletedAt: null },
      select: { id: true },
    })
    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 })
    }

    const existing = await prisma.wishlistItem.findUnique({
      where: { userId_packageId: { userId, packageId } },
      select: { id: true },
    })

    let saved = false
    if (action === "remove") {
      if (existing) {
        await prisma.wishlistItem.delete({ where: { id: existing.id } })
      }
      saved = false
    } else if (action === "add") {
      if (!existing) {
        await prisma.wishlistItem.create({ data: { userId, packageId } })
      }
      saved = true
    } else {
      // toggle
      if (existing) {
        await prisma.wishlistItem.delete({ where: { id: existing.id } })
        saved = false
      } else {
        await prisma.wishlistItem.create({ data: { userId, packageId } })
        saved = true
      }
    }

    const data = await fetchUserWishlistResponse(userId)
    return NextResponse.json({ saved, ...data }, { status: 200 })
  } catch (error) {
    console.error("POST /api/user/wishlist error:", error)
    return NextResponse.json(
      { error: "Failed to update wishlist" },
      { status: 500 }
    )
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    let packageId = searchParams.get("packageId")?.trim() || ""

    if (!packageId) {
      const parsedBody = await req.json().catch(() => null)
      if (parsedBody && typeof parsedBody.packageId === "string") {
        packageId = parsedBody.packageId.trim()
      }
    }

    if (!packageId) {
      return NextResponse.json(
        { error: "packageId query parameter is required" },
        { status: 400 }
      )
    }

    await prisma.wishlistItem.deleteMany({
      where: {
        userId: session.user.id,
        packageId,
      },
    })

    const data = await fetchUserWishlistResponse(session.user.id)
    return NextResponse.json({ saved: false, ...data }, { status: 200 })
  } catch (error) {
    console.error("DELETE /api/user/wishlist error:", error)
    return NextResponse.json(
      { error: "Failed to remove item from wishlist" },
      { status: 500 }
    )
  }
}
