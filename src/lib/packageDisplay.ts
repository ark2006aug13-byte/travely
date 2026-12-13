import type { Package } from "@/data/packages"

export type { Package }

/**
 * Unified package shape compatible with both static fallback packages (`@/data/packages`)
 * and live API responses from `/api/packages` (where Prisma Decimal serializes `pricePerPerson`
 * as a string or number).
 */
export interface CatalogPackage {
  id: string
  title: string
  slug: string
  description: string
  destination: string
  country: string
  category: string
  durationDays: number
  pricePerPerson: number | string
  originalPrice?: number | string | null
  images: string[]
  inclusions?: string[]
  exclusions?: string[]
  maxTravelers?: number
  avgRating: number
  totalReviews: number
  createdAt?: string | Date
  provider?: {
    businessName: string
    status?: string
  } | null
}

export type PackageLike = CatalogPackage

export interface PackageCategoryTile {
  label: string
  value: string
  emoji: string
}

export const PACKAGES_CATEGORY_TILES: PackageCategoryTile[] = [
  { label: "All Packages", value: "all", emoji: "🌐" },
  { label: "Adventure", value: "ADVENTURE", emoji: "🏕️" },
  { label: "Beach", value: "BEACH", emoji: "🏖️" },
  { label: "Heritage", value: "CULTURAL", emoji: "🏛️" },
  { label: "Wildlife", value: "WILDLIFE", emoji: "🐅" },
  { label: "Honeymoon", value: "HONEYMOON", emoji: "💑" },
  { label: "Spiritual", value: "SPIRITUAL", emoji: "🕉️" },
]

export const MICRO_INCLUSIONS_TEXT = "🏨 Stay • 🍽️ Meals • 🚕 Cab"

export type PackageDurationBand = "all" | "2-4" | "5-7" | "8+"

export type PackageSortOption = "recommended" | "price_asc" | "price_desc" | "rating"

export const PACKAGES_DURATION_OPTIONS: {
  label: string
  value: PackageDurationBand
}[] = [
  { label: "Any Duration", value: "all" },
  { label: "2-4 Days", value: "2-4" },
  { label: "5-7 Days", value: "5-7" },
  { label: "8+ Days", value: "8+" },
]

export const PACKAGES_SORT_OPTIONS: {
  label: string
  value: PackageSortOption
}[] = [
  { label: "Recommended", value: "recommended" },
  { label: "Top Rated", value: "rating" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
]

export const PACKAGES_BUDGET_OPTIONS: {
  label: string
  value: number | null
}[] = [
  { label: "Any Budget", value: null },
  { label: "Under ₹15,000", value: 15000 },
  { label: "Under ₹30,000", value: 30000 },
  { label: "Under ₹60,000", value: 60000 },
  { label: "Under ₹1,00,000", value: 100000 },
]

export interface PackageFilterOptions {
  search?: string
  category?: string
  budget?: number | null
  weekendOnly?: boolean
  weekend?: boolean
  durationBand?: PackageDurationBand
  minRating?: number | null
  sortBy?: PackageSortOption
  sort?: PackageSortOption
}

export interface PackagePricing {
  price: number
  originalPrice: number
  discountPercent: number
  perDayPrice: number
  perDayText: string
}

export type PackageSocialProof =
  | {
      isNewLaunch: true
      badgeText: string
      ratingText: string
    }
  | {
      isNewLaunch: false
      ratingText: string
      reviewsText: string
    }

export type PackageReviewBadge =
  | { isNewLaunch: true; label: string }
  | { isNewLaunch: false; ratingText: string; countText: string }

/**
 * Fixes known catalog title typos (e.g. "Rishkesh Wandrers", "Himalaya Wandrers")
 * for crisp user-facing card and detail headings.
 */
export function normalizePackageTitle(title: string): string {
  if (!title) return ""
  return title
    .replace(/rishkesh\s+wandrers/gi, "Rishikesh Wanderers")
    .replace(/himalaya\s+wandrers/gi, "Himalaya Wanderers")
    .replace(/himalayas\s+wandrers/gi, "Himalayas Wanderers")
    .replace(/\brishkesh\b/gi, "Rishikesh")
    .replace(/\bwandrers\b/gi, "Wanderers")
    .trim()
}

interface HighlightRule {
  test: (haystack: string, titleAndSlug: string) => boolean
  highlight: string
}

const HIGHLIGHT_RULES: HighlightRule[] = [
  {
    test: (haystack) => haystack.includes("rishikesh") || haystack.includes("rishkesh"),
    highlight: "Rishikesh • Riverside Camp & 16km Rafting",
  },
  {
    test: (haystack) => haystack.includes("spiti"),
    highlight: "Atal Tunnel • Key Monastery • Chandratal",
  },
  {
    test: (_haystack, titleAndSlug) => titleAndSlug.includes("himalaya"),
    highlight: "Manali & Kasol • Solang Valley & Trek",
  },
  {
    test: (haystack) => haystack.includes("manali"),
    highlight: "Atal Tunnel • Key Monastery • Chandratal",
  },
  {
    test: (haystack) => haystack.includes("himachal"),
    highlight: "Manali & Kasol • Solang Valley & Trek",
  },
  {
    test: (haystack) => haystack.includes("maldives"),
    highlight: "Overwater Villa • Snorkeling • Sunset Cruise",
  },
  {
    test: (haystack) =>
      haystack.includes("kerala") ||
      haystack.includes("munnar") ||
      haystack.includes("alleppey"),
    highlight: "Munnar Tea Gardens • Alleppey Houseboat",
  },
  {
    test: (haystack) => haystack.includes("bali") || haystack.includes("ubud"),
    highlight: "Ubud Villa • Nusa Penida • Tropical Swing",
  },
  {
    test: (haystack) =>
      haystack.includes("rajasthan") ||
      haystack.includes("jaipur") ||
      haystack.includes("jaisalmer") ||
      haystack.includes("jodhpur"),
    highlight: "Jaipur • Jodhpur • Jaisalmer Desert Camp",
  },
  {
    test: (haystack) =>
      haystack.includes("singapore") || haystack.includes("malaysia"),
    highlight: "Sentosa • Petronas • Gardens by the Bay",
  },
  {
    test: (haystack) => haystack.includes("corbett"),
    highlight: "4x4 Jungle Safari • Dhikala • River Stay",
  },
  {
    test: (haystack) => haystack.includes("goa"),
    highlight: "North Goa Shores • Heritage Walk • Cruise",
  },
  {
    test: (haystack) => haystack.includes("swiss") || haystack.includes("interlaken"),
    highlight: "Interlaken • Glacier Express • Lake Lucerne",
  },
  {
    test: (haystack) => haystack.includes("varanasi"),
    highlight: "Dashashwamedh Aarti • Sunrise Boat • Sarnath",
  },
  {
    test: (haystack) => haystack.includes("kedarnath") || haystack.includes("badrinath"),
    highlight: "Kedarnath Dham • Alaknanda • Himalayan Trek",
  },
  {
    test: (haystack) => haystack.includes("ladakh") || haystack.includes("leh"),
    highlight: "Khardung La • Nubra Valley • Pangong Lake",
  },
  {
    test: (haystack) => haystack.includes("neemrana"),
    highlight: "15th-Century Fort • Stepwell • Zipline",
  },
  {
    test: (haystack) => haystack.includes("mussoorie"),
    highlight: "Cloud End Forest • Kempty Falls • Mall Road",
  },
  {
    test: (haystack) => haystack.includes("kashmir") || haystack.includes("srinagar"),
    highlight: "Dal Lake Shikara • Gulmarg • Pahalgam",
  },
]

const CATEGORY_FALLBACK_HIGHLIGHTS: Record<string, string> = {
  ADVENTURE: "Scenic Trails • Riverside Camp & Sightseeing",
  BEACH: "Coastal Shores • Watersports & Sunset Cruise",
  CULTURAL: "Heritage Forts • Old Quarter & Local Walk",
  HERITAGE: "Heritage Forts • Old Quarter & Local Walk",
  WILDLIFE: "4x4 Jungle Safari • Nature Walk & Resort",
  HONEYMOON: "Boutique Villa • Private Dinner & Sunset Cruise",
  SPIRITUAL: "Temple Darshan • Evening Aarti & Ghat Walk",
  PILGRIMAGE: "Temple Darshan • Evening Aarti & Ghat Walk",
  LUXURY: "Boutique Resort • Private Transfers & Dining",
}

/**
 * Returns a concise, authentic one-line destination highlight for a package card
 * without falling back to generic "Guided Tour" labels.
 */
export function getPackageHighlight(pkg: CatalogPackage): string {
  const titleAndSlug = `${pkg.slug ?? ""} ${pkg.title ?? ""}`.toLowerCase()
  const haystack = `${titleAndSlug} ${pkg.destination ?? ""} ${pkg.country ?? ""}`.toLowerCase()

  for (const rule of HIGHLIGHT_RULES) {
    if (rule.test(haystack, titleAndSlug)) {
      return rule.highlight
    }
  }

  const dest = (pkg.destination || pkg.country || "Curated").trim()
  const cat = (pkg.category ?? "").toUpperCase()
  const suffix = CATEGORY_FALLBACK_HIGHLIGHTS[cat] ?? "Boutique Stay • Curated Local Sights"
  return `${dest} • ${suffix}`
}

/**
 * Formats rating & review social proof; suppresses unconvincing `(1)` counts by
 * showing a clean "✨ New Launch" badge when totalReviews <= 1.
 */
export function formatSocialProof(
  avgRating?: number | null,
  totalReviews?: number | null
): PackageSocialProof {
  const count = Number(totalReviews ?? 0)
  const numericRating = Number(avgRating)

  if (!Number.isFinite(count) || count <= 1) {
    return {
      isNewLaunch: true,
      badgeText: "✨ New Launch",
      ratingText: (numericRating > 0 ? numericRating : 5.0).toFixed(1),
    }
  }

  const reviewsText =
    count >= 1000
      ? `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k`
      : String(Math.round(count))

  return {
    isNewLaunch: false,
    ratingText: (numericRating > 0 ? numericRating : 4.8).toFixed(1),
    reviewsText,
  }
}

/**
 * Formats compact review badge state for card headers/footers.
 */
export function formatReviewBadge(
  rating: number,
  totalReviews?: number | null
): PackageReviewBadge {
  const social = formatSocialProof(rating, totalReviews)
  if (social.isNewLaunch) {
    return { isNewLaunch: true, label: social.badgeText }
  }
  return {
    isNewLaunch: false,
    ratingText: social.ratingText,
    countText: social.reviewsText,
  }
}

/**
 * Computes clean package pricing metrics (including default 25% markup original price
 * when none is supplied, discount percentage, and formatted per-day rate).
 */
export function computePackagePricing(
  pricePerPerson: number | string,
  durationDays: number,
  originalPrice?: number | string | null
): PackagePricing {
  const parsedPrice = Number(pricePerPerson)
  const price = Number.isFinite(parsedPrice) && parsedPrice > 0 ? Math.round(parsedPrice) : 0

  const parsedDays = Number(durationDays)
  const safeDays = Number.isFinite(parsedDays) && parsedDays > 0 ? Math.round(parsedDays) : 1

  const parsedOrig =
    originalPrice !== undefined && originalPrice !== null ? Number(originalPrice) : 0
  const orig =
    Number.isFinite(parsedOrig) && parsedOrig > price
      ? Math.round(parsedOrig)
      : price > 0
        ? Math.round(price * 1.25)
        : 0

  const discountPercent =
    orig > price && orig > 0 ? Math.round(((orig - price) / orig) * 100) : 0

  const perDayPrice = price > 0 ? Math.round(price / safeDays) : 0
  const perDayText = `₹${perDayPrice.toLocaleString("en-IN")}/day`

  return {
    price,
    originalPrice: orig,
    discountPercent,
    perDayPrice,
    perDayText,
  }
}

/**
 * Formats a concise duration string like "3D / 2N".
 */
export function formatDurationBadge(durationDays: number): string {
  const safeDays = Math.max(1, Math.round(Number(durationDays) || 1))
  const nights = Math.max(1, safeDays - 1)
  return `${safeDays}D / ${nights}N`
}

const ADVENTURE_KEYWORDS = [
  "rafting",
  "trek",
  "rishikesh",
  "rishkesh",
  "himalaya",
  "manali",
  "spiti",
  "ladakh",
  "camp",
]

const SPIRITUAL_KEYWORDS = [
  "spiritual",
  "ganga",
  "aarti",
  "varanasi",
  "yatra",
  "kedarnath",
  "badrinath",
  "pilgrimage",
]

function matchesCategoryFilter(pkg: CatalogPackage, category: string): boolean {
  const catUpper = category.trim().toUpperCase()
  if (!catUpper || catUpper === "ALL") return true

  const pkgCategory = (pkg.category ?? "").trim().toUpperCase()
  if (pkgCategory === catUpper) return true

  const searchable = `${pkg.title ?? ""} ${pkg.slug ?? ""} ${pkg.destination ?? ""}`.toLowerCase()

  if (catUpper === "ADVENTURE") {
    return ADVENTURE_KEYWORDS.some((kw) => searchable.includes(kw))
  }

  if (catUpper === "SPIRITUAL") {
    return (
      pkgCategory === "PILGRIMAGE" ||
      SPIRITUAL_KEYWORDS.some((kw) => searchable.includes(kw))
    )
  }

  if (catUpper === "CULTURAL" || catUpper === "HERITAGE") {
    return pkgCategory === "CULTURAL" || pkgCategory === "HERITAGE"
  }

  if (catUpper === "WEEKEND") {
    const days = Number(pkg.durationDays) || 0
    return days >= 1 && days <= 3
  }

  if (catUpper === "INTERNATIONAL") {
    const country = (pkg.country ?? "").trim().toLowerCase()
    return Boolean(country) && country !== "india"
  }

  return false
}

export function matchesDurationBand(
  durationDays: number,
  durationBand?: PackageDurationBand
): boolean {
  if (!durationBand || durationBand === "all") return true
  const days = Number(durationDays) || 0
  if (durationBand === "2-4") return days >= 2 && days <= 4
  if (durationBand === "5-7") return days >= 5 && days <= 7
  if (durationBand === "8+") return days >= 8
  return true
}

function getRecommendedScore(pkg: CatalogPackage): number {
  const rating = Number(pkg.avgRating) > 0 ? Number(pkg.avgRating) : 4.5
  const reviews = Math.max(0, Number(pkg.totalReviews) || 0)
  return rating * 10 + Math.min(8, Math.log10(reviews + 1) * 3.5)
}

/**
 * Pure filter and sort engine shared across `/packages` client catalog and API fallbacks.
 */
export function filterAndSortPackages<T extends CatalogPackage>(
  list: readonly T[],
  filters: PackageFilterOptions = {}
): T[] {
  const search = filters.search?.trim().toLowerCase() ?? ""
  const category = filters.category ?? ""
  const budget = filters.budget ?? null
  const weekendOnly = Boolean(filters.weekendOnly ?? filters.weekend)
  const durationBand = filters.durationBand ?? "all"
  const minRating = filters.minRating ?? null
  const sortBy = filters.sortBy ?? filters.sort ?? "recommended"

  const filtered = list.filter((pkg) => {
    if (search) {
      const normalizedTitle = normalizePackageTitle(pkg.title ?? "").toLowerCase()
      const rawTitle = (pkg.title ?? "").toLowerCase()
      const destination = (pkg.destination ?? "").toLowerCase()
      const country = (pkg.country ?? "").toLowerCase()
      const description = (pkg.description ?? "").toLowerCase()
      const highlight = getPackageHighlight(pkg).toLowerCase()
      const providerName = (pkg.provider?.businessName ?? "").toLowerCase()

      const matchesSearch =
        normalizedTitle.includes(search) ||
        rawTitle.includes(search) ||
        destination.includes(search) ||
        country.includes(search) ||
        description.includes(search) ||
        highlight.includes(search) ||
        providerName.includes(search)

      if (!matchesSearch) return false
    }

    if (category && !matchesCategoryFilter(pkg, category)) {
      return false
    }

    if (typeof budget === "number" && Number.isFinite(budget) && budget > 0) {
      const price = Number(pkg.pricePerPerson)
      if (!Number.isFinite(price) || price > budget) return false
    }

    if (weekendOnly && (pkg.durationDays < 1 || pkg.durationDays > 3)) {
      return false
    }

    if (!matchesDurationBand(pkg.durationDays, durationBand)) {
      return false
    }

    if (typeof minRating === "number" && Number.isFinite(minRating) && minRating > 0) {
      if (Number(pkg.avgRating || 0) < minRating) return false
    }

    return true
  })

  return filtered.sort((a, b) => {
    if (sortBy === "price_asc") {
      return (Number(a.pricePerPerson) || 0) - (Number(b.pricePerPerson) || 0)
    }
    if (sortBy === "price_desc") {
      return (Number(b.pricePerPerson) || 0) - (Number(a.pricePerPerson) || 0)
    }
    if (sortBy === "rating") {
      const ratingDiff = (Number(b.avgRating) || 0) - (Number(a.avgRating) || 0)
      if (ratingDiff !== 0) return ratingDiff
      return (Number(b.totalReviews) || 0) - (Number(a.totalReviews) || 0)
    }
    const scoreDiff = getRecommendedScore(b) - getRecommendedScore(a)
    if (scoreDiff !== 0) return scoreDiff
    return (Number(b.avgRating) || 0) - (Number(a.avgRating) || 0)
  })
}
