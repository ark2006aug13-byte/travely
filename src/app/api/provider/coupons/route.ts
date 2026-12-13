import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { ensureVerifiedProvider, isUserAdmin } from "@/lib/providerAuth"
import { z } from "zod"
import { readJson } from "@/lib/http"

const applicabilitySchema = z.object({
  type: z.enum(["CATEGORY", "LISTING"]),
  value: z.string().trim().min(1).max(128),
})

const createProviderCouponSchema = z.object({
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
  budgetCap: z.coerce.number().positive().optional().nullable(),
  applicabilities: z.array(applicabilitySchema).optional(),
})

const updateProviderCouponSchema = z.object({
  id: z.string().trim().min(1),
  status: z.enum(["DRAFT", "ACTIVE", "PAUSED", "EXPIRED"]),
})

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const provider = await ensureVerifiedProvider(session.user)

    if (!provider) {
      return NextResponse.json(
        { error: "Unauthorized. Provider profile not found." },
        { status: 403 }
      )
    }

    const [coupons, commissionAdjustments] = await Promise.all([
      prisma.coupon.findMany({
        where: { providerId: provider.id },
        orderBy: { createdAt: "desc" },
        include: { applicabilities: true },
      }),
      prisma.commissionAdjustment.findMany({
        where: { providerId: provider.id },
        orderBy: { createdAt: "desc" },
        include: {
          booking: {
            select: {
              id: true,
              totalAmount: true,
              status: true,
            },
          },
        },
      }),
    ])

    return NextResponse.json({
      coupons,
      commissionAdjustments,
    })
  } catch (error) {
    console.error("Provider coupons GET error:", error)
    return NextResponse.json({ error: "Failed to fetch provider data" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const provider = await ensureVerifiedProvider(session.user)

    if (!provider || provider.status !== "VERIFIED") {
      return NextResponse.json(
        { error: "Forbidden. Verified provider profile required." },
        { status: 403 }
      )
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = createProviderCouponSchema.safeParse(parsedBody.data)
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

    const ceilingSetting = await prisma.systemSetting.findUnique({
      where: { key: "MAX_PROVIDER_DISCOUNT_PERCENT" },
    })
    const maxDiscountPercent = ceilingSetting ? parseFloat(ceilingSetting.value) : 50.0

    if (d.discountType === "PERCENTAGE" && d.discountValue > maxDiscountPercent) {
      return NextResponse.json(
        { error: `Discount value exceeds platform limit of ${maxDiscountPercent}%` },
        { status: 400 }
      )
    }

    if (d.applicabilities && d.applicabilities.length > 0) {
      for (const app of d.applicabilities) {
        if (app.type === "LISTING") {
          const pkg = await prisma.package.findUnique({
            where: { id: app.value },
            select: { providerId: true },
          })
          if (!pkg || pkg.providerId !== provider.id) {
            return NextResponse.json(
              { error: `Listing ${app.value} does not belong to this provider.` },
              { status: 403 }
            )
          }
        }
      }
    }

    const coupon = await prisma.coupon.create({
      data: {
        code: d.code.toUpperCase(),
        title: d.title,
        description: d.description ?? null,
        fundedBy: "PROVIDER",
        providerId: provider.id,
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
        budgetCap: d.budgetCap ?? null,
        createdById: session.user.id,
        updatedById: session.user.id,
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
    console.error("Provider coupon POST error:", error)
    return NextResponse.json({ error: "Failed to create coupon" }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const provider = await ensureVerifiedProvider(session.user)

    if (!provider || provider.status !== "VERIFIED") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const isAdmin = isUserAdmin(session.user.role, session.user.email)

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = updateProviderCouponSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json({ error: "Missing or invalid coupon ID or status" }, { status: 400 })
    }

    const couponToCheck = await prisma.coupon.findUnique({
      where: { id: parsed.data.id },
    })

    if (!couponToCheck || (!isAdmin && couponToCheck.providerId !== provider.id)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const coupon = await prisma.coupon.update({
      where: { id: parsed.data.id },
      data: { status: parsed.data.status, updatedById: session.user.id },
    })

    return NextResponse.json({ success: true, coupon })
  } catch (error) {
    console.error("Provider coupon PUT error:", error)
    return NextResponse.json({ error: "Failed to update coupon" }, { status: 500 })
  }
}
