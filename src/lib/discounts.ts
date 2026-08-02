import { prisma } from "@/lib/prisma"

interface ValidationParams {
  packageId: string
  subtotal: number
  paymentMethod?: string
  platform?: string
}

export interface DiscountBreakdown {
  basePrice: number
  promoDiscount: number
  bankOfferDiscount: number
  walletOffset: number
  platformFee: number
  grandTotal: number
  couponId?: string
  bankOfferId?: string
}

/**
 * Validates a coupon code server-side and computes the eligible discount amount.
 */
export async function validateCoupon(
  code: string,
  userId: string,
  details: ValidationParams
) {
  const coupon = await prisma.coupon.findUnique({
    where: { code: code.toUpperCase() },
    include: {
      applicabilities: true,
    },
  })

  if (!coupon) {
    return { success: false, error: "Coupon not found" }
  }

  // 1. Check coupon status
  if (coupon.status !== "ACTIVE") {
    return { success: false, error: "Coupon is not active" }
  }

  // 2. Check date validity
  const now = new Date()
  if (now < coupon.startDate || now > coupon.endDate) {
    return { success: false, error: "Coupon is expired or not yet active" }
  }

  // 3. Check min booking value
  if (details.subtotal < Number(coupon.minBookingValue)) {
    return {
      success: false,
      error: `Minimum booking value of ₹${Number(coupon.minBookingValue)} not met`,
    }
  }

  // 4. Check global usage limit
  if (coupon.usageLimitTotal !== null) {
    const totalRedemptions = await prisma.couponRedemption.count({
      where: { couponId: coupon.id, status: { in: ["CONFIRMED", "PENDING"] } },
    })
    if (totalRedemptions >= coupon.usageLimitTotal) {
      return { success: false, error: "Coupon usage limit reached" }
    }
  }

  // 5. Check user usage limit
  const userRedemptions = await prisma.couponRedemption.count({
    where: {
      couponId: coupon.id,
      userId,
      status: { in: ["CONFIRMED", "PENDING"] },
    },
  })
  if (userRedemptions >= coupon.usageLimitPerUser) {
    return { success: false, error: "You have reached your limit for this coupon" }
  }

  // 6. Check campaign budget cap
  if (coupon.budgetCap !== null) {
    const spent = Number(coupon.budgetSpent)
    if (spent >= Number(coupon.budgetCap)) {
      return { success: false, error: "Coupon campaign budget exhausted" }
    }
  }

  // 7. Check first booking only rule
  if (coupon.firstBookingOnly) {
    const previousBookings = await prisma.booking.count({
      where: {
        userId,
        status: { in: ["CONFIRMED", "COMPLETED"] },
      },
    })
    if (previousBookings > 0) {
      return { success: false, error: "Coupon is only applicable for first-time bookings" }
    }
  }

  // 8. Check allowed payment methods
  if (
    coupon.allowedPaymentMethods.length > 0 &&
    details.paymentMethod &&
    !coupon.allowedPaymentMethods.includes(details.paymentMethod.toUpperCase())
  ) {
    return {
      success: false,
      error: `Coupon is not valid for payment method ${details.paymentMethod}`,
    }
  }


  // 10. Check applicability constraints
  if (coupon.applicabilities.length > 0) {
    // Fetch package details to check category and packageId matches
    const pkg = await prisma.package.findUnique({
      where: { id: details.packageId },
      select: { category: true },
    })

    if (!pkg) {
      return { success: false, error: "Associated listing not found" }
    }

    const matches = coupon.applicabilities.some((app) => {
      if (app.type === "LISTING" && app.value === details.packageId) {
        return true
      }
      if (app.type === "CATEGORY" && app.value.toUpperCase() === pkg.category.toString().toUpperCase()) {
        return true
      }
      return false
    })

    if (!matches) {
      return { success: false, error: "Coupon is not applicable to this package" }
    }
  }

  // Calculate discount amount
  let discountAmount = 0
  if (coupon.discountType === "FLAT") {
    discountAmount = Number(coupon.discountValue)
  } else if (coupon.discountType === "PERCENTAGE") {
    discountAmount = (details.subtotal * Number(coupon.discountValue)) / 100
  }

  // Apply max discount cap
  if (coupon.maxDiscountCap !== null) {
    discountAmount = Math.min(discountAmount, Number(coupon.maxDiscountCap))
  }

  // Coupon discount cannot exceed subtotal
  discountAmount = Math.min(discountAmount, details.subtotal)

  return { success: true, coupon, discountAmount }
}

/**
 * Calculates itemized pricing breakdown for checkout based on coupon, bank offers, and wallets.
 */
export async function calculateCheckoutPricing(params: {
  packageId: string
  userId: string
  travelers: number
  pricePerPerson: number
  couponCode?: string
  bankOfferId?: string
  applyWallet?: boolean
}): Promise<DiscountBreakdown> {
  const basePrice = params.pricePerPerson * params.travelers
  const platformFee = Math.round(basePrice * 0.02) // 2% platform fee

  let promoDiscount = 0
  let couponId: string | undefined

  // 1. Process Promo Code
  if (params.couponCode) {
    const valRes = await validateCoupon(params.couponCode, params.userId, {
      packageId: params.packageId,
      subtotal: basePrice,
    })
    if (valRes.success && valRes.discountAmount) {
      promoDiscount = valRes.discountAmount
      couponId = valRes.coupon?.id
    }
  }

  const subtotalAfterPromo = Math.max(0, basePrice - promoDiscount)

  let bankOfferDiscount = 0
  let bankOfferId: string | undefined

  // 2. Process Bank Offer
  if (params.bankOfferId && subtotalAfterPromo > 0) {
    const bankOffer = await prisma.bankOffer.findUnique({
      where: { id: params.bankOfferId },
    })

    if (
      bankOffer &&
      bankOffer.isActive &&
      new Date() >= bankOffer.startDate &&
      new Date() <= bankOffer.endDate &&
      subtotalAfterPromo >= Number(bankOffer.minBookingValue)
    ) {
      bankOfferDiscount = (subtotalAfterPromo * Number(bankOffer.discountPercent)) / 100
      bankOfferDiscount = Math.min(bankOfferDiscount, Number(bankOffer.maxDiscountCap))
      bankOfferId = bankOffer.id
    }
  }

  const subtotalAfterBank = Math.max(0, subtotalAfterPromo - bankOfferDiscount)

  let walletOffset = 0

  // 3. Process Wallet Balance
  if (params.applyWallet && subtotalAfterBank > 0) {
    const wallet = await prisma.wallet.findUnique({
      where: { userId: params.userId },
    })
    if (wallet && Number(wallet.balance) > 0) {
      walletOffset = Math.min(Number(wallet.balance), subtotalAfterBank)
    }
  }

  const finalSubtotal = Math.max(0, subtotalAfterBank - walletOffset)
  const grandTotal = finalSubtotal + platformFee

  return {
    basePrice,
    promoDiscount,
    bankOfferDiscount,
    walletOffset,
    platformFee,
    grandTotal,
    couponId,
    bankOfferId,
  }
}
