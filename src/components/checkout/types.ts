export type AvailableDate = {
  id: string
  startDate: string
  endDate: string
  spotsLeft: number
}

export type CheckoutPackage = {
  id: string
  title: string
  slug: string
  destination: string
  country: string
  durationDays: number
  pricePerPerson: number
  maxTravelers: number
  images: string[]
  avgRating: number
  totalReviews?: number
  inclusions: string[]
  availableDates: AvailableDate[]
  provider: { businessName: string }
}

export type TravelerManifestEntry = {
  fullName: string
  age: string
  gender: string
  idType: string
  idNumber: string
}

export type AvailableCouponItem = {
  id: string
  code: string
  title: string
  description?: string | null
  discountType?: string
  discountValue?: number
}

export type BankOfferItem = {
  id: string
  bankName: string
  title: string
}

export type CheckoutPlanType = "full" | "lock999"

export type CheckoutBreakdown = {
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
}

export const INITIAL_BREAKDOWN: CheckoutBreakdown = {
  basePrice: 0,
  fullPayDiscount: 0,
  promoDiscount: 0,
  bankOfferDiscount: 0,
  walletOffset: 0,
  platformFee: 0,
  gstAmount: 0,
  tcsAmount: 0,
  grandTotal: 0,
  planType: "full",
  depositAmount: 0,
  payableNow: 0,
  balanceDue: 0,
  balanceDueDate: null,
  isInternational: false,
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`
}

export function formatCheckoutDate(dateStr: string): string {
  const parsed = new Date(dateStr)
  if (Number.isNaN(parsed.getTime())) return dateStr
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}
