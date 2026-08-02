import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { validateCoupon, calculateCheckoutPricing } from "@/lib/discounts"
import { prisma } from "@/lib/prisma"

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { code, packageId, travelers, pricePerPerson, bankOfferId, applyWallet } = await req.json()

    if (!packageId) {
      return NextResponse.json({ error: "packageId is required" }, { status: 400 })
    }

    const userId = session.user.id

    // Fetch active bank offers to list at checkout
    const activeBankOffers = await prisma.bankOffer.findMany({
      where: {
        isActive: true,
        startDate: { lte: new Date() },
        endDate: { gte: new Date() }
      }
    })

    // If code is supplied, run direct validation first to return specific coupon errors
    if (code) {
      const basePrice = pricePerPerson && travelers ? pricePerPerson * travelers : 0
      const couponCheck = await validateCoupon(code, userId, {
        packageId,
        subtotal: basePrice || 1, // fallback to prevent division by zero in mock tests
      })
      if (!couponCheck.success) {
        return NextResponse.json({ error: couponCheck.error }, { status: 400 })
      }
    }

    // Run full checkout pricing stacking calculation
    const breakdown = await calculateCheckoutPricing({
      packageId,
      userId,
      travelers: travelers || 1,
      pricePerPerson: pricePerPerson || 0,
      couponCode: code,
      bankOfferId,
      applyWallet: !!applyWallet
    })

    return NextResponse.json({
      success: true,
      breakdown,
      bankOffers: activeBankOffers.map(b => ({
        id: b.id,
        bankName: b.bankName,
        title: b.title,
        discountPercent: Number(b.discountPercent),
        maxDiscountCap: Number(b.maxDiscountCap),
        minBookingValue: Number(b.minBookingValue)
      }))
    })

  } catch (error: any) {
    console.error("Coupon validation route error:", error)
    return NextResponse.json({ error: error.message || "Validation failed" }, { status: 500 })
  }
}
