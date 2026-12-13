import { NextRequest, NextResponse, connection } from "next/server"
import { prisma } from "@/lib/prisma"
import { PackageCategory, Prisma } from "@prisma/client"

export async function GET(req: NextRequest) {
  await connection()
  try {
    const { searchParams } = new URL(req.url)
    const q = (searchParams.get("q") || searchParams.get("query") || "")
      .trim()
      .slice(0, 120)

    if (!q || q.length < 1) {
      return NextResponse.json({ destinations: [], packages: [] })
    }

    // Check if query matches any PackageCategory enum (case-insensitive)
    const upperQ = q.toUpperCase()
    const validCategory = Object.values(PackageCategory).find(
      (cat) => cat === upperQ || cat.includes(upperQ)
    )

    const packageWhere: Prisma.PackageWhereInput = {
      isActive: true,
      deletedAt: null,
      moderationStatus: "APPROVED",
      provider: { status: "VERIFIED" },
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { destination: { contains: q, mode: "insensitive" } },
        { country: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        ...(validCategory ? [{ category: validCategory }] : []),
      ],
    }

    // Fetch matching packages
    const packages = await prisma.package.findMany({
      where: packageWhere,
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
      },
      take: 6,
      orderBy: { avgRating: "desc" },
    })

    // Fetch matching destinations based on destination name or country
    const matchingDestPackages = await prisma.package.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        moderationStatus: "APPROVED",
        provider: { status: "VERIFIED" },
        OR: [
          { destination: { contains: q, mode: "insensitive" } },
          { country: { contains: q, mode: "insensitive" } },
        ],
      },
      select: {
        destination: true,
        country: true,
        images: true,
      },
      take: 20,
    })

    const destMap = new Map<string, { name: string; country: string; image: string; packageCount: number }>()
    for (const p of matchingDestPackages) {
      const key = `${p.destination.toLowerCase()}-${p.country.toLowerCase()}`
      if (!destMap.has(key)) {
        destMap.set(key, {
          name: p.destination,
          country: p.country,
          image: p.images[0] || "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80",
          packageCount: 1,
        })
      } else {
        const item = destMap.get(key)!
        item.packageCount += 1
      }
    }

    const destinations = Array.from(destMap.values()).slice(0, 4)

    return NextResponse.json({
      destinations,
      packages: packages.map((pkg) => ({
        ...pkg,
        pricePerPerson: Number(pkg.pricePerPerson),
        avgRating: Number(pkg.avgRating),
      })),
    })
  } catch (error) {
    console.error("Search API error:", error)
    return NextResponse.json({ error: "Failed to search", destinations: [], packages: [] }, { status: 500 })
  }
}
