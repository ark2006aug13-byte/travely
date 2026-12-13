import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { isAdminRole } from "@/lib/authRoles"

const applicabilitySchema = z.object({
  type: z.enum(["CATEGORY", "LISTING"]),
  value: z.string().trim().min(1).max(128),
})

const createCouponSchema = z.object({
  code: z.string().trim().min(2).max(40),
  title: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).optional().nullable(),
  discountType: z.enum(["FLAT", "PERCENTAGE"]),
  discountValue: z.coerce.number().positive(),
  maxDiscountCap: z.coerce.number().positive().optional().nullable(),
  minBookingValue: z.coerce.number().min(0).optional().default(0),
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  usageLimitTotal: z.coerce.number().int().positive().optional().nullable(),
  usageLimitPerUser: z.coerce.number().int().positive().optional().default(1),
  firstBookingOnly: z.boolean().optional().default(false),
  allowedPaymentMethods: z.array(z.string().trim().min(1)).optional().default([]),
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED", "EXPIRED"]).optional().default("DRAFT"),
  stackingAllowed: z.boolean().optional().default(false),
  priority: z.coerce.number().int().optional().default(0),
  budgetCap: z.coerce.number().positive().optional().nullable(),
  applicabilities: z.array(applicabilitySchema).optional(),
})

const updateCouponStatusSchema = z.object({
  id: z.string().trim().min(1),
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED", "EXPIRED"]),
})

const updateSettingsSchema = z.object({
  settings: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(100),
        value: z.union([z.string(), z.number(), z.boolean()]),
      })
    )
    .min(1)
    .max(50),
})

async function requireAdmin() {
  const session = await auth()
  if (!session?.user?.id) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
  }
  if (!isAdminRole(session.user.role)) {
    return { error: NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 }) }
  }
  return { session }
}

export async function GET() {
  try {
    const authRes = await requireAdmin()
    if ("error" in authRes) return authRes.error

    const [coupons, bankOffers, commissionAdjustments, systemSettings] = await Promise.all([
      prisma.coupon.findMany({
        orderBy: { createdAt: "desc" },
        include: { applicabilities: true },
      }),
      prisma.bankOffer.findMany({
        orderBy: { createdAt: "desc" },
      }),
      prisma.commissionAdjustment.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          booking: {
            select: {
              id: true,
              totalAmount: true,
              status: true,
            },
          },
          provider: {
            select: { businessName: true },
          },
        },
      }),
      prisma.systemSetting.findMany(),
    ])

    return NextResponse.json({
      coupons,
      bankOffers,
      commissionAdjustments,
      systemSettings,
    })
  } catch (error) {
    console.error("Admin coupons GET error:", error)
    return NextResponse.json({ error: "Failed to fetch admin data" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const authRes = await requireAdmin()
    if ("error" in authRes) return authRes.error

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = createCouponSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid coupon input" },
        { status: 400 }
      )
    }

    const d = parsed.data
    const start = new Date(d.startDate)
    const end = new Date(d.endDate)
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return NextResponse.json({ error: "Invalid start or end date" }, { status: 400 })
    }
    if (d.discountType === "PERCENTAGE" && d.discountValue > 100) {
      return NextResponse.json({ error: "Percentage discount cannot exceed 100%" }, { status: 400 })
    }

    const coupon = await prisma.coupon.create({
      data: {
        code: d.code.toUpperCase(),
        title: d.title,
        description: d.description ?? null,
        fundedBy: "ADMIN",
        discountType: d.discountType,
        discountValue: d.discountValue,
        maxDiscountCap: d.maxDiscountCap ?? null,
        minBookingValue: d.minBookingValue,
        startDate: start,
        endDate: end,
        usageLimitTotal: d.usageLimitTotal ?? null,
        usageLimitPerUser: d.usageLimitPerUser,
        firstBookingOnly: d.firstBookingOnly,
        allowedPaymentMethods: d.allowedPaymentMethods,
        status: d.status,
        stackingAllowed: d.stackingAllowed,
        priority: d.priority,
        budgetCap: d.budgetCap ?? null,
        createdById: authRes.session.user.id,
        updatedById: authRes.session.user.id,
        applicabilities: d.applicabilities?.length
          ? {
              create: d.applicabilities.map((app) => ({
                type: app.type,
                value: app.value,
              })),
            }
          : undefined,
      },
    })

    return NextResponse.json({ success: true, coupon }, { status: 201 })
  } catch (error: unknown) {
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json({ error: "Coupon code already exists" }, { status: 409 })
    }
    console.error("Admin coupon POST error:", error)
    return NextResponse.json({ error: "Failed to create coupon" }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const authRes = await requireAdmin()
    if ("error" in authRes) return authRes.error

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = updateCouponStatusSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json({ error: "Missing or invalid coupon ID or status" }, { status: 400 })
    }

    const coupon = await prisma.coupon.update({
      where: { id: parsed.data.id },
      data: { status: parsed.data.status, updatedById: authRes.session.user.id },
    })

    return NextResponse.json({ success: true, coupon })
  } catch (error) {
    console.error("Admin coupon PUT error:", error)
    return NextResponse.json({ error: "Failed to update coupon" }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const authRes = await requireAdmin()
    if ("error" in authRes) return authRes.error

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = updateSettingsSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid settings payload" }, { status: 400 })
    }

    await prisma.$transaction(
      parsed.data.settings.map((set) =>
        prisma.systemSetting.upsert({
          where: { key: set.key },
          update: { value: String(set.value) },
          create: { key: set.key, value: String(set.value) },
        })
      )
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Admin settings PATCH error:", error)
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 })
  }
}
