import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { PackageCategory, Prisma } from "@prisma/client"
import { packages as fallbackPackages, Package } from "@/data/packages"
import {
  filterAndSortPackages,
  type PackageDurationBand,
  type PackageSortOption,
} from "@/lib/packageDisplay"

interface NumericBounds {
  gte?: number
  lte?: number
}

function normalizeDurationBand(raw: string): PackageDurationBand {
  if (raw === "2-4" || raw === "5-7" || raw === "8+") return raw
  return "all"
}

function parseMinRating(raw: string): number | null {
  if (!raw.trim()) return null
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

function resolveDurationBounds(
  weekend: boolean,
  duration: string,
  durationBand: PackageDurationBand
): NumericBounds | null {
  let minDays = 0
  let maxDays = Number.POSITIVE_INFINITY

  if (weekend || duration === "1-3") {
    minDays = Math.max(minDays, 1)
    maxDays = Math.min(maxDays, 3)
  } else if (duration === "4-6") {
    minDays = Math.max(minDays, 4)
    maxDays = Math.min(maxDays, 6)
  } else if (duration === "7-10") {
    minDays = Math.max(minDays, 7)
    maxDays = Math.min(maxDays, 10)
  } else if (duration === "10+") {
    minDays = Math.max(minDays, 10)
  }

  if (durationBand === "2-4") {
    minDays = Math.max(minDays, 2)
    maxDays = Math.min(maxDays, 4)
  } else if (durationBand === "5-7") {
    minDays = Math.max(minDays, 5)
    maxDays = Math.min(maxDays, 7)
  } else if (durationBand === "8+") {
    minDays = Math.max(minDays, 8)
  }

  if (minDays === 0 && maxDays === Number.POSITIVE_INFINITY) return null

  const bounds: NumericBounds = {}
  if (minDays > 0) bounds.gte = minDays
  if (maxDays < Number.POSITIVE_INFINITY) bounds.lte = maxDays
  return bounds
}

function resolveBudgetBounds(budget: string): NumericBounds | null {
  const trimmed = budget.trim()
  if (!trimmed) return null
  if (trimmed === "0-15000") return { lte: 15000 }
  if (trimmed === "15000-30000") return { gte: 15000, lte: 30000 }
  if (trimmed === "30000-60000") return { gte: 30000, lte: 60000 }
  if (trimmed === "60000+") return { gte: 60000 }
  const numeric = Number(trimmed)
  if (Number.isFinite(numeric) && numeric > 0) return { lte: numeric }
  return null
}

function isStandardSortOption(sort: string): sort is PackageSortOption {
  return (
    sort === "recommended" ||
    sort === "price_asc" ||
    sort === "price_desc" ||
    sort === "rating"
  )
}

function filterFallbackPackages(params: {
  search: string
  category: string
  duration: string
  durationBand: PackageDurationBand
  budget: string
  minRating: number | null
  sort: string
  weekend: boolean
}): Package[] {
  const { search, category, duration, durationBand, budget, minRating, sort, weekend } = params

  let list = filterAndSortPackages(fallbackPackages, {
    search,
    category,
    weekendOnly: weekend || duration === "1-3",
    durationBand,
    minRating,
    sortBy: isStandardSortOption(sort) ? sort : "rating",
  })

  if (!weekend && duration && duration !== "1-3") {
    const durationBounds = resolveDurationBounds(false, duration, "all")
    if (durationBounds) {
      list = list.filter((p) => {
        if (durationBounds.gte !== undefined && p.durationDays < durationBounds.gte) return false
        if (durationBounds.lte !== undefined && p.durationDays > durationBounds.lte) return false
        return true
      })
    }
  }

  const budgetBounds = resolveBudgetBounds(budget)
  if (budgetBounds) {
    list = list.filter((p) => {
      if (budgetBounds.gte !== undefined && p.pricePerPerson < budgetBounds.gte) return false
      if (budgetBounds.lte !== undefined && p.pricePerPerson > budgetBounds.lte) return false
      return true
    })
  }

  if (sort === "duration_asc") {
    list = [...list].sort((a, b) => a.durationDays - b.durationDays)
  }

  return list
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const search = (searchParams.get("search") ?? "").slice(0, 120)
  const category = searchParams.get("category") ?? ""
  const duration = searchParams.get("duration") ?? ""
  const durationBand = normalizeDurationBand(searchParams.get("durationBand") ?? "")
  const minRating = parseMinRating(searchParams.get("minRating") ?? "")
  const budget = searchParams.get("budget") ?? ""
  const sort = searchParams.get("sort") ?? "recommended"
  const weekend = searchParams.get("weekend") === "true"
  const page = Math.max(1, parseInt(searchParams.get("page") ?? "1", 10) || 1)
  const rawLimit = parseInt(searchParams.get("limit") ?? "12", 10) || 12
  const limit = Math.min(50, Math.max(1, rawLimit))

  try {
    const where: Prisma.PackageWhereInput = {
      isActive: true,
      deletedAt: null,
      moderationStatus: "APPROVED",
      provider: { status: "VERIFIED" },
    }
    const andClauses: Prisma.PackageWhereInput[] = []

    if (search.trim()) {
      const q = search.trim()
      const searchOr: Prisma.PackageWhereInput[] = [
        { title: { contains: q, mode: "insensitive" } },
        { destination: { contains: q, mode: "insensitive" } },
        { country: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
      ]
      // Match typo'd DB listings like "Rishkesh Wandrers" when users search "Rishikesh"
      if (q.toLowerCase().includes("rishikesh")) {
        searchOr.push({ title: { contains: "rishkesh", mode: "insensitive" } })
      }
      andClauses.push({ OR: searchOr })
    }

    if (category && category.toLowerCase() !== "all") {
      const catUpper = category.trim().toUpperCase()
      if (catUpper === "ADVENTURE") {
        andClauses.push({
          OR: [
            { category: PackageCategory.ADVENTURE },
            { title: { contains: "rafting", mode: "insensitive" } },
            { title: { contains: "trek", mode: "insensitive" } },
            { title: { contains: "rishikesh", mode: "insensitive" } },
            { title: { contains: "rishkesh", mode: "insensitive" } },
            { title: { contains: "himalaya", mode: "insensitive" } },
            { title: { contains: "manali", mode: "insensitive" } },
          ],
        })
      } else if (catUpper === "SPIRITUAL") {
        andClauses.push({
          OR: [
            { category: PackageCategory.PILGRIMAGE },
            { title: { contains: "spiritual", mode: "insensitive" } },
            { title: { contains: "ganga", mode: "insensitive" } },
            { title: { contains: "varanasi", mode: "insensitive" } },
            { title: { contains: "yatra", mode: "insensitive" } },
          ],
        })
      } else if (catUpper === "WEEKEND") {
        andClauses.push({
          durationDays: { gte: 1, lte: 3 },
        })
      } else if (catUpper === "INTERNATIONAL") {
        andClauses.push({
          NOT: {
            country: { equals: "India", mode: "insensitive" },
          },
        })
      } else if (catUpper === "HERITAGE") {
        where.category = PackageCategory.CULTURAL
      } else if (Object.values(PackageCategory).includes(catUpper as PackageCategory)) {
        where.category = catUpper as PackageCategory
      }
    }

    if (andClauses.length > 0) {
      where.AND = andClauses
    }

    const durationBounds = resolveDurationBounds(weekend, duration, durationBand)
    if (durationBounds) {
      where.durationDays = durationBounds
    }

    if (minRating !== null) {
      where.avgRating = { gte: minRating }
    }

    const budgetBounds = resolveBudgetBounds(budget)
    if (budgetBounds) {
      where.pricePerPerson = budgetBounds
    }

    let orderBy:
      | Prisma.PackageOrderByWithRelationInput
      | Prisma.PackageOrderByWithRelationInput[] = [
      { avgRating: "desc" },
      { totalReviews: "desc" },
      { createdAt: "desc" },
    ]
    if (sort === "price_asc") orderBy = { pricePerPerson: "asc" }
    else if (sort === "price_desc") orderBy = { pricePerPerson: "desc" }
    else if (sort === "duration_asc") orderBy = { durationDays: "asc" }
    else if (sort === "newest") orderBy = { createdAt: "desc" }
    else if (sort === "rating") orderBy = [{ avgRating: "desc" }, { totalReviews: "desc" }]

    const [dbPackages, total] = await Promise.all([
      prisma.package.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          provider: {
            select: { businessName: true, status: true },
          },
        },
      }),
      prisma.package.count({ where }),
    ])

    if (dbPackages && dbPackages.length > 0) {
      return NextResponse.json({ packages: dbPackages, total, page, limit })
    }

    const filteredFallback = filterFallbackPackages({
      search,
      category,
      duration,
      durationBand,
      budget,
      minRating,
      sort,
      weekend,
    })
    return NextResponse.json({
      packages: filteredFallback.slice((page - 1) * limit, page * limit),
      total: filteredFallback.length,
      page,
      limit,
    })
  } catch (error) {
    console.error("Packages API error, returning curated fallback:", error)
    const filteredFallback = filterFallbackPackages({
      search,
      category,
      duration,
      durationBand,
      budget,
      minRating,
      sort,
      weekend,
    })
    return NextResponse.json({
      packages: filteredFallback.slice((page - 1) * limit, page * limit),
      total: filteredFallback.length,
      page,
      limit,
    })
  }
}
