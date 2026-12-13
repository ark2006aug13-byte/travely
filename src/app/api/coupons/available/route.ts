import { NextRequest, NextResponse, connection } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  await connection()
  try {
    const { searchParams } = new URL(req.url)
    const packageId = searchParams.get("packageId")

    if (!packageId) {
      return NextResponse.json({ error: "packageId is required" }, { status: 400 })
    }

    const pkg = await prisma.package.findUnique({
      where: { id: packageId },
      select: { providerId: true, category: true }
    })

    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 })
    }

    // Fetch active coupons applicable to this package
    const coupons = await prisma.coupon.findMany({
      where: {
        status: "ACTIVE",
        startDate: { lte: new Date() },
        endDate: { gte: new Date() },
        OR: [
          {
            fundedBy: "ADMIN",
            OR: [
              { applicabilities: { none: {} } },
              { applicabilities: { some: { type: "CATEGORY", value: pkg.category } } },
              { applicabilities: { some: { type: "LISTING", value: packageId } } }
            ]
          },
          {
            fundedBy: "PROVIDER",
            providerId: pkg.providerId,
            OR: [
              { applicabilities: { none: {} } },
              { applicabilities: { some: { type: "CATEGORY", value: pkg.category } } },
              { applicabilities: { some: { type: "LISTING", value: packageId } } }
            ]
          }
        ]
      }
    })

    return NextResponse.json({
      coupons: coupons.map(c => ({
        id: c.id,
        code: c.code,
        title: c.title,
        description: c.description,
        discountType: c.discountType,
        discountValue: Number(c.discountValue),
        maxDiscountCap: c.maxDiscountCap ? Number(c.maxDiscountCap) : null,
        minBookingValue: Number(c.minBookingValue)
      }))
    })

  } catch (error: unknown) {
    console.error("Available coupons GET error:", error)
    return NextResponse.json({ error: "Failed to fetch available coupons" }, { status: 500 })
  }
}
