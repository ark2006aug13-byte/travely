import { prisma } from "./prisma"

interface ValidationParams {
  packageId: string
  subtotal: number
  paymentMethod?: string
  platform?: string
}

export type CheckoutPlanType = "full" | "lock999"

export interface CheckoutPricingParams {
  packageId: string
  userId: string
  travelers: number
  pricePerPerson: number
  couponCode?: string
  bankOfferId?: string
  applyWallet?: boolean
  planType?: CheckoutPlanType
  includeTaxes?: boolean
  country?: string
  departureStartDate?: Date | string
}

export interface DiscountBreakdown {
  basePrice: number
  fullPayDiscount: number
  promoDiscount: number
  bankOfferDiscount: number
  walletOffset: number
  platformFee: number
  gstAmount: number
  tcsAmount: number
  grandTotal: number
  planType: CheckoutPlanType
  depositAmount: number
  payableNow: number
  balanceDue: number
  balanceDueDate: string | null
  isInternational: boolean
  couponId?: string
  bankOfferId?: string
  couponError?: string
  bankOfferError?: string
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
 * Calculates itemized pricing breakdown for checkout based on plan type, coupon, bank offers, taxes, and wallets.
 */
export async function calculateCheckoutPricing(
  params: CheckoutPricingParams
): Promise<DiscountBreakdown> {
  const planType: CheckoutPlanType =
    params.planType === "lock999" ? "lock999" : "full"
  const taxesEnabled =
    params.planType !== undefined || Boolean(params.includeTaxes)

  const basePrice = Math.max(0, params.pricePerPerson * params.travelers)
  const platformFee = Math.round(basePrice * 0.02) // 2% platform fee
  let fullPayDiscount =
    taxesEnabled && planType === "full" && basePrice >= 1500 ? 1500 : 0

  let promoDiscount = 0
  let couponId: string | undefined
  let couponError: string | undefined
  let couponStackingAllowed = true

  // 1. Process Promo Code first so stackingAllowed governs fullPayDiscount & bankOfferDiscount
  if (params.couponCode) {
    const valRes = await validateCoupon(params.couponCode, params.userId, {
      packageId: params.packageId,
      subtotal: basePrice,
    })
    if (valRes.success && valRes.coupon) {
      couponStackingAllowed = valRes.coupon.stackingAllowed
      if (!couponStackingAllowed) {
        fullPayDiscount = 0
      }
      const subtotalAfterPlan = Math.max(0, basePrice - fullPayDiscount)
      promoDiscount = Math.min(valRes.discountAmount ?? 0, subtotalAfterPlan)
      couponId = valRes.coupon.id
    } else {
      couponError = valRes.error || "Invalid coupon code"
    }
  }

  const subtotalAfterPlan = Math.max(0, basePrice - fullPayDiscount)
  const subtotalAfterPromo = Math.max(0, subtotalAfterPlan - promoDiscount)

  let bankOfferDiscount = 0
  let bankOfferId: string | undefined
  let bankOfferError: string | undefined

  // 2. Process Bank Offer (disallowed when a non-stackable coupon is applied)
  if (params.bankOfferId) {
    if (couponId && !couponStackingAllowed) {
      bankOfferDiscount = 0
      bankOfferId = undefined
    } else if (subtotalAfterPromo > 0) {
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
        bankOfferDiscount =
          (subtotalAfterPromo * Number(bankOffer.discountPercent)) / 100
        bankOfferDiscount = Math.min(
          bankOfferDiscount,
          Number(bankOffer.maxDiscountCap),
          subtotalAfterPromo
        )
        bankOfferId = bankOffer.id
      } else {
        bankOfferError = "Selected bank offer is invalid or ineligible"
      }
    } else {
      bankOfferError = "Selected bank offer is ineligible for zero-subtotal booking"
    }
  }

  const subtotalAfterBank = Math.max(0, subtotalAfterPromo - bankOfferDiscount)

  // 3. Process Taxes (5% GST + 5% TCS for international non-India packages)
  let country = params.country
  if (taxesEnabled && !country) {
    const pkg = await prisma.package.findUnique({
      where: { id: params.packageId },
      select: { country: true },
    })
    country = pkg?.country || "India"
  }
  const isInternational = Boolean(
    country &&
      country.trim().length > 0 &&
      country.trim().toLowerCase() !== "india"
  )
  const gstAmount = taxesEnabled ? Math.round(subtotalAfterBank * 0.05) : 0
  const tcsAmount =
    taxesEnabled && isInternational ? Math.round(subtotalAfterBank * 0.05) : 0

  const totalBeforeWallet =
    subtotalAfterBank + gstAmount + tcsAmount + platformFee

  // 4. Plan Split & Wallet Balance
  const rawDeposit =
    taxesEnabled && planType === "lock999"
      ? Math.min(999, totalBeforeWallet)
      : totalBeforeWallet

  let walletOffset = 0
  if (params.applyWallet && rawDeposit > 0) {
    const wallet = await prisma.wallet.findUnique({
      where: { userId: params.userId },
    })
    if (wallet && Number(wallet.balance) > 0) {
      walletOffset = Math.min(Number(wallet.balance), rawDeposit)
    }
  }

  const grandTotal = Math.max(0, totalBeforeWallet - walletOffset)
  const depositAmount =
    taxesEnabled && planType === "lock999" ? rawDeposit : grandTotal
  const payableNow =
    taxesEnabled && planType === "lock999"
      ? Math.max(0, depositAmount - walletOffset)
      : grandTotal
  const balanceDue =
    taxesEnabled && planType === "lock999"
      ? Math.max(0, totalBeforeWallet - depositAmount)
      : 0

  let balanceDueDate: string | null = null
  if (taxesEnabled && planType === "lock999" && params.departureStartDate) {
    const depDate = new Date(params.departureStartDate)
    if (!Number.isNaN(depDate.getTime())) {
      const due = new Date(depDate.getTime() - 15 * 24 * 60 * 60 * 1000)
      const now = new Date()
      balanceDueDate = (due > now ? due : now).toISOString()
    }
  }

  return {
    basePrice,
    fullPayDiscount,
    promoDiscount,
    bankOfferDiscount,
    walletOffset,
    platformFee,
    gstAmount,
    tcsAmount,
    grandTotal,
    planType,
    depositAmount,
    payableNow,
    balanceDue,
    balanceDueDate,
    isInternational,
    couponId,
    bankOfferId,
    couponError,
    bankOfferError,
  }
}
