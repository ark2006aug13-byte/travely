import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const [coupons, bankOffers, commissionAdjustments, systemSettings] = await Promise.all([
      prisma.coupon.findMany({
        orderBy: { createdAt: "desc" },
        include: { applicabilities: true }
      }),
      prisma.bankOffer.findMany({
        orderBy: { createdAt: "desc" }
      }),
      prisma.commissionAdjustment.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          booking: {
            select: {
              id: true,
              totalAmount: true,
              status: true
            }
          },
          provider: {
            select: { businessName: true }
          }
        }
      }),
      prisma.systemSetting.findMany()
    ])

    return NextResponse.json({
      coupons,
      bankOffers,
      commissionAdjustments,
      systemSettings
    })
  } catch (error: any) {
    console.error("Admin coupons GET error:", error)
    return NextResponse.json({ error: error.message || "Failed to fetch admin data" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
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
      stackingAllowed,
      priority,
      budgetCap,
      applicabilities
    } = await req.json()

    if (!code || !title || !discountType || !discountValue || !startDate || !endDate) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const coupon = await prisma.coupon.create({
      data: {
        code: code.toUpperCase(),
        title,
        description,
        fundedBy: "ADMIN",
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
        stackingAllowed: !!stackingAllowed,
        priority: priority ? parseInt(priority, 10) : 0,
        budgetCap: budgetCap || null,
        createdById: session.user.id,
        updatedById: session.user.id,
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
    console.error("Admin coupon POST error:", error)
    return NextResponse.json({ error: error.message || "Failed to create coupon" }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id, status } = await req.json()

    if (!id || !status) {
      return NextResponse.json({ error: "Missing coupon ID or status" }, { status: 400 })
    }

    const coupon = await prisma.coupon.update({
      where: { id },
      data: { status }
    })

    return NextResponse.json({ success: true, coupon })
  } catch (error: any) {
    console.error("Admin coupon PUT error:", error)
    return NextResponse.json({ error: error.message || "Failed to update coupon" }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { settings } = await req.json() // Array of { key, value }

    const updates = settings.map((set: any) =>
      prisma.systemSetting.upsert({
        where: { key: set.key },
        update: { value: String(set.value) },
        create: { key: set.key, value: String(set.value) }
      })
    )

    await prisma.$transaction(updates)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error("Admin settings PATCH error:", error)
    return NextResponse.json({ error: error.message || "Failed to update settings" }, { status: 500 })
  }
}
