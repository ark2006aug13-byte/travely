import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { validateCoupon, calculateCheckoutPricing, type CheckoutPlanType } from "@/lib/discounts"
import { prisma } from "@/lib/prisma"
import { readJson } from "@/lib/http"
import { z } from "zod"

const validateCouponSchema = z.object({
  code: z.string().trim().max(40).optional(),
  packageId: z.string().trim().min(1, "packageId is required"),
  travelers: z.coerce.number().int().min(1).max(50).optional().default(1),
  bankOfferId: z.string().trim().max(128).optional(),
  applyWallet: z.boolean().optional().default(false),
  planType: z.enum(["full", "lock999"]).optional(),
  includeTaxes: z.boolean().optional(),
  departureStartDate: z.string().trim().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = validateCouponSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid validation payload" },
        { status: 400 }
      )
    }

    const {
      code,
      packageId,
      travelers,
      bankOfferId,
      applyWallet,
      planType,
      includeTaxes,
      departureStartDate,
    } = parsed.data

    const userId = session.user.id

    // Always use server-side package price/country from DB (never trust client pricePerPerson)
    const pkg = await prisma.package.findFirst({
      where: {
        id: packageId,
        isActive: true,
        deletedAt: null,
        moderationStatus: "APPROVED",
      },
      select: { id: true, pricePerPerson: true, country: true },
    })

    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 })
    }

    const resolvedPricePerPerson = Number(pkg.pricePerPerson)

    // Fetch active bank offers to list at checkout
    const activeBankOffers = await prisma.bankOffer.findMany({
      where: {
        isActive: true,
        startDate: { lte: new Date() },
        endDate: { gte: new Date() },
      },
    })

    // If code is supplied, run direct validation first to return specific coupon errors
    if (code) {
      const basePrice = resolvedPricePerPerson * travelers
      const couponCheck = await validateCoupon(code, userId, {
        packageId,
        subtotal: basePrice,
      })
      if (!couponCheck.success) {
        return NextResponse.json({ error: couponCheck.error }, { status: 400 })
      }
    }

    const normalizedPlanType: CheckoutPlanType | undefined =
      planType === "lock999" ? "lock999" : planType === "full" ? "full" : undefined

    // Run full checkout pricing stacking calculation
    const breakdown = await calculateCheckoutPricing({
      packageId,
      userId,
      travelers,
      pricePerPerson: resolvedPricePerPerson,
      couponCode: code,
      bankOfferId,
      applyWallet: Boolean(applyWallet),
      planType: normalizedPlanType,
      includeTaxes: includeTaxes ?? normalizedPlanType !== undefined,
      country: pkg.country,
      departureStartDate,
    })

    return NextResponse.json({
      success: true,
      valid: true,
      discount: breakdown.promoDiscount,
      finalAmount: breakdown.grandTotal,
      breakdown,
      bankOffers: activeBankOffers.map((b) => ({
        id: b.id,
        bankName: b.bankName,
        title: b.title,
        discountPercent: Number(b.discountPercent),
        maxDiscountCap: Number(b.maxDiscountCap),
        minBookingValue: Number(b.minBookingValue),
      })),
    })
  } catch (error: unknown) {
    console.error("Coupon validation route error:", error)
    const message = error instanceof Error ? error.message : "Validation failed"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
