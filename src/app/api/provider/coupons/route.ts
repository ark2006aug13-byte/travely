import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    const provider = await prisma.provider.findUnique({
      where: { userId: session?.user?.id || "" },
    })

    if (!provider) {
      return NextResponse.json({ error: "Unauthorized. Provider profile not found." }, { status: 401 })
    }

    const [coupons, commissionAdjustments] = await Promise.all([
      prisma.coupon.findMany({
        where: { providerId: provider.id },
        orderBy: { createdAt: "desc" },
        include: { applicabilities: true }
      }),
      prisma.commissionAdjustment.findMany({
        where: { providerId: provider.id },
        orderBy: { createdAt: "desc" },
        include: {
          booking: {
            select: {
              id: true,
              totalAmount: true,
              status: true
            }
          }
        }
      })
    ])

    return NextResponse.json({
      coupons,
      commissionAdjustments
    })
  } catch (error: any) {
    console.error("Provider coupons GET error:", error)
    return NextResponse.json({ error: error.message || "Failed to fetch provider data" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    const provider = await prisma.provider.findUnique({
      where: { userId: session?.user?.id || "" },
    })

    if (!provider) {
      return NextResponse.json({ error: "Unauthorized. Provider profile not found." }, { status: 401 })
    }

    const {
      code,
      title,
      description,
      discountType,
      discountValue,
      maxDiscountCap,
      minBookingValue,
      startDate,
      endDate,
      usageLimitTotal,
      usageLimitPerUser,
      firstBookingOnly,
      allowedPaymentMethods,
      status,
      applicabilities,
      budgetCap
    } = await req.json()

    if (!code || !title || !discountType || !discountValue || !startDate || !endDate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // 1. Verify provider ceiling from platform-wide settings
    const ceilingSetting = await prisma.systemSetting.findUnique({
      where: { key: "MAX_PROVIDER_DISCOUNT_PERCENT" }
    })
    const maxDiscountPercent = ceilingSetting ? parseFloat(ceilingSetting.value) : 50.00

    if (discountType === "PERCENTAGE" && parseFloat(discountValue) > maxDiscountPercent) {
      return NextResponse.json({
        error: `Discount value exceeds platform limit of ${maxDiscountPercent}%`
      }, { status: 400 })
    }

    // 2. Verify all listing applicabilities belong to this provider
    if (applicabilities && applicabilities.length > 0) {
      for (const app of applicabilities) {
        if (app.type === "LISTING") {
          const pkg = await prisma.package.findUnique({
            where: { id: app.value },
            select: { providerId: true }
          })
          if (!pkg || pkg.providerId !== provider.id) {
            return NextResponse.json({
              error: `Listing ${app.value} does not belong to this provider.`
            }, { status: 400 })
          }
        }
      }
    }

    const coupon = await prisma.coupon.create({
      data: {
        code: code.toUpperCase(),
        title,
        description,
        fundedBy: "PROVIDER",
        providerId: provider.id,
        discountType,
        discountValue,
        maxDiscountCap,
        minBookingValue: minBookingValue || 0.00,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        usageLimitTotal: usageLimitTotal ? parseInt(usageLimitTotal, 10) : null,
        usageLimitPerUser: usageLimitPerUser ? parseInt(usageLimitPerUser, 10) : 1,
        firstBookingOnly: !!firstBookingOnly,
        allowedPaymentMethods: allowedPaymentMethods || [],
        status: status || "DRAFT",
        budgetCap: budgetCap ? parseFloat(budgetCap) : null,
        createdById: session?.user?.id || "",
        updatedById: session?.user?.id || "",
        applicabilities: applicabilities ? {
          create: applicabilities.map((app: any) => ({
            type: app.type,
            value: app.value
          }))
        } : undefined
      }
    })

    return NextResponse.json({ success: true, coupon }, { status: 201 })
  } catch (error: any) {
    console.error("Provider coupon POST error:", error)
    return NextResponse.json({ error: error.message || "Failed to create coupon" }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await auth()
    const provider = await prisma.provider.findUnique({
      where: { userId: session?.user?.id || "" },
    })

    if (!provider) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id, status } = await req.json()

    if (!id || !status) {
      return NextResponse.json({ error: "Missing coupon ID or status" }, { status: 400 })
    }

    // Verify ownership
    const couponToCheck = await prisma.coupon.findUnique({
      where: { id }
    })

    if (couponToCheck?.providerId !== provider.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const coupon = await prisma.coupon.update({
      where: { id },
      data: { status }
    })

    return NextResponse.json({ success: true, coupon })
  } catch (error: any) {
    console.error("Provider coupon PUT error:", error)
    return NextResponse.json({ error: error.message || "Failed to update coupon" }, { status: 500 })
  }
}
