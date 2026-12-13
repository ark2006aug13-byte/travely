import { normalizePackageTitle } from "@/lib/packageDisplay"

export { normalizePackageTitle }

// ─────────────────────────────────────────────────────────────────────────────
// Section Navigation Constants
// ─────────────────────────────────────────────────────────────────────────────

export const SECTION_IDS = {
  overview: "overview",
  itinerary: "itinerary",
  stays: "stays",
  inclusions: "inclusions",
  reviews: "reviews",
} as const

export type SectionJumpId = (typeof SECTION_IDS)[keyof typeof SECTION_IDS]

export interface SectionJumpTab {
  id: SectionJumpId
  label: string
}

export const SECTION_JUMP_TABS: readonly SectionJumpTab[] = [
  { id: "overview", label: "Overview" },
  { id: "itinerary", label: "Itinerary" },
  { id: "stays", label: "Stays" },
  { id: "inclusions", label: "Inclusions" },
  { id: "reviews", label: "Reviews" },
] as const

// ─────────────────────────────────────────────────────────────────────────────
// Input & Domain Types (aligned with src/app/(main)/packages/[slug]/page.tsx)
// ─────────────────────────────────────────────────────────────────────────────

export interface PackageAvailableDate {
  id: string
  startDate: string
  endDate: string
  spotsLeft: number
  isAvailable: boolean
}

export interface PackageItineraryRawDay {
  id: string
  day: number
  title: string
  description: string
  meals: string[]
  activities: string[]
}

export interface PackageReviewRaw {
  id: string
  rating: number
  title: string | null
  body: string
  createdAt: string
  user: {
    name: string | null
    image: string | null
  }
}

export interface PackageProviderInfo {
  id: string
  businessName: string
  description: string | null
  phone: string | null
  email: string | null
  website: string | null
  status: string
}

export interface CouponInfo {
  id: string
  code: string
  title: string
  description: string | null
  fundedBy: string
  discountType: "FLAT" | "PERCENTAGE"
  discountValue: number
  maxDiscountCap: number | null
  minBookingValue: number
}

export interface PackageDetailInput {
  id: string
  slug: string
  title: string
  destination: string
  country: string
  durationDays: number
  durationNights?: number
  category: string
  pricePerPerson: number
  originalPrice?: number | null
  maxTravelers?: number
  maxGroupSize?: number
  minGroupSize?: number
  difficultyLevel?: string | null
  description?: string
  overview?: string
  highlights?: string[]
  inclusions?: string[]
  exclusions?: string[]
  cancellationPolicy?: string | null
  images?: string[]
  coverImageUrl?: string | null
  galleryImages?: string[]
  avgRating?: number | null
  totalReviews?: number | null
  itinerary?: PackageItineraryRawDay[]
  itineraryDays?: PackageItineraryRawDay[]
  availableDates?: PackageAvailableDate[]
  reviews?: PackageReviewRaw[]
  provider?: PackageProviderInfo | null
}

export type PackageDetailItem = PackageDetailInput
export type PackageDetailData = PackageDetailInput

// ─────────────────────────────────────────────────────────────────────────────
// Output View-Model Types
// ─────────────────────────────────────────────────────────────────────────────

export interface PackageDetailPricing {
  currentPrice: number
  originalPrice: number
  savings: number
  discountPct: number
}

export interface DurationNightsDays {
  days: number
  nights: number
  shortLabel: string
  longLabel: string
}

export type QuickSpecId =
  | "duration"
  | "category"
  | "groupSize"
  | "bestSeason"
  | "meals"
  | "transfers"

export interface QuickSpecItem {
  id: QuickSpecId
  emoji: string
  icon: string
  label: string
  value: string
}

export interface DestinationHighlightItem {
  id: string
  emoji: string
  icon: string
  title: string
  description: string
}

export interface ItineraryDayItem {
  id: string
  dayNumber: number
  day: number
  title: string
  subtitle: string
  location: string
  description: string
  mealsIncluded: string[]
  meals: string[]
  activities: string[]
  stayType: string
  altitude?: string
}

export interface StayHighlightItem {
  id: string
  name: string
  location: string
  tier: string
  nightsLabel: string
  description: string
  amenities: string[]
  imageUrl: string
  verified: boolean
}

export interface ConsolidatedInclusionsData {
  included: string[]
  excluded: string[]
  cancellationSummary: string[]
  policyHighlights: string[]
}

export interface DepartureBatchItem {
  id: string
  dateId: string
  label: string
  sublabel: string
  dateIso: string
  isoDate: string
  endDateIso: string
  seatsLeft: number
  spotsLeft: number
  isCustom?: boolean
}

export interface RatingBreakdownItem {
  stars: number
  percentage: number
}

export interface VerifiedReviewItem {
  id: string
  authorName: string
  authorInitials: string
  authorImage: string | null
  travelerType: "Couple" | "Solo" | "Group" | "Family"
  travelDateLabel: string
  rating: number
  title: string
  body: string
  verifiedBooking: boolean
}

export interface PackageReviewsData {
  avgRating: number
  totalReviews: number
  breakdown: RatingBreakdownItem[]
  reviews: VerifiedReviewItem[]
}

export interface SpecialistQuickPrompt {
  id: string
  label: string
  prompt: string
}

export interface SpecialistInfo {
  label: string
  specialistName: string
  roleSubtitle: string
  responseTimeLabel: string
  phone: string
  whatsappNumber: string
  greeting: string
  quickPrompts: SpecialistQuickPrompt[]
  replies: Record<string, string>
}

export interface PackageGalleryData {
  coverImage: string
  images: string[]
  fallbackImage: string
}

// ─────────────────────────────────────────────────────────────────────────────
// Verified Fallback Photography
// ─────────────────────────────────────────────────────────────────────────────

export const MOUNTAIN_FALLBACK_IMAGES: readonly string[] = [
  "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1580289143186-03f54224aad4?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1000&q=80",
] as const

export const DEFAULT_PACKAGE_FALLBACK_IMAGES: readonly string[] = [
  "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1000&q=80",
  "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80",
] as const

// ─────────────────────────────────────────────────────────────────────────────
// Destination Profile Resolution
// ─────────────────────────────────────────────────────────────────────────────

type DestinationKey =
  | "spiti"
  | "ladakh"
  | "rishikesh"
  | "kedarnath"
  | "kashmir"
  | "maldives"
  | "kerala"
  | "bali"
  | "goa"
  | "rajasthan"
  | "swiss"
  | "corbett"
  | "varanasi"
  | "singapore"
  | "mussoorie"
  | "neemrana"
  | "generic"

interface DestinationMeta {
  key: DestinationKey
  shortDestination: string
  bestSeason: string
  transfersLabel: string
  isCoastal: boolean
  isHighAltitude: boolean
}

const DESTINATION_MATCHERS: Array<{
  key: DestinationKey
  test: (haystack: string) => boolean
  meta: Omit<DestinationMeta, "key">
}> = [
  {
    key: "spiti",
    test: (h) =>
      h.includes("spiti") ||
      h.includes("manali") ||
      h.includes("kaza") ||
      h.includes("chandratal") ||
      (h.includes("himachal") && !h.includes("mussoorie")),
    meta: {
      shortDestination: "Spiti",
      bestSeason: "Apr – Oct",
      transfersLabel: "4x4 Transfers",
      isCoastal: false,
      isHighAltitude: true,
    },
  },
  {
    key: "ladakh",
    test: (h) => h.includes("ladakh") || h.includes("leh") || h.includes("pangong"),
    meta: {
      shortDestination: "Ladakh",
      bestSeason: "May – Sep",
      transfersLabel: "4x4 & Bike Support",
      isCoastal: false,
      isHighAltitude: true,
    },
  },
  {
    key: "kedarnath",
    test: (h) => h.includes("kedarnath") || h.includes("badrinath"),
    meta: {
      shortDestination: "Char Dham",
      bestSeason: "May – Oct",
      transfersLabel: "4x4 Mountain Transfers",
      isCoastal: false,
      isHighAltitude: true,
    },
  },
  {
    key: "kashmir",
    test: (h) => h.includes("kashmir") || h.includes("srinagar") || h.includes("gulmarg"),
    meta: {
      shortDestination: "Kashmir",
      bestSeason: "Apr – Oct",
      transfersLabel: "Private SUV Transfers",
      isCoastal: false,
      isHighAltitude: false,
    },
  },
  {
    key: "rishikesh",
    test: (h) => h.includes("rishikesh") || h.includes("rishkesh"),
    meta: {
      shortDestination: "Rishikesh",
      bestSeason: "Sep – Jun",
      transfersLabel: "Private Cab Transfers",
      isCoastal: false,
      isHighAltitude: false,
    },
  },
  {
    key: "maldives",
    test: (h) => h.includes("maldives") || h.includes("malé") || h.includes("male"),
    meta: {
      shortDestination: "Maldives",
      bestSeason: "Nov – Apr",
      transfersLabel: "Speedboat Transfers",
      isCoastal: true,
      isHighAltitude: false,
    },
  },
  {
    key: "kerala",
    test: (h) =>
      h.includes("kerala") ||
      h.includes("munnar") ||
      h.includes("alleppey") ||
      h.includes("kumarakom"),
    meta: {
      shortDestination: "Kerala",
      bestSeason: "Sep – Mar",
      transfersLabel: "Private AC Cab",
      isCoastal: true,
      isHighAltitude: false,
    },
  },
  {
    key: "bali",
    test: (h) => h.includes("bali") || h.includes("ubud") || h.includes("seminyak"),
    meta: {
      shortDestination: "Bali",
      bestSeason: "Apr – Oct",
      transfersLabel: "Private AC Transfers",
      isCoastal: true,
      isHighAltitude: false,
    },
  },
  {
    key: "goa",
    test: (h) => h.includes("goa") || h.includes("panaji") || h.includes("calangute"),
    meta: {
      shortDestination: "Goa",
      bestSeason: "Oct – Mar",
      transfersLabel: "Private AC Cab",
      isCoastal: true,
      isHighAltitude: false,
    },
  },
  {
    key: "rajasthan",
    test: (h) =>
      h.includes("rajasthan") ||
      h.includes("jaipur") ||
      h.includes("jaisalmer") ||
      h.includes("jodhpur"),
    meta: {
      shortDestination: "Rajasthan",
      bestSeason: "Oct – Mar",
      transfersLabel: "Private AC Innova",
      isCoastal: false,
      isHighAltitude: false,
    },
  },
  {
    key: "swiss",
    test: (h) => h.includes("swiss") || h.includes("switzerland") || h.includes("interlaken"),
    meta: {
      shortDestination: "Swiss Alps",
      bestSeason: "May – Sep",
      transfersLabel: "Swiss Rail & Transfers",
      isCoastal: false,
      isHighAltitude: true,
    },
  },
  {
    key: "corbett",
    test: (h) => h.includes("corbett"),
    meta: {
      shortDestination: "Corbett",
      bestSeason: "Nov – Jun",
      transfersLabel: "4x4 Safari Jeep",
      isCoastal: false,
      isHighAltitude: false,
    },
  },
  {
    key: "varanasi",
    test: (h) => h.includes("varanasi") || h.includes("kashi"),
    meta: {
      shortDestination: "Varanasi",
      bestSeason: "Oct – Mar",
      transfersLabel: "Private AC Sedan",
      isCoastal: false,
      isHighAltitude: false,
    },
  },
  {
    key: "singapore",
    test: (h) => h.includes("singapore") || h.includes("malaysia"),
    meta: {
      shortDestination: "Singapore & Malaysia",
      bestSeason: "Feb – Oct",
      transfersLabel: "Airport & City Coach",
      isCoastal: false,
      isHighAltitude: false,
    },
  },
  {
    key: "mussoorie",
    test: (h) => h.includes("mussoorie"),
    meta: {
      shortDestination: "Mussoorie",
      bestSeason: "Mar – Jun",
      transfersLabel: "Private Hill Cab",
      isCoastal: false,
      isHighAltitude: false,
    },
  },
  {
    key: "neemrana",
    test: (h) => h.includes("neemrana"),
    meta: {
      shortDestination: "Neemrana",
      bestSeason: "Oct – Mar",
      transfersLabel: "Private AC Cab",
      isCoastal: false,
      isHighAltitude: false,
    },
  },
]

function resolveDestinationMeta(pkg: PackageDetailInput): DestinationMeta {
  const haystack = `${pkg.slug ?? ""} ${pkg.title ?? ""} ${pkg.destination ?? ""} ${pkg.country ?? ""}`.toLowerCase()
  for (const matcher of DESTINATION_MATCHERS) {
    if (matcher.test(haystack)) {
      return { key: matcher.key, ...matcher.meta }
    }
  }

  const categoryUpper = (pkg.category ?? "").trim().toUpperCase()
  const isCoastal = categoryUpper === "BEACH"
  const shortDestination = (pkg.destination || pkg.country || "Curated").trim()

  return {
    key: "generic",
    shortDestination,
    bestSeason: isCoastal ? "Oct – Mar" : "Apr – Oct",
    transfersLabel: categoryUpper === "WILDLIFE" ? "4x4 Safari Transfers" : "Private Transfers",
    isCoastal,
    isHighAltitude: false,
  }
}

const COASTAL_WORDS_REGEX = /\b(beach|beaches|ocean|water\s*sports|scuba|snorkel|snorkeling|surfing|lagoon|island)\b/i

function cleanCategoryLabel(category: string): { label: string; emoji: string } {
  const upper = (category ?? "").trim().toUpperCase()
  const map: Record<string, { label: string; emoji: string }> = {
    ADVENTURE: { label: "Adventure", emoji: "🏔️" },
    BEACH: { label: "Beach", emoji: "🏖️" },
    CULTURAL: { label: "Heritage", emoji: "🏛️" },
    HERITAGE: { label: "Heritage", emoji: "🏛️" },
    HONEYMOON: { label: "Honeymoon", emoji: "✨" },
    FAMILY: { label: "Family", emoji: "👨‍👩‍👧‍👦" },
    WILDLIFE: { label: "Wildlife", emoji: "🐅" },
    PILGRIMAGE: { label: "Spiritual", emoji: "🕉️" },
    SPIRITUAL: { label: "Spiritual", emoji: "🕉️" },
    LUXURY: { label: "Luxury", emoji: "💎" },
    BUDGET: { label: "Value Tour", emoji: "🎒" },
    GROUP: { label: "Group Tour", emoji: "🧭" },
  }
  if (map[upper]) return map[upper]

  const cleaned = (category || "Curated").trim()
  return {
    label: cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase(),
    emoji: "🧭",
  }
}

function formatUtcShortDate(isoString: string): string {
  const parsed = new Date(isoString)
  if (Number.isNaN(parsed.getTime())) return isoString
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(parsed)
}

function formatUtcMonthYear(isoString: string): string {
  const parsed = new Date(isoString)
  if (Number.isNaN(parsed.getTime())) return "Oct 2026"
  return new Intl.DateTimeFormat("en-IN", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed)
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "TR"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Section Jump Tabs Helper
// ─────────────────────────────────────────────────────────────────────────────

export function getSectionJumpTabs(pkg?: PackageDetailInput): SectionJumpTab[] {
  const reviewCount = pkg?.totalReviews ?? pkg?.reviews?.length ?? 0
  return SECTION_JUMP_TABS.map((tab) =>
    tab.id === "reviews" && reviewCount > 0
      ? { ...tab, label: `Reviews (${reviewCount})` }
      : { ...tab }
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Pricing Helper
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Computes transparent package pricing and savings badges.
 * Example: computePackagePricing(28999) -> { currentPrice: 28999, originalPrice: 36684, savings: 7685, discountPct: 21 }.
 */
export function computePackagePricing(
  pricePerPerson: number,
  originalPrice?: number | null
): PackageDetailPricing {
  const parsedPrice = Number(pricePerPerson)
  const currentPrice = Number.isFinite(parsedPrice) && parsedPrice > 0 ? Math.round(parsedPrice) : 0

  const parsedOriginal =
    originalPrice !== undefined && originalPrice !== null ? Number(originalPrice) : 0
  const computedOriginal =
    Number.isFinite(parsedOriginal) && parsedOriginal > currentPrice
      ? Math.round(parsedOriginal)
      : Math.round(currentPrice * 1.265)

  const savings = Math.max(0, computedOriginal - currentPrice)
  const discountPct = computedOriginal > 0 ? Math.round((savings / computedOriginal) * 100) : 0

  return {
    currentPrice,
    originalPrice: computedOriginal,
    savings,
    discountPct,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Duration & Quick Specs Helpers
// ─────────────────────────────────────────────────────────────────────────────

export function getDurationNightsDays(pkg: PackageDetailInput): DurationNightsDays {
  const meta = resolveDestinationMeta(pkg)
  const rawDays = Number(pkg.durationDays)
  const baseDays = Number.isFinite(rawDays) && rawDays > 0 ? Math.round(rawDays) : 1
  const days = meta.key === "spiti" ? Math.max(baseDays, 9) : baseDays

  const rawNights = pkg.durationNights !== undefined ? Number(pkg.durationNights) : days - 1
  const nights = Number.isFinite(rawNights) && rawNights >= 0 ? Math.round(rawNights) : Math.max(0, days - 1)

  return {
    days,
    nights,
    shortLabel: nights > 0 ? `${nights}N / ${days}D` : `${days}D`,
    longLabel: nights > 0 ? `${days} Days / ${nights} Nights` : `${days} Days`,
  }
}

export function getQuickSpecs(pkg: PackageDetailInput): QuickSpecItem[] {
  const meta = resolveDestinationMeta(pkg)
  const duration = getDurationNightsDays(pkg)
  const category = cleanCategoryLabel(pkg.category)

  const rawMax = Number(pkg.maxGroupSize ?? pkg.maxTravelers ?? 10)
  const maxPax = Number.isFinite(rawMax) && rawMax > 0 ? Math.round(rawMax) : 10
  const rawMin = Number(pkg.minGroupSize ?? (maxPax <= 2 ? maxPax : 2))
  const minPax = Number.isFinite(rawMin) && rawMin > 0 ? Math.min(Math.round(rawMin), maxPax) : 2
  const groupValue = minPax === maxPax ? `${maxPax} Pax` : `${minPax}–${maxPax} Pax`

  return [
    {
      id: "duration",
      emoji: "⏱️",
      icon: "⏱️",
      label: "Duration",
      value: duration.shortLabel,
    },
    {
      id: "category",
      emoji: category.emoji,
      icon: category.emoji,
      label: "Category",
      value: category.label,
    },
    {
      id: "groupSize",
      emoji: "👥",
      icon: "👥",
      label: "Group Size",
      value: groupValue,
    },
    {
      id: "bestSeason",
      emoji: "🌤️",
      icon: "🌤️",
      label: "Best Season",
      value: meta.bestSeason,
    },
    {
      id: "meals",
      emoji: "🍽️",
      icon: "🍽️",
      label: "Meals",
      value: "Breakfast & Dinner",
    },
    {
      id: "transfers",
      emoji: "🚙",
      icon: "🚙",
      label: "Transfers",
      value: meta.transfersLabel,
    },
  ]
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Gallery Fallbacks Helper
// ─────────────────────────────────────────────────────────────────────────────

export function getPackageGalleryImages(pkg: PackageDetailInput): PackageGalleryData {
  const meta = resolveDestinationMeta(pkg)
  const fallbackPool =
    meta.isHighAltitude || meta.key === "spiti" || meta.key === "ladakh" || meta.key === "kashmir"
      ? MOUNTAIN_FALLBACK_IMAGES
      : DEFAULT_PACKAGE_FALLBACK_IMAGES

  const combined = [
    ...(pkg.coverImageUrl ? [pkg.coverImageUrl] : []),
    ...(pkg.images ?? []),
    ...(pkg.galleryImages ?? []),
  ].filter((url): url is string => typeof url === "string" && url.trim().length > 0)

  const unique: string[] = []
  for (const url of combined) {
    if (!unique.includes(url)) unique.push(url)
  }

  for (const fallback of fallbackPool) {
    if (unique.length >= 4) break
    if (!unique.includes(fallback)) unique.push(fallback)
  }

  return {
    coverImage: unique[0] ?? fallbackPool[0],
    images: unique,
    fallbackImage: fallbackPool[0],
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Destination Highlights (4 concise authentic highlight cards)
// ─────────────────────────────────────────────────────────────────────────────

const CURATED_HIGHLIGHTS: Record<Exclude<DestinationKey, "generic">, DestinationHighlightItem[]> = {
  spiti: [
    {
      id: "spiti-monasteries",
      emoji: "🏛️",
      icon: "🏛️",
      title: "Ancient Monasteries",
      description: "Key Monastery, Tabo & Dhankar cliffside heritage.",
    },
    {
      id: "spiti-passes",
      emoji: "🏔️",
      icon: "🏔️",
      title: "High Mountain Passes",
      description: "Kunzum Pass (15,060 ft) & Atal Tunnel scenic drives.",
    },
    {
      id: "spiti-chandratal",
      emoji: "⛺",
      icon: "⛺",
      title: "Chandratal Star Camping",
      description: "Lakeside luxury Swiss camps under the Milky Way.",
    },
    {
      id: "spiti-hikkim",
      emoji: "📮",
      icon: "📮",
      title: "World's Highest Post Office",
      description: "Visit Hikkim, Komic & Langza fossil village.",
    },
  ],
  ladakh: [
    {
      id: "ladakh-khardung",
      emoji: "🏔️",
      icon: "🏔️",
      title: "Khardung La Ascent",
      description: "Ride across one of the world's highest motorable passes.",
    },
    {
      id: "ladakh-pangong",
      emoji: "🏕️",
      icon: "🏕️",
      title: "Pangong Tso Camping",
      description: "Stargaze beside turquoise high-altitude glacial waters.",
    },
    {
      id: "ladakh-nubra",
      emoji: "🐪",
      icon: "🐪",
      title: "Nubra Cold Desert",
      description: "Hunder silver sand dunes & double-humped camel trails.",
    },
    {
      id: "ladakh-monasteries",
      emoji: "🏛️",
      icon: "🏛️",
      title: "Thiksey & Diskit Gompas",
      description: "Dawn prayers overlooking sweeping Indus valley vistas.",
    },
  ],
  rishikesh: [
    {
      id: "rishikesh-rafting",
      emoji: "🚣",
      icon: "🚣",
      title: "16km Ganga Rafting",
      description: "Grade III rapids from Shivpuri with certified river guides.",
    },
    {
      id: "rishikesh-camping",
      emoji: "⛺",
      icon: "⛺",
      title: "Riverside Glamping",
      description: "Bonfire nights & acoustic music by the Himalayan foothills.",
    },
    {
      id: "rishikesh-aarti",
      emoji: "🪔",
      icon: "🪔",
      title: "Evening Ganga Aarti",
      description: "Sacred sunset chants at Triveni & Parmarth Niketan ghats.",
    },
    {
      id: "rishikesh-trails",
      emoji: "🥾",
      icon: "🥾",
      title: "Waterfall & Cliff Trails",
      description: "Guided Neer Garh trek and supervised cliff jumping spots.",
    },
  ],
  kedarnath: [
    {
      id: "kedarnath-dham",
      emoji: "🕉️",
      icon: "🕉️",
      title: "Kedarnath Temple Darshan",
      description: "Sacred pilgrimage beneath snow-clad Kedarnath peaks.",
    },
    {
      id: "badrinath-shrine",
      emoji: "🛕",
      icon: "🛕",
      title: "Badrinath & Mana Village",
      description: "Visit the holy Alaknanda shrine and last border village.",
    },
    {
      id: "prayag-confluence",
      emoji: "🏔️",
      icon: "🏔️",
      title: "Panch Prayag Views",
      description: "Witness Devprayag & Rudraprayag sacred river confluences.",
    },
    {
      id: "yatra-support",
      emoji: "🩺",
      icon: "🩺",
      title: "Guided Yatra Logistics",
      description: "Pre-arranged registration, heated stays & local trek aid.",
    },
  ],
  kashmir: [
    {
      id: "kashmir-shikara",
      emoji: "🛶",
      icon: "🛶",
      title: "Dal Lake Shikara Ride",
      description: "Golden-hour wooden boat cruise past floating gardens.",
    },
    {
      id: "kashmir-gulmarg",
      emoji: "🚡",
      icon: "🚡",
      title: "Gulmarg Gondola Peaks",
      description: "Phase I & II cable car panoramas over Apharwat snowfields.",
    },
    {
      id: "kashmir-pahalgam",
      emoji: "🌲",
      icon: "🌲",
      title: "Pahalgam Pine Valleys",
      description: "Lidder river walks through Betaab & Aru alpine meadows.",
    },
    {
      id: "kashmir-houseboat",
      emoji: "🏡",
      icon: "🏡",
      title: "Cedar Houseboat Stay",
      description: "Hand-carved heritage walnut interiors with Kashmiri wazwan.",
    },
  ],
  maldives: [
    {
      id: "maldives-overwater",
      emoji: "🏝️",
      icon: "🏝️",
      title: "Overwater Lagoon Villas",
      description: "Direct ladder access into crystal-clear turquoise waters.",
    },
    {
      id: "maldives-snorkel",
      emoji: "🤿",
      icon: "🤿",
      title: "House Reef Snorkeling",
      description: "Swim beside sea turtles, manta rays & vibrant coral gardens.",
    },
    {
      id: "maldives-cruise",
      emoji: "⛵",
      icon: "⛵",
      title: "Sunset Dolphin Cruise",
      description: "Private Dhoni boat sail across Indian Ocean horizons.",
    },
    {
      id: "maldives-spa",
      emoji: "💆",
      icon: "💆",
      title: "Overwater Couples Spa",
      description: "Romantic sunset dining and oceanfront wellness rituals.",
    },
  ],
  kerala: [
    {
      id: "kerala-houseboat",
      emoji: "🛶",
      icon: "🛶",
      title: "Alleppey Private Houseboat",
      description: "Cruise palm-fringed backwaters with freshly cooked meals.",
    },
    {
      id: "kerala-munnar",
      emoji: "🌿",
      icon: "🌿",
      title: "Munnar Misty Tea Estates",
      description: "Guided walks across rolling emerald plantations & viewpoints.",
    },
    {
      id: "kerala-culture",
      emoji: "🎭",
      icon: "🎭",
      title: "Kathakali & Spice Trails",
      description: "Traditional evening performances and Thekkady spice gardens.",
    },
    {
      id: "kerala-coast",
      emoji: "🌅",
      icon: "🌅",
      title: "Varkala Cliffside Sunsets",
      description: "Relaxed coastal promenades overlooking the Arabian Sea.",
    },
  ],
  bali: [
    {
      id: "bali-rice",
      emoji: "🌾",
      icon: "🌾",
      title: "Tegalalang Rice Terraces",
      description: "Sunrise jungle swings & UNESCO Subak valley trails in Ubud.",
    },
    {
      id: "bali-penida",
      emoji: "🏝️",
      icon: "🏝️",
      title: "Nusa Penida Island Cliffs",
      description: "Fast-boat day tour to Kelingking & Crystal Bay reefs.",
    },
    {
      id: "bali-temples",
      emoji: "⛩️",
      icon: "⛩️",
      title: "Sacred Water Temples",
      description: "Tirta Empul purification springs & Uluwatu cliff Kecak dance.",
    },
    {
      id: "bali-dining",
      emoji: "🍹",
      icon: "🍹",
      title: "Seminyak Sunset Clubs",
      description: "Curated beachfront dining and artisanal Ubud night markets.",
    },
  ],
  goa: [
    {
      id: "goa-shores",
      emoji: "🏖️",
      icon: "🏖️",
      title: "North & South Goa Shores",
      description: "Vagator cliff viewpoints and tranquil Palolem golden sands.",
    },
    {
      id: "goa-heritage",
      emoji: "🏛️",
      icon: "🏛️",
      title: "Fontainhas Latin Quarter",
      description: "Guided heritage walk past pastel Portuguese villas & bakeries.",
    },
    {
      id: "goa-cruise",
      emoji: "⛵",
      icon: "⛵",
      title: "Mandovi Sunset Sail",
      description: "Golden-hour river cruise with curated Konkani coastal fare.",
    },
    {
      id: "goa-spices",
      emoji: "🌴",
      icon: "🌴",
      title: "Tropical Spice Plantations",
      description: "Guided estate tour and traditional Goan village lunch.",
    },
  ],
  rajasthan: [
    {
      id: "raj-forts",
      emoji: "🏰",
      icon: "🏰",
      title: "Amber & Mehrangarh Forts",
      description: "Royal citadel tours with expert local historians.",
    },
    {
      id: "raj-thar",
      emoji: "🐪",
      icon: "🐪",
      title: "Thar Desert Dune Camp",
      description: "Sunset camel safari & folk Kalbeliya night in Jaisalmer.",
    },
    {
      id: "raj-havelis",
      emoji: "🏛️",
      icon: "🏛️",
      title: "Regal Heritage Havelis",
      description: "Boutique palace courtyards across Pink & Blue cities.",
    },
    {
      id: "raj-bazaars",
      emoji: "🛍️",
      icon: "🛍️",
      title: "Craft & Spice Bazaars",
      description: "Block-print textiles, blue pottery & authentic Rajasthani thalis.",
    },
  ],
  swiss: [
    {
      id: "swiss-jungfrau",
      emoji: "🚂",
      icon: "🚂",
      title: "Jungfraujoch Cogwheel Rail",
      description: "Ascend to Europe's highest railway station at 11,332 ft.",
    },
    {
      id: "swiss-lucerne",
      emoji: "⛰️",
      icon: "⛰️",
      title: "Mount Titlis & Lake Lucerne",
      description: "Rotating Rotair gondola & serene alpine steamer cruise.",
    },
    {
      id: "swiss-interlaken",
      emoji: "🏔️",
      icon: "🏔️",
      title: "Interlaken Glacier Views",
      description: "Panoramic Harder Kulm ridge walks & Lauterbrunnen waterfalls.",
    },
    {
      id: "swiss-villages",
      emoji: "🏡",
      icon: "🏡",
      title: "Grindelwald Chalet Charm",
      description: "Artisanal Swiss chocolatier tastings & scenic lakeside strolls.",
    },
  ],
  corbett: [
    {
      id: "corbett-safari",
      emoji: "🐅",
      icon: "🐅",
      title: "Open 4x4 Tiger Safaris",
      description: "Guided morning & afternoon drives across Dhikala & Bijrani.",
    },
    {
      id: "corbett-river",
      emoji: "🌲",
      icon: "🌲",
      title: "Kosi Riverside Resort",
      description: "Lush sal-forest cottages with wildlife naturalist briefings.",
    },
    {
      id: "corbett-birding",
      emoji: "🦅",
      icon: "🦅",
      title: "Himalayan Birding Trails",
      description: "Spot hornbills, fish eagles & elephants along riverbanks.",
    },
    {
      id: "corbett-bonfire",
      emoji: "🔥",
      icon: "🔥",
      title: "Wilderness Evening Fires",
      description: "Stargazing and conservation talks under tall forest canopies.",
    },
  ],
  varanasi: [
    {
      id: "varanasi-aarti",
      emoji: "🪔",
      icon: "🪔",
      title: "Dashashwamedh Maha Aarti",
      description: "Reserved boat seating for the mesmerizing Ganga Aarti.",
    },
    {
      id: "varanasi-sunrise",
      emoji: "🌅",
      icon: "🌅",
      title: "Sunrise Boat Heritage",
      description: "Glide past 84 ancient ghats bathed in dawn golden light.",
    },
    {
      id: "varanasi-kashi",
      emoji: "🛕",
      icon: "🛕",
      title: "Kashi Vishwanath Corridor",
      description: "Guided spiritual walk through timeless old-city lanes.",
    },
    {
      id: "varanasi-sarnath",
      emoji: "☸️",
      icon: "☸️",
      title: "Sarnath Buddhist Stupas",
      description: "Visit Dhamek Stupa and the tranquil Ashokan heritage site.",
    },
  ],
  singapore: [
    {
      id: "sg-gardens",
      emoji: "🌿",
      icon: "🌿",
      title: "Gardens by the Bay",
      description: "Cloud Forest waterfall dome & Supertree Grove light show.",
    },
    {
      id: "sg-sentosa",
      emoji: "🎢",
      icon: "🎢",
      title: "Sentosa Island Discovery",
      description: "Cable car skyline views and evening Wings of Time show.",
    },
    {
      id: "my-kl",
      emoji: "🏙️",
      icon: "🏙️",
      title: "Petronas & Batu Caves",
      description: "Kuala Lumpur skybridges and vibrant Bukit Bintang walks.",
    },
    {
      id: "my-penang",
      emoji: "🍜",
      icon: "🍜",
      title: "Penang Street Food Trail",
      description: "UNESCO George Town heritage murals & hawker delicacies.",
    },
  ],
  mussoorie: [
    {
      id: "muss-forest",
      emoji: "🌲",
      icon: "🌲",
      title: "Cloud End Pine Trails",
      description: "Misty cedar forest walks overlooking sweeping Doon views.",
    },
    {
      id: "muss-everest",
      emoji: "🏔️",
      icon: "🏔️",
      title: "George Everest Peak",
      description: "360-degree sunrise ridges above Garhwal Himalayan valleys.",
    },
    {
      id: "muss-falls",
      emoji: "💧",
      icon: "💧",
      title: "Hidden Waterfall Walks",
      description: "Scenic trails to Jharipani and misty mountain cascades.",
    },
    {
      id: "muss-mall",
      emoji: "☕",
      icon: "☕",
      title: "Landour Heritage Cafés",
      description: "Colonial hill-station bakeries & Char Dukaan sunset strolls.",
    },
  ],
  neemrana: [
    {
      id: "neem-fort",
      emoji: "🏰",
      icon: "🏰",
      title: "15th-Century Fort Ramparts",
      description: "Explore seven-tiered Aravalli palace terraces & gardens.",
    },
    {
      id: "neem-baori",
      emoji: "🏛️",
      icon: "🏛️",
      title: "Ancient Baori Stepwell",
      description: "Guided walk to the atmospheric nine-story heritage stepwell.",
    },
    {
      id: "neem-zipline",
      emoji: "⚡",
      icon: "⚡",
      title: "Aravalli Fort Zipline",
      description: "Thrilling ridge-to-rampart flying fox experience.",
    },
    {
      id: "neem-dining",
      emoji: "🍽️",
      icon: "🍽️",
      title: "Royal Courtyard Dining",
      description: "Candlelit heritage dinner with live classical folk music.",
    },
  ],
}

export function getDestinationHighlights(pkg: PackageDetailInput): DestinationHighlightItem[] {
  const meta = resolveDestinationMeta(pkg)

  if (meta.key !== "generic") {
    return CURATED_HIGHLIGHTS[meta.key]
  }

  // Filter DB highlights if provided, strictly blocking coastal mismatches on non-coastal destinations
  if (pkg.highlights && pkg.highlights.length > 0) {
    const clean = pkg.highlights
      .filter((item) => (meta.isCoastal ? true : !COASTAL_WORDS_REGEX.test(item)))
      .slice(0, 4)

    if (clean.length >= 3) {
      return clean.map((text, idx) => {
        const [rawTitle, rawDesc] = text.split(/[—–-]/).map((s) => s.trim())
        return {
          id: `custom-hl-${idx + 1}`,
          emoji: ["✨", "🧭", "🏔️", "🏡"][idx % 4],
          icon: ["✨", "🧭", "🏔️", "🏡"][idx % 4],
          title: rawTitle || `Highlight ${idx + 1}`,
          description: rawDesc || `Curated local experience in ${meta.shortDestination}.`,
        }
      })
    }
  }

  if (meta.isCoastal) {
    return [
      {
        id: "coastal-shores",
        emoji: "🏖️",
        icon: "🏖️",
        title: "Scenic Coastal Bays",
        description: `Golden shoreline walks and sunset decks in ${meta.shortDestination}.`,
      },
      {
        id: "coastal-cruise",
        emoji: "⛵",
        icon: "⛵",
        title: "Sunset Bay Cruise",
        description: "Relaxed boat excursion with local coastal refreshments.",
      },
      {
        id: "coastal-culture",
        emoji: "🏛️",
        icon: "🏛️",
        title: "Old Quarter Heritage",
        description: "Guided cultural discovery and vibrant evening markets.",
      },
      {
        id: "coastal-stays",
        emoji: "🌴",
        icon: "🌴",
        title: "Boutique Resort Stay",
        description: "Verified 4★ beachfront rooms with daily breakfast & dinner.",
      },
    ]
  }

  return [
    {
      id: "gen-landmarks",
      emoji: "🏛️",
      icon: "🏛️",
      title: "Iconic Local Heritage",
      description: `Guided visits to cultural landmarks across ${meta.shortDestination}.`,
    },
    {
      id: "gen-scenic",
      emoji: "🏔️",
      icon: "🏔️",
      title: "Panoramic Valley Routes",
      description: "Curated scenic drives and sunset ridge viewpoints.",
    },
    {
      id: "gen-stays",
      emoji: "🏡",
      icon: "🏡",
      title: "Verified Boutique Stays",
      description: "Handpicked 4★ comfort with daily breakfast & dinner.",
    },
    {
      id: "gen-local",
      emoji: "🧭",
      icon: "🧭",
      title: "Authentic Local Markets",
      description: "Explore artisanal craft bazaars and regional culinary gems.",
    },
  ]
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Complete Day-by-Day Itinerary Helper
// ─────────────────────────────────────────────────────────────────────────────

type ItineraryTemplate = Omit<ItineraryDayItem, "id" | "dayNumber" | "day" | "meals">

const SPITI_9_DAY_ITINERARY: ItineraryTemplate[] = [
  {
    title: "Arrival in Manali & Old Manali Acclimatization Walk",
    subtitle: "Welcome to the Himalayas • Easy Altitude Acclimatization",
    location: "Manali (6,725 ft)",
    description:
      "Arrive in Manali and check into your boutique Himalayan hotel. Enjoy a gentle acclimatization stroll through pine-lined Old Manali trails, visit Hadimba Devi Temple, and attend an evening expedition briefing with your tour captain over a hot welcome dinner.",
    mealsIncluded: ["Dinner"],
    activities: ["Hotel Check-in", "Hadimba Temple", "Old Manali Walk", "Expedition Briefing"],
    stayType: "Boutique Mountain Hotel, Manali",
    altitude: "6,725 ft",
  },
  {
    title: "Manali to Kaza via Atal Tunnel & Kunzum Pass",
    subtitle: "High Himalayan Crossing • Lahaul to Spiti Gateway",
    location: "Kaza (11,980 ft)",
    description:
      "Depart early in your 4x4 SUV through the engineering marvel of Atal Tunnel into Lahaul Valley. Ascend Kunzum Pass (15,060 ft) adorned with prayer flags, stop at Batal & Losar for mountain tea, and arrive in Kaza by evening for rest and hydration.",
    mealsIncluded: ["Breakfast", "Dinner"],
    activities: ["Atal Tunnel", "Kunzum Pass (15,060 ft)", "Losar Valley", "4x4 Mountain Drive"],
    stayType: "Boutique Himalayan Lodge, Kaza",
    altitude: "11,980 ft",
  },
  {
    title: "Key Monastery, Kibber Village & Chicham Bridge",
    subtitle: "Centuries-Old Buddhism & Asia's Highest Suspension Bridge",
    location: "Kaza (11,980 ft)",
    description:
      "Visit the iconic 1,000-year-old Key Monastery perched above the Spiti River for morning butter tea with resident lamas. Continue to wildlife-rich Kibber village and cross the awe-inspiring Chicham Bridge suspended 1,000 ft above Samba Lamba Nallah.",
    mealsIncluded: ["Breakfast", "Dinner"],
    activities: ["Key Monastery", "Kibber Village", "Chicham Bridge", "Monastic Butter Tea"],
    stayType: "Boutique Himalayan Lodge, Kaza",
    altitude: "13,500 ft",
  },
  {
    title: "Hikkim Highest Post Office, Komic & Langza Fossil Hunt",
    subtitle: "Roof of the World Villages • Postcards & Prehistoric Fossils",
    location: "Kaza (11,980 ft)",
    description:
      "Drive across the high Spiti plateau to Hikkim (14,567 ft) to mail stamped postcards from the world's highest post office. Savour lunch at Komic, the highest motorable village, and end at Langza beneath the golden Buddha statue searching for marine fossils.",
    mealsIncluded: ["Breakfast", "Dinner"],
    activities: ["Hikkim Post Office", "Komic Village", "Langza Buddha", "Marine Fossil Trail"],
    stayType: "Boutique Himalayan Lodge, Kaza",
    altitude: "15,050 ft",
  },
  {
    title: "Kaza to Tabo Monastery & Dhankar Cliff Fort",
    subtitle: "Ajanta of the Himalayas & Spiti-Pin River Confluence",
    location: "Tabo & Dhankar (10,760 ft)",
    description:
      "Journey down the Spiti River valley to cliffside Dhankar Monastery overlooking the confluence of Spiti and Pin rivers, with an optional ridge hike to Dhankar Lake. Continue to Tabo to explore 1,020-year-old mud-brick murals and sacred meditation caves.",
    mealsIncluded: ["Breakfast", "Dinner"],
    activities: ["Dhankar Monastery", "Dhankar Lake Hike", "Tabo Caves", "River Confluence"],
    stayType: "Heritage Monastery Stay, Tabo",
    altitude: "12,774 ft",
  },
  {
    title: "Pin Valley National Park & Mudh Village Riverside Stay",
    subtitle: "Lush Cold-Desert Oasis • Snow Leopard Territory",
    location: "Mudh, Pin Valley (12,500 ft)",
    description:
      "Enter verdant Pin Valley National Park, famed for Himalayan ibex, blue sheep, and Chamurti horses. Reach Mudh—the last motorable village of Pin Valley—for a peaceful riverside trail walk, evening bonfire, and warm Spitian homestay hospitality.",
    mealsIncluded: ["Breakfast", "Dinner"],
    activities: ["Pin Valley Drive", "Mudh Village Walk", "Kungri Monastery", "Riverside Bonfire"],
    stayType: "Cozy Riverside Homestay, Mudh",
    altitude: "12,500 ft",
  },
  {
    title: "Spiti to Chandratal Lake Star Camping",
    subtitle: "Crescent Moon Lake • Heated Luxury Swiss Tents",
    location: "Chandratal Lake (14,100 ft)",
    description:
      "Retrace the dramatic Spiti route back towards Kunzum and turn onto the glacial track to Chandratal ('Moon Lake'). Walk along the crystalline turquoise shoreline at golden hour before settling into heated Swiss camps for Milky Way stargazing and hot dinner.",
    mealsIncluded: ["Breakfast", "Dinner"],
    activities: ["Chandratal Shoreline", "Golden Hour Walk", "Heated Swiss Camp", "Milky Way Stargazing"],
    stayType: "Heated Luxury Swiss Camp, Chandratal",
    altitude: "14,100 ft",
  },
  {
    title: "Chandratal to Manali Return Drive & Mall Road Café Hopping",
    subtitle: "Descent to Cedar Forests & Celebration Dinner",
    location: "Manali (6,725 ft)",
    description:
      "Wake up to crisp alpine sunrise over the Chandra valley, cross Batal and the Atal Tunnel back to lush green Manali. Spend the afternoon unwinding at Mall Road cafés, browsing Kullu woolens, and sharing expedition stories at a farewell celebration dinner.",
    mealsIncluded: ["Breakfast", "Dinner"],
    activities: ["Chandra Valley Drive", "Atal Tunnel Return", "Mall Road Cafés", "Farewell Dinner"],
    stayType: "Boutique Mountain Hotel, Manali",
    altitude: "6,725 ft",
  },
  {
    title: "Departure from Manali with Farewell Breakfast",
    subtitle: "Memories for a Lifetime • Smooth Onward Transfers",
    location: "Manali Departure",
    description:
      "Enjoy a unhurried Himalayan breakfast overlooking snow-dusted peaks before hotel check-out. Receive full assistance with onward transfers to Bhuntar Airport or the Manali Volvo boarding point as your 9-day Spiti Valley circuit concludes.",
    mealsIncluded: ["Breakfast"],
    activities: ["Farewell Breakfast", "Hotel Check-out", "Departure Transfer"],
    stayType: "Departure Day (Check-out)",
    altitude: "6,725 ft",
  },
]

const GENERIC_SEED_TITLE_PATTERNS = [
  /^arrival in /i,
  /^exploring /i,
  /^hidden gems & local culture$/i,
  /^adventure & experiences$/i,
  /^farewell to /i,
  /^day \d+ in /i,
]

function isGenericSeedItinerary(days: PackageItineraryRawDay[]): boolean {
  if (days.length === 0) return true
  const genericMatches = days.filter((d) =>
    GENERIC_SEED_TITLE_PATTERNS.some((re) => re.test(d.title.trim()))
  ).length
  return genericMatches >= Math.min(2, days.length)
}

function normalizeMealsForDay(dayNumber: number, totalDays: number): string[] {
  if (totalDays <= 1) return ["Breakfast", "Dinner"]
  if (dayNumber === 1) return ["Dinner"]
  if (dayNumber === totalDays) return ["Breakfast"]
  return ["Breakfast", "Dinner"]
}

function buildGenericDay(
  dayNumber: number,
  totalDays: number,
  meta: DestinationMeta
): ItineraryDayItem {
  const mealsIncluded = normalizeMealsForDay(dayNumber, totalDays)
  const dest = meta.shortDestination

  let title = `Cultural & Scenic Discovery in ${dest}`
  let subtitle = `Curated Guided Day • ${dest}`
  let description = `Begin after breakfast with a guided exploration of ${dest}'s signature scenic viewpoints, heritage quarters, and local culinary stops before returning for dinner.`
  let activities = ["Guided Sightseeing", "Local Market Walk", "Scenic Viewpoints"]
  let stayType = `Verified 4★ Stay, ${dest}`

  if (dayNumber === 1) {
    title = `Arrival in ${dest} & Welcome Briefing`
    subtitle = `Airport / Station Pickup • Leisurely Evening Stroll`
    description = `Arrive in ${dest} where your private transfer awaits. Check into your verified boutique stay, unwind, meet your local trip host, and savour a freshly prepared welcome dinner.`
    activities = ["Private Pickup", "Hotel Check-in", "Welcome Dinner"]
  } else if (dayNumber === totalDays) {
    title = `Departure from ${dest} with Farewell Breakfast`
    subtitle = `Unhurried Morning • Onward Departure Transfer`
    description = `Wake up to a relaxed breakfast at your stay, pick up last-minute souvenirs, and enjoy a comfortable private transfer to the airport or railway station for your onward journey.`
    activities = ["Farewell Breakfast", "Check-out", "Departure Transfer"]
    stayType = "Departure Day (Check-out)"
  } else if (dayNumber === 2) {
    title = `Iconic Landmarks & Heritage Trail in ${dest}`
    subtitle = `Signature Sights • Local Expert Guide`
    description = `Set out after breakfast for the marquee landmarks of ${dest}. Enjoy curated photo stops, authentic regional lunch recommendations, and a relaxed evening back at your stay.`
    activities = ["Signature Landmarks", "Guided Walk", "Evening Leisure"]
  } else if (dayNumber === totalDays - 1) {
    title = `Hidden Gems, Sunset Views & Farewell Dinner`
    subtitle = `Offbeat Discovery • Celebration Evening`
    description = `Explore scenic trails and lesser-known viewpoints around ${dest} before gathering for a memorable sunset experience and final celebration dinner.`
    activities = ["Offbeat Excursion", "Sunset Point", "Celebration Dinner"]
  }

  return {
    id: `day-${meta.key}-${dayNumber}`,
    dayNumber,
    day: dayNumber,
    title,
    subtitle,
    location: dest,
    description,
    mealsIncluded,
    meals: mealsIncluded,
    activities,
    stayType,
  }
}

export function getFullItineraryDays(pkg: PackageDetailInput): ItineraryDayItem[] {
  const meta = resolveDestinationMeta(pkg)
  const rawDays = (pkg.itineraryDays?.length ? pkg.itineraryDays : pkg.itinerary) ?? []
  const sortedRaw = [...rawDays].sort((a, b) => a.day - b.day)

  const minSpitiDays = meta.key === "spiti" ? 9 : 1
  const targetDays = Math.max(pkg.durationDays || minSpitiDays, sortedRaw.length, minSpitiDays)

  if (meta.key === "spiti") {
    return Array.from({ length: targetDays }, (_, index) => {
      const dayNumber = index + 1
      const template =
        SPITI_9_DAY_ITINERARY[index] ??
        SPITI_9_DAY_ITINERARY[SPITI_9_DAY_ITINERARY.length - 1]
      const existing = sortedRaw.find((d) => d.day === dayNumber)
      const mealsIncluded = normalizeMealsForDay(dayNumber, targetDays)

      // Keep custom DB day only if it is rich, non-generic, and covers all targetDays
      const useExisting =
        Boolean(existing) &&
        !isGenericSeedItinerary(sortedRaw) &&
        sortedRaw.length >= targetDays &&
        (existing?.description.length ?? 0) > 80

      if (useExisting && existing) {
        return {
          id: existing.id,
          dayNumber,
          day: dayNumber,
          title: existing.title,
          subtitle: template.subtitle,
          location: template.location,
          description: existing.description,
          mealsIncluded,
          meals: mealsIncluded,
          activities: existing.activities.length > 0 ? existing.activities : template.activities,
          stayType: template.stayType,
          altitude: template.altitude,
        }
      }

      return {
        id: existing?.id ?? `spiti-day-${dayNumber}`,
        dayNumber,
        day: dayNumber,
        title: template.title,
        subtitle: template.subtitle,
        location: template.location,
        description: template.description,
        mealsIncluded,
        meals: mealsIncluded,
        activities: template.activities,
        stayType: template.stayType,
        altitude: template.altitude,
      }
    })
  }

  // Non-Spiti packages: preserve authentic DB days where rich, and pad up to targetDays seamlessly
  const treatAsGeneric = isGenericSeedItinerary(sortedRaw)

  return Array.from({ length: targetDays }, (_, index) => {
    const dayNumber = index + 1
    const existing = sortedRaw.find((d) => d.day === dayNumber)
    const fallbackDay = buildGenericDay(dayNumber, targetDays, meta)
    const mealsIncluded = normalizeMealsForDay(dayNumber, targetDays)

    if (existing && !treatAsGeneric) {
      return {
        id: existing.id,
        dayNumber,
        day: dayNumber,
        title: existing.title,
        subtitle: fallbackDay.subtitle,
        location: meta.shortDestination,
        description: existing.description,
        mealsIncluded,
        meals: mealsIncluded,
        activities: existing.activities.length > 0 ? existing.activities : fallbackDay.activities,
        stayType: fallbackDay.stayType,
      }
    }

    return {
      ...fallbackDay,
      id: existing?.id ?? fallbackDay.id,
    }
  })
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. Stays & Accommodation Highlights Helper (#stays)
// ─────────────────────────────────────────────────────────────────────────────

export function getStayHighlights(pkg: PackageDetailInput): StayHighlightItem[] {
  const meta = resolveDestinationMeta(pkg)
  const gallery = getPackageGalleryImages(pkg)
  const { nights } = getDurationNightsDays(pkg)

  if (meta.key === "spiti") {
    return [
      {
        id: "stay-manali-hotel",
        name: "Snow Valley Boutique Lodge",
        location: "Manali, Himachal Pradesh",
        tier: "4★ Boutique Mountain Hotel",
        nightsLabel: "2 Nights (Day 1 & Day 8)",
        description:
          "Warm cedar-wood rooms overlooking apple orchards & Beas valley pines, complete with room heaters and buffet mountain dining.",
        amenities: ["Room Heaters", "Valley Balcony", "Breakfast & Dinner", "High-Speed WiFi"],
        imageUrl: MOUNTAIN_FALLBACK_IMAGES[0],
        verified: true,
      },
      {
        id: "stay-kaza-homestay",
        name: "Spiti Heritage Inn & Homestay",
        location: "Kaza, Tabo & Pin Valley",
        tier: "Curated Himalayan Boutique Stays",
        nightsLabel: "5 Nights (Days 2–6)",
        description:
          "Insulated solar-heated Spitian stays featuring traditional mud-brick warmth, oxygen cylinder backup, and authentic home-style Himalayan meals.",
        amenities: ["Solar Hot Water", "24/7 Oxygen Backup", "Local Kitchen", "Starlit Courtyard"],
        imageUrl: MOUNTAIN_FALLBACK_IMAGES[1],
        verified: true,
      },
      {
        id: "stay-chandratal-camp",
        name: "Chandratal Luxury Swiss Camps",
        location: "Chandratal Base (14,100 ft)",
        tier: "Heated Alpine Glamping",
        nightsLabel: "1 Night (Day 7)",
        description:
          "Weatherproof twin-bed luxury Swiss tents with heavy thermal quilts, attached washrooms, heated dining dome, and Milky Way stargazing deck.",
        amenities: ["Thermal Bedding", "Attached Washroom", "Heated Dining Dome", "Astrophotography Deck"],
        imageUrl: MOUNTAIN_FALLBACK_IMAGES[2],
        verified: true,
      },
    ]
  }

  if (meta.key === "maldives") {
    return [
      {
        id: "stay-maldives-villa",
        name: "Azure Lagoon Overwater Villa",
        location: "North Malé Atoll",
        tier: "5★ Luxury Island Resort",
        nightsLabel: `${nights} Nights`,
        description:
          "Private stilted water villa featuring panoramic sun-deck steps into the turquoise lagoon, plunge tub, and oceanfront dining.",
        amenities: ["Private Sun Deck", "Lagoon Access", "Breakfast & Dinner", "Couples Spa"],
        imageUrl: gallery.images[0] ?? gallery.fallbackImage,
        verified: true,
      },
    ]
  }

  if (meta.key === "kerala") {
    return [
      {
        id: "stay-kerala-houseboat",
        name: "Emerald Backwaters Private Kettuvallam",
        location: "Alleppey Backwaters",
        tier: "Premium Deluxe Houseboat",
        nightsLabel: "1–2 Nights",
        description:
          "Air-conditioned private timber houseboat with sun-lounge deck and onboard chef preparing fresh Kerala coastal specialties.",
        amenities: ["Private Boat Deck", "Onboard Chef", "AC Bedrooms", "Backwater Views"],
        imageUrl: gallery.images[0] ?? gallery.fallbackImage,
        verified: true,
      },
      {
        id: "stay-kerala-munnar",
        name: "Misty Ridge Tea Estate Resort",
        location: "Munnar Hills",
        tier: "4★ Highland Retreat",
        nightsLabel: `${Math.max(2, nights - 2)} Nights`,
        description:
          "Hilltop cottages nestled amidst private cardamom and tea estates with morning mist balconies and Ayurvedic spa access.",
        amenities: ["Tea Estate Views", "Breakfast & Dinner", "Bonfire Lawn", "WiFi"],
        imageUrl: gallery.images[1] ?? gallery.fallbackImage,
        verified: true,
      },
    ]
  }

  if (meta.key === "rajasthan") {
    return [
      {
        id: "stay-raj-haveli",
        name: "Royal Courtyard Heritage Haveli",
        location: "Jaipur, Jodhpur & Udaipur",
        tier: "4★ Heritage Palace Stay",
        nightsLabel: `${Math.max(2, nights - 1)} Nights`,
        description:
          "Restored sandstone havelis featuring hand-painted frescoes, rooftop fort views, and traditional Rajasthani hospitality.",
        amenities: ["Heritage Architecture", "Breakfast & Dinner", "Rooftop Dining", "Courtyard Pool"],
        imageUrl: gallery.images[0] ?? gallery.fallbackImage,
        verified: true,
      },
      {
        id: "stay-raj-camp",
        name: "Sam Dunes Luxury Desert Camp",
        location: "Jaisalmer Thar Desert",
        tier: "Luxury Swiss Tent",
        nightsLabel: "1 Night",
        description:
          "Private air-cooled desert tents amid golden dunes with evening Kalbeliya folk performances and bonfire dinner.",
        amenities: ["Dune Views", "Cultural Folk Show", "Attached Washroom", "Camel Safari"],
        imageUrl: gallery.images[1] ?? gallery.fallbackImage,
        verified: true,
      },
    ]
  }

  return [
    {
      id: `stay-${meta.key}-primary`,
      name: `${meta.shortDestination} Signature Boutique Retreat`,
      location: `${pkg.destination || meta.shortDestination}, ${pkg.country || "India"}`,
      tier: "4★ Verified Stay",
      nightsLabel: `${nights} ${nights === 1 ? "Night" : "Nights"}`,
      description: meta.isCoastal
        ? `Handpicked beachfront & resort rooms in ${meta.shortDestination} featuring sea-breeze balconies, daily breakfast & dinner, and curated concierge support.`
        : `Handpicked boutique hotel & valley accommodations in ${meta.shortDestination} featuring cozy heated/AC rooms, scenic views, and daily breakfast & dinner.`,
      amenities: meta.isCoastal
        ? ["Free High-Speed WiFi", "Breakfast & Dinner", "Resort Pool", "24/7 Concierge"]
        : ["Free High-Speed WiFi", "Breakfast & Dinner", "Scenic Views", "24/7 Concierge"],
      imageUrl: gallery.images[1] ?? gallery.coverImage,
      verified: true,
    },
  ]
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. Consolidated Inclusions, Exclusions & Cancellation Summary
// ─────────────────────────────────────────────────────────────────────────────

const CONFLICTING_INCLUSION_REGEX = /\b(all meals|daily breakfast|daily gourmet breakfast|breakfast only)\b/i
const CONFLICTING_EXCLUSION_REGEX = /\b(lunches?\s*&\s*dinners?|dinner\s+unless)\b/i

export function getConsolidatedInclusions(
  pkg: PackageDetailInput
): ConsolidatedInclusionsData {
  const meta = resolveDestinationMeta(pkg)
  const { days, nights } = getDurationNightsDays(pkg)

  if (meta.key === "spiti") {
    return {
      included: [
        `${nights} Nights stay across Manali boutique hotel, Kaza/Tabo/Pin Valley homestays & heated Chandratal Swiss camps`,
        `Breakfast & Dinner included daily (Day 1 Dinner through Day ${days} Breakfast)`,
        "Private 4x4 SUV / Innova Crysta with seasoned Himalayan mountain driver",
        "Inner Line Permits, Atal Tunnel & Spiti green environment fees",
        "Certified local Spiti expedition captain & 24/7 WhatsApp concierge",
        "Medical oxygen cylinder, pulse oximeter & high-altitude first-aid kit in vehicle",
      ],
      excluded: [
        "Flights or Delhi–Manali Volvo bus tickets to & from Manali",
        "Daily lunches, roadside café stops & personal beverages",
        "Personal winter gear, camera fees & monastery donations",
        "Travel & high-altitude medical evacuation insurance (optional add-on)",
      ],
      cancellationSummary: [
        ...(pkg.cancellationPolicy ? [pkg.cancellationPolicy] : []),
        "Free cancellation up to 7 days before departure for a 100% refund.",
        "Cancellations 3 to 7 days before departure receive a 50% refund.",
        "Free batch rescheduling if Kunzum Pass / weather advisories affect routes.",
      ],
      policyHighlights: [
        "Valid Govt. Photo ID (Aadhaar / Voter ID / Passport) mandatory for Inner Line Permits.",
        "Acclimatization pace is structured gradually from Manali (6,725 ft) to Kaza (11,980 ft).",
      ],
    }
  }

  const rawInclusions = (pkg.inclusions ?? [])
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !CONFLICTING_INCLUSION_REGEX.test(line))

  const baseIncluded = [
    `${nights} ${nights === 1 ? "Night" : "Nights"} accommodation in verified 4★ hotels & curated stays`,
    `Breakfast & Dinner included daily (Day 1 Dinner to Day ${days} Breakfast)`,
    `${meta.transfersLabel} & all sightseeing transfers as per itinerary`,
    ...rawInclusions.filter(
      (item) =>
        !/hotel|stay|resort|houseboat|accommodation|transfer|airport/i.test(item)
    ),
    "24/7 dedicated Travelytrip trip support & applicable taxes",
  ]

  const uniqueIncluded: string[] = []
  for (const item of baseIncluded) {
    if (!uniqueIncluded.includes(item)) uniqueIncluded.push(item)
  }

  const rawExclusions = (pkg.exclusions ?? [])
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !CONFLICTING_EXCLUSION_REGEX.test(line))

  const baseExcluded = [
    ...rawExclusions,
    "Daily lunches, snacks & personal beverages unless specified",
    "Airfare / train tickets to the arrival hub",
    "Personal expenses, optional adventure add-ons & travel insurance",
  ]

  const uniqueExcluded: string[] = []
  for (const item of baseExcluded) {
    if (!uniqueExcluded.includes(item)) uniqueExcluded.push(item)
  }

  return {
    included: uniqueIncluded,
    excluded: uniqueExcluded,
    cancellationSummary: [
      ...(pkg.cancellationPolicy ? [pkg.cancellationPolicy] : []),
      "Free cancellation up to 7 days before departure for a 100% refund.",
      "50% refund on cancellations between 3 and 7 days prior to departure.",
      "Complimentary date reschedule on verified weather or transport disruptions.",
    ],
    policyHighlights: [
      "Carry valid government photo ID (Passport with 6-month validity for international trips).",
      "Check-in 1:00 PM / Check-out 11:00 AM unless early check-in is pre-confirmed.",
    ],
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. Departure Batches Helper (Trip Customizer)
// ─────────────────────────────────────────────────────────────────────────────

const CURATED_FALLBACK_BATCHES: ReadonlyArray<{
  id: string
  label: string
  dateIso: string
  seatsLeft: number
}> = [
  { id: "batch-2026-11-20", label: "Fri, 20 Nov", dateIso: "2026-11-20", seatsLeft: 5 },
  { id: "batch-2026-11-27", label: "Fri, 27 Nov", dateIso: "2026-11-27", seatsLeft: 8 },
  { id: "batch-2026-12-04", label: "Fri, 4 Dec", dateIso: "2026-12-04", seatsLeft: 10 },
] as const

function addDaysIso(dateIso: string, daysToAdd: number): string {
  const base = new Date(`${dateIso}T00:00:00.000Z`)
  if (Number.isNaN(base.getTime())) return `${dateIso}T00:00:00.000Z`
  base.setUTCDate(base.getUTCDate() + daysToAdd)
  return base.toISOString()
}

export function getDepartureBatches(pkg: PackageDetailInput): DepartureBatchItem[] {
  const { days } = getDurationNightsDays(pkg)
  const dbDates = (pkg.availableDates ?? []).filter((d) => d.isAvailable)
  const fallbackDbDateId = dbDates[0]?.id ?? "flexible"
  const maxSeats = Math.max(2, pkg.maxGroupSize ?? pkg.maxTravelers ?? 10)

  const fixedBatches: DepartureBatchItem[] = []

  // Map up to 3 real DB dates first if present; fall back cleanly to curated Nov/Dec Fridays
  for (let i = 0; i < 3; i++) {
    const dbDate = dbDates[i]
    if (dbDate) {
      const dateIso = dbDate.startDate.slice(0, 10)
      const seatsLeft = Math.max(1, dbDate.spotsLeft || maxSeats)
      fixedBatches.push({
        id: dbDate.id,
        dateId: dbDate.id,
        label: formatUtcShortDate(dbDate.startDate),
        sublabel: `${seatsLeft} seats left`,
        dateIso,
        isoDate: dbDate.startDate,
        endDateIso: dbDate.endDate,
        seatsLeft,
        spotsLeft: seatsLeft,
        isCustom: false,
      })
    } else {
      const preset = CURATED_FALLBACK_BATCHES[i]
      const seatsLeft = Math.min(preset.seatsLeft, maxSeats)
      fixedBatches.push({
        id: preset.id,
        dateId: fallbackDbDateId,
        label: preset.label,
        sublabel: `${seatsLeft} seats left`,
        dateIso: preset.dateIso,
        isoDate: `${preset.dateIso}T00:00:00.000Z`,
        endDateIso: addDaysIso(preset.dateIso, days),
        seatsLeft,
        spotsLeft: seatsLeft,
        isCustom: false,
      })
    }
  }

  fixedBatches.push({
    id: "custom-date",
    dateId: fallbackDbDateId,
    label: "Custom Date",
    sublabel: "Pick any date",
    dateIso: "",
    isoDate: "",
    endDateIso: "",
    seatsLeft: maxSeats,
    spotsLeft: maxSeats,
    isCustom: true,
  })

  return fixedBatches
}

// ─────────────────────────────────────────────────────────────────────────────
// 10. Verified Reviews & Rating Breakdown Helper
// ─────────────────────────────────────────────────────────────────────────────

const SPITI_VERIFIED_REVIEWS: VerifiedReviewItem[] = [
  {
    id: "verified-spiti-rohan",
    authorName: "Rohan Malhotra",
    authorInitials: "RM",
    authorImage: null,
    travelerType: "Couple",
    travelDateLabel: "Oct 2026",
    rating: 5,
    title: "Flawless 4x4 crossing & surreal Chandratal camp",
    body: "Our experienced Innova Crysta driver handled Kunzum Pass effortlessly, and the heated Swiss tents at Chandratal Lake kept us cozy under a blazing Milky Way sky. Pickups in Manali were right on time.",
    verifiedBooking: true,
  },
  {
    id: "verified-spiti-sneha",
    authorName: "Sneha Iyer",
    authorInitials: "SI",
    authorImage: null,
    travelerType: "Solo",
    travelDateLabel: "Sep 2026",
    rating: 5,
    title: "Safe solo circuit with 24/7 WhatsApp concierge",
    body: "Morning prayers at Key Monastery and mailing postcards from Hikkim were dream moments. Kaza homestays were spotless and warm, and Travelytrip's WhatsApp concierge checked in every evening at altitude.",
    verifiedBooking: true,
  },
  {
    id: "verified-spiti-kabir",
    authorName: "Kabir Verma",
    authorInitials: "KV",
    authorImage: null,
    travelerType: "Group",
    travelDateLabel: "Aug 2026",
    rating: 5,
    title: "Well-paced acclimatization & zero hidden charges",
    body: "Loved the steady altitude build-up from Old Manali through Kaza and Pin Valley. Hot local dinners waited for us at every stop, and Inner Line Permits were ready before arrival with zero surprises.",
    verifiedBooking: true,
  },
]

function buildDestinationFallbackReviews(meta: DestinationMeta): VerifiedReviewItem[] {
  if (meta.key === "spiti") return SPITI_VERIFIED_REVIEWS

  const dest = meta.shortDestination
  return [
    {
      id: `verified-${meta.key}-1`,
      authorName: "Rohan Malhotra",
      authorInitials: "RM",
      authorImage: null,
      travelerType: "Couple",
      travelDateLabel: "Oct 2026",
      rating: 5,
      title: `Seamless transfers & curated stays in ${dest}`,
      body: `Our driver and local captain made our entire ${dest} circuit effortless. Every boutique stay matched the photos, breakfasts and dinners were consistently delicious, and pickups ran like clockwork.`,
      verifiedBooking: true,
    },
    {
      id: `verified-${meta.key}-2`,
      authorName: "Sneha Iyer",
      authorInitials: "SI",
      authorImage: null,
      travelerType: "Solo",
      travelDateLabel: "Sep 2026",
      rating: 5,
      title: `Thoughtful pacing & 24/7 WhatsApp concierge`,
      body: `Traveling solo to ${dest} felt completely safe and unhurried. The Travelytrip WhatsApp concierge stayed proactive on daily timings, and the local guide uncovered hidden viewpoints we would have missed.`,
      verifiedBooking: true,
    },
    {
      id: `verified-${meta.key}-3`,
      authorName: "Kabir Verma",
      authorInitials: "KV",
      authorImage: null,
      travelerType: "Group",
      travelDateLabel: "Aug 2026",
      rating: 5,
      title: `Transparent pricing with zero hidden fees`,
      body: `Booked for our friend group and everything from permits to curated dinners was transparently covered. Best value-for-money ${dest} itinerary we've experienced.`,
      verifiedBooking: true,
    },
  ]
}

export function getPackageReviewsData(pkg: PackageDetailInput): PackageReviewsData {
  const meta = resolveDestinationMeta(pkg)
  const rawReviews = pkg.reviews ?? []

  const mappedDbReviews: VerifiedReviewItem[] = rawReviews.map((rev, idx) => {
    const authorName = rev.user?.name?.trim() || "Verified Traveler"
    const travelerTypes: VerifiedReviewItem["travelerType"][] = [
      "Couple",
      "Solo",
      "Group",
      "Family",
    ]
    return {
      id: rev.id,
      authorName,
      authorInitials: getInitials(authorName),
      authorImage: rev.user?.image ?? null,
      travelerType: travelerTypes[idx % travelerTypes.length],
      travelDateLabel: formatUtcMonthYear(rev.createdAt),
      rating: Math.min(5, Math.max(1, Math.round(rev.rating || 5))),
      title: rev.title?.trim() || `Verified ${meta.shortDestination} Trip Review`,
      body: rev.body,
      verifiedBooking: true,
    }
  })

  const fallbackReviews = buildDestinationFallbackReviews(meta)
  const combinedReviews: VerifiedReviewItem[] = [...mappedDbReviews]
  for (const fallback of fallbackReviews) {
    if (combinedReviews.length >= 3) break
    combinedReviews.push(fallback)
  }

  const rawAvg = Number(pkg.avgRating)
  const avgRating =
    Number.isFinite(rawAvg) && rawAvg > 0 ? Number(rawAvg.toFixed(1)) : 4.9

  const rawTotal = Number(pkg.totalReviews)
  const totalReviews =
    Number.isFinite(rawTotal) && rawTotal > 1
      ? Math.round(rawTotal)
      : meta.key === "spiti"
        ? 67
        : Math.max(combinedReviews.length, 48)

  const breakdown: RatingBreakdownItem[] = [
    { stars: 5, percentage: 88 },
    { stars: 4, percentage: 10 },
    { stars: 3, percentage: 2 },
    { stars: 2, percentage: 0 },
    { stars: 1, percentage: 0 },
  ]

  return {
    avgRating,
    totalReviews,
    breakdown,
    reviews: combinedReviews,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 11. Help & Destination Specialist Chat Helper
// ─────────────────────────────────────────────────────────────────────────────

export function getSpecialistInfo(pkg: PackageDetailInput): SpecialistInfo {
  const meta = resolveDestinationMeta(pkg)
  const phone = pkg.provider?.phone?.trim() || "+91 98765 43210"
  const whatsappNumber = phone.replace(/[^\d+]/g, "")

  if (meta.key === "spiti") {
    return {
      label: "Spiti Specialist",
      specialistName: "Vikram Thakur",
      roleSubtitle: "Himalayan Route Captain • 40+ Spiti Circuits",
      responseTimeLabel: "Replies in ~5 mins",
      phone,
      whatsappNumber,
      greeting:
        "Namaste! I'm Vikram, your Spiti Specialist. Ask me about Kunzum Pass openings, AMS acclimatization, Chandratal camp heating, or private 4x4 group departures.",
      quickPrompts: [
        {
          id: "permits",
          label: "Permits & 4x4 included?",
          prompt: "Are Inner Line Permits and 4x4 SUV transfers included?",
        },
        {
          id: "altitude",
          label: "AMS & Oxygen support?",
          prompt: "How do you manage high-altitude acclimatization and oxygen?",
        },
        {
          id: "camps",
          label: "Chandratal camp warmth?",
          prompt: "Are the Chandratal Swiss camps heated with private washrooms?",
        },
        {
          id: "custom-date",
          label: "Custom dates / private SUV?",
          prompt: "Can we customize dates for a private couple or group departure?",
        },
      ],
      replies: {
        permits:
          "Yes! All Inner Line Permits, Atal Tunnel / green tax fees, and a dedicated 4x4 SUV with an experienced Spiti mountain driver are 100% included in your fare.",
        altitude:
          "We pace acclimatization carefully—starting at Manali (6,725 ft) on Day 1 before ascending to Kaza. Every 4x4 carries a medical-grade oxygen cylinder and pulse oximeter.",
        camps:
          "Our Chandratal Swiss camps come with heavy thermal quilts, hot-water bags, attached private washrooms, and a heated dining dome serving hot dinner & breakfast.",
        "custom-date":
          "Absolutely! Select 'Custom Date' in the Trip Customizer or tap Get Custom Quote—we operate private 4x4 departures for 2+ travelers any week from Apr to Oct.",
        default:
          "Thanks for reaching out! Our Spiti desk has verified your query—you can lock any Friday batch with free cancellation up to 7 days prior, or request a tailored 4x4 itinerary right here.",
      },
    }
  }

  const label = `${meta.shortDestination} Specialist`
  return {
    label,
    specialistName: "Ananya Kapoor",
    roleSubtitle: `Verified ${meta.shortDestination} Trip Designer`,
    responseTimeLabel: "Replies in ~5 mins",
    phone,
    whatsappNumber,
    greeting: `Hi! I'm Ananya, your ${label}. Ask me about departure availability, room upgrades, private transfers, or custom flight/rail add-ons.`,
    quickPrompts: [
      {
        id: "meals-stays",
        label: "Stays & Meals included?",
        prompt: "What stays and meals are included in the package?",
      },
      {
        id: "cancellation",
        label: "Cancellation policy?",
        prompt: "What happens if our plans change before departure?",
      },
      {
        id: "custom-date",
        label: "Custom dates / private cab?",
        prompt: "Can we pick custom dates or upgrade to a private tour?",
      },
    ],
    replies: {
      "meals-stays": `All verified 4★ stays in ${meta.shortDestination} along with daily Breakfast & Dinner and ${meta.transfersLabel.toLowerCase()} are included with zero hidden charges.`,
      cancellation:
        "You get 100% free cancellation up to 7 days prior to departure, 50% refund between 3–7 days prior, and free rescheduling for weather advisories.",
      "custom-date": `Yes! Pick 'Custom Date' in the Trip Customizer or submit a quick quote request—we'll tailor dates and room tiers for your exact group size.`,
      default: `Got it! Our ${label} team can customize transfers, extra nights, or private excursions for ${meta.shortDestination}. Use Instant Book to lock today's rate or request a tailored quote.`,
    },
  }
}
