"use client"

import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { CheckCircle2, RotateCcw } from "lucide-react"
import { PackagesHeroCarousel } from "@/components/packages/PackagesHeroCarousel"
import { PackagesFilterBar } from "@/components/packages/PackagesFilterBar"
import {
  PackagesFilterSheet,
  type PackageSheetFilterValues,
} from "@/components/packages/PackagesFilterSheet"
import { PackageGridCard } from "@/components/packages/PackageGridCard"
import { ComparePackagesModal } from "@/components/packages/ComparePackagesModal"
import { PackagesAiBanner } from "@/components/packages/PackagesAiBanner"
import { packages as fallbackPackages } from "@/data/packages"
import {
  type CatalogPackage,
  type PackageDurationBand,
  type PackageSortOption,
  filterAndSortPackages,
} from "@/lib/packageDisplay"

function parseDurationBand(param: string | null): PackageDurationBand {
  if (param === "2-4" || param === "5-7" || param === "8+") return param
  return "all"
}

function parseSortOption(param: string | null): PackageSortOption {
  if (param === "price_asc" || param === "price_desc" || param === "rating") {
    return param
  }
  return "recommended"
}

function PackagesContent() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const destinationParam = searchParams.get("destination")
  const initialSearch = searchParams.get("search") ?? destinationParam ?? ""
  const initialCategory = searchParams.get("category") ?? "all"
  const initialBudget = searchParams.get("budget")
    ? Number(searchParams.get("budget"))
    : null
  const initialWeekend =
    searchParams.get("weekend") === "true" ||
    searchParams.get("duration") === "1-3"
  const initialDurationBand = parseDurationBand(searchParams.get("durationBand"))
  const initialMinRating = searchParams.get("minRating")
    ? Number(searchParams.get("minRating"))
    : null
  const initialSort = parseSortOption(searchParams.get("sort"))

  const [searchQuery, setSearchQuery] = useState(initialSearch)
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch)
  const [selectedCategory, setSelectedCategory] = useState(initialCategory)
  const [selectedBudget, setSelectedBudget] = useState<number | null>(
    initialBudget
  )
  const [isWeekendOnly, setIsWeekendOnly] = useState(initialWeekend)
  const [durationBand, setDurationBand] =
    useState<PackageDurationBand>(initialDurationBand)
  const [minRating, setMinRating] = useState<number | null>(initialMinRating)
  const [sortBy, setSortBy] = useState<PackageSortOption>(initialSort)

  const [rawCatalog, setRawCatalog] = useState<CatalogPackage[]>(fallbackPackages)
  const [isHydratingCatalog, setIsHydratingCatalog] = useState(true)
  const [showFilterSheet, setShowFilterSheet] = useState(false)

  // Compare Packages State (up to 2 packages)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false)
  const [compareToast, setCompareToast] = useState<string | null>(null)

  const currentParamsKey = searchParams.toString()
  const [prevParamsKey, setPrevParamsKey] = useState(currentParamsKey)
  if (currentParamsKey !== prevParamsKey) {
    setPrevParamsKey(currentParamsKey)
    const qSearch =
      searchParams.get("search") ?? searchParams.get("destination") ?? ""
    const qCategory = searchParams.get("category") ?? "all"
    const qBudget = searchParams.get("budget")
      ? Number(searchParams.get("budget"))
      : null
    const qWeekend =
      searchParams.get("weekend") === "true" ||
      searchParams.get("duration") === "1-3"
    const qDurationBand = parseDurationBand(searchParams.get("durationBand"))
    const qMinRating = searchParams.get("minRating")
      ? Number(searchParams.get("minRating"))
      : null
    const qSort = parseSortOption(searchParams.get("sort"))

    setSearchQuery(qSearch)
    setDebouncedSearch(qSearch)
    setSelectedCategory(qCategory)
    setSelectedBudget(qBudget)
    setIsWeekendOnly(qWeekend)
    setDurationBand(qDurationBand)
    setMinRating(qMinRating)
    setSortBy(qSort)
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery)
    }, 200)
    return () => clearTimeout(timer)
  }, [searchQuery])

  useEffect(() => {
    if (!compareToast) return
    const timer = setTimeout(() => setCompareToast(null), 2600)
    return () => clearTimeout(timer)
  }, [compareToast])

  // Fetch full live catalog once on mount cleanly (with fallback preserved on transient network/DB errors)
  useEffect(() => {
    const controller = new AbortController()
    let active = true

    const fetchCatalog = async () => {
      try {
        const res = await fetch("/api/packages?limit=50&sort=recommended", {
          signal: controller.signal,
        })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const data = await res.json()
        if (!active) return
        if (Array.isArray(data.packages) && data.packages.length > 0) {
          setRawCatalog(data.packages)
        }
      } catch (err) {
        if ((err as Error)?.name !== "AbortError") {
          console.warn("Packages API fallback active:", err)
        }
      } finally {
        if (active) setIsHydratingCatalog(false)
      }
    }

    fetchCatalog()

    return () => {
      active = false
      controller.abort()
    }
  }, [])

  // Keep browser URL query synchronized cleanly after initial mount
  const isInitialMount = useRef(true)
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false
      return
    }

    const params = new URLSearchParams()
    if (debouncedSearch) params.set("search", debouncedSearch)
    if (selectedCategory && selectedCategory.toLowerCase() !== "all") {
      params.set("category", selectedCategory)
    }
    if (selectedBudget !== null) params.set("budget", String(selectedBudget))
    if (isWeekendOnly) params.set("weekend", "true")
    if (durationBand !== "all") params.set("durationBand", durationBand)
    if (minRating !== null) params.set("minRating", String(minRating))
    if (sortBy !== "recommended") params.set("sort", sortBy)

    const queryString = params.toString()
    const targetUrl = queryString ? `${pathname}?${queryString}` : pathname
    router.replace(targetUrl, { scroll: false })
  }, [
    debouncedSearch,
    selectedCategory,
    selectedBudget,
    isWeekendOnly,
    durationBand,
    minRating,
    sortBy,
    pathname,
    router,
  ])

  // Compute filtered and sorted packages synchronously for instant 0ms mobile feedback
  const packages = useMemo(() => {
    const filterConfig = {
      search: debouncedSearch,
      category: selectedCategory,
      budget: selectedBudget,
      weekendOnly: isWeekendOnly,
      durationBand,
      minRating,
      sortBy,
    }
    const primaryMatches = filterAndSortPackages(rawCatalog, filterConfig)
    // If live DB catalog lacks specialized categories (e.g. Spiritual / 2-day weekend fallback), supplement seamlessly
    if (
      primaryMatches.length === 0 &&
      (selectedCategory.toUpperCase() === "SPIRITUAL" || isWeekendOnly)
    ) {
      return filterAndSortPackages(fallbackPackages, filterConfig)
    }
    return primaryMatches
  }, [
    rawCatalog,
    debouncedSearch,
    selectedCategory,
    selectedBudget,
    isWeekendOnly,
    durationBand,
    minRating,
    sortBy,
  ])

  const handleResetFilters = () => {
    setSearchQuery("")
    setDebouncedSearch("")
    setSelectedCategory("all")
    setSelectedBudget(null)
    setIsWeekendOnly(false)
    setDurationBand("all")
    setMinRating(null)
    setSortBy("recommended")
    router.replace(pathname, { scroll: false })
    setShowFilterSheet(false)
  }

  const handleApplySheetFilters = (next: PackageSheetFilterValues) => {
    setSelectedBudget(next.budget)
    setDurationBand(next.durationBand)
    if (next.durationBand !== "all") {
      setIsWeekendOnly(false)
    }
    setMinRating(next.minRating)
    setShowFilterSheet(false)
  }

  const handleToggleCompare = (pkg: CatalogPackage) => {
    setCompareIds((prev) => {
      if (prev.includes(pkg.id)) {
        const next = prev.filter((id) => id !== pkg.id)
        if (next.length < 2) setIsCompareModalOpen(false)
        return next
      }
      if (prev.length >= 2) {
        setCompareToast("Max 2 packages can be compared — tap Compare to view")
        return prev
      }
      return [...prev, pkg.id]
    })
  }

  const comparedPackages = useMemo(
    () =>
      compareIds
        .map(
          (id) =>
            rawCatalog.find((item) => item.id === id) ??
            fallbackPackages.find((item) => item.id === id) ??
            null
        )
        .filter((item): item is CatalogPackage => item !== null),
    [compareIds, rawCatalog]
  )

  const activeFilterCount =
    (selectedBudget !== null ? 1 : 0) +
    (durationBand !== "all" ? 1 : 0) +
    (minRating !== null ? 1 : 0) +
    (isWeekendOnly ? 1 : 0)

  const hasActiveFilters = Boolean(
    searchQuery ||
      (selectedCategory && selectedCategory.toLowerCase() !== "all") ||
      activeFilterCount > 0 ||
      sortBy !== "recommended"
  )

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-28">
      {/* Subtle Compare Toast Alert */}
      {compareToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-32 md:bottom-20 inset-x-4 md:inset-x-auto md:right-6 md:max-w-sm z-50 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 border border-slate-700"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{compareToast}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-0 md:px-6 lg:px-8 pt-1 sm:py-6">
        {/* Desktop Breadcrumb Navigation */}
        <nav
          aria-label="Breadcrumb"
          className="hidden md:flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-3"
        >
          <Link
            href="/"
            className="hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
          >
            Home
          </Link>
          <span className="text-slate-300 dark:text-slate-600">/</span>
          <span className="text-slate-700 dark:text-slate-200 font-semibold">
            Holiday Packages
          </span>
        </nav>

        {/* 1. Compact h-[140px] Featured Hero Slider (Zero arrow/title overlap) */}
        <PackagesHeroCarousel />

        {/* 2 & 3. Unclipped Category Bar, Search + Filter Sheet Trigger, Quick Chips & Sort Header */}
        <PackagesFilterBar
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedBudget={selectedBudget}
          onToggleUnder15k={() =>
            setSelectedBudget((prev) => (prev === 15000 ? null : 15000))
          }
          isWeekendOnly={isWeekendOnly}
          onToggleWeekend={() => {
            if (selectedCategory.toLowerCase() === "weekend") {
              setSelectedCategory("all")
              setIsWeekendOnly(false)
              return
            }
            setIsWeekendOnly((prev) => {
              const next = !prev
              if (next) setDurationBand("all")
              return next
            })
          }}
          onOpenFilterSheet={() => setShowFilterSheet(true)}
          activeFilterCount={activeFilterCount}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
          totalCount={packages.length}
          loading={isHydratingCatalog && packages.length === 0}
          sortBy={sortBy}
          onSortChange={setSortBy}
        />

        {/* 4. 2-Column Mobile Grid / Responsive Desktop Grid */}
        {packages.length === 0 ? (
          <div className="mx-4 md:mx-auto text-center py-14 px-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl max-w-xl shadow-xs space-y-3.5">
            <div className="w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto text-2xl font-bold">
              🔍
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading">
              No packages found
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
              We couldn&apos;t find any trips matching your current filters. Try adjusting your destination, budget, or duration.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-2 px-5 min-h-[40px] py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition cursor-pointer shadow-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All Filters</span>
            </button>
          </div>
        ) : (
          <div
            data-testid="packages-grid"
            className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 px-4 md:px-0"
          >
            {packages.map((pkg) => (
              <PackageGridCard
                key={pkg.id}
                pkg={pkg}
                isCompared={compareIds.includes(pkg.id)}
                compareDisabled={
                  compareIds.length >= 2 && !compareIds.includes(pkg.id)
                }
                onToggleCompare={handleToggleCompare}
              />
            ))}
          </div>
        )}

        {/* 5. Bottom AI Custom Trip Conversion Banner */}
        <PackagesAiBanner destination={searchQuery.trim() || undefined} />
      </div>

      {/* Filter Bottom Sheet Modal */}
      <PackagesFilterSheet
        isOpen={showFilterSheet}
        onClose={() => setShowFilterSheet(false)}
        budget={selectedBudget}
        durationBand={durationBand}
        minRating={minRating}
        onApply={handleApplySheetFilters}
        onReset={handleResetFilters}
      />

      {/* Floating Compare Tray + Side-by-Side Comparison Modal */}
      <ComparePackagesModal
        selectedPackages={comparedPackages}
        isOpen={isCompareModalOpen}
        onOpen={() => setIsCompareModalOpen(true)}
        onClose={() => setIsCompareModalOpen(false)}
        onRemovePackage={(id) => {
          setCompareIds((prev) => {
            const next = prev.filter((item) => item !== id)
            if (next.length < 2) setIsCompareModalOpen(false)
            return next
          })
        }}
        onClearAll={() => {
          setCompareIds([])
          setIsCompareModalOpen(false)
        }}
      />
    </div>
  )
}

export default function PackagesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <PackagesContent />
    </Suspense>
  )
}
