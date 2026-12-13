"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ArrowLeft, Check, Heart, Share2 } from "lucide-react"
import { useWishlist } from "@/context/WishlistContext"
import {
  SECTION_IDS,
  type PackageDetailInput,
  type SectionJumpId,
  computePackagePricing,
  getDurationNightsDays,
  getPackageGalleryImages,
  getPackageReviewsData,
  getQuickSpecs,
  normalizePackageTitle,
} from "@/lib/packageDetailData"
import { cn } from "@/lib/utils"

const OBSERVED_SECTION_IDS: readonly SectionJumpId[] = [
  SECTION_IDS.overview,
  SECTION_IDS.itinerary,
  SECTION_IDS.stays,
  SECTION_IDS.inclusions,
  SECTION_IDS.reviews,
]

export interface PackageDetailHeroProps {
  pkg: PackageDetailInput
  onOpenLightbox?: (initialIndex?: number) => void
  activeSection?: SectionJumpId
  onSectionChange?: (section: SectionJumpId) => void
  className?: string
}

/**
 * Mobile-first hero shell for `/packages/[slug]`.
 * Includes compact back/breadcrumb bar, edge-to-edge rounded hero card with floating
 * actions and non-overlapping photo count trigger, social proof & urgency row,
 * 3x2 quick specs strip, and sticky section jump-tabs below the global Navbar.
 */
export function PackageDetailHero({
  pkg,
  onOpenLightbox,
  activeSection,
  onSectionChange,
  className,
}: PackageDetailHeroProps) {
  const { toggleWishlist, isWishlisted } = useWishlist()
  const isSaved = isWishlisted(pkg.id)

  const displayTitle = normalizePackageTitle(pkg.title)
  const gallery = getPackageGalleryImages(pkg)
  const duration = getDurationNightsDays(pkg)
  const quickSpecs = getQuickSpecs(pkg)
  const reviewsData = getPackageReviewsData(pkg)
  const pricing = computePackagePricing(pkg.pricePerPerson, pkg.originalPrice)

  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null)
  const [shareCopied, setShareCopied] = useState(false)
  const [internalActiveTab, setInternalActiveTab] = useState<SectionJumpId>(
    SECTION_IDS.overview
  )

  const currentTab = activeSection ?? internalActiveTab

  const jumpTabsContainerRef = useRef<HTMLDivElement>(null)
  const tabButtonRefs = useRef<Partial<Record<SectionJumpId, HTMLButtonElement | null>>>({})
  const programmaticScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const shareResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const isProgrammaticScrollRef = useRef(false)

  const coverSrc =
    failedCoverUrl === gallery.coverImage ? gallery.fallbackImage : gallery.coverImage

  const scrollTabIntoHorizontalView = useCallback((tabId: SectionJumpId) => {
    const container = jumpTabsContainerRef.current
    const button = tabButtonRefs.current[tabId]
    if (!container || !button) return
    const targetLeft =
      button.offsetLeft - container.clientWidth / 2 + button.clientWidth / 2
    container.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" })
  }, [])

  const updateActiveTab = useCallback(
    (tabId: SectionJumpId) => {
      if (activeSection === undefined) {
        setInternalActiveTab(tabId)
      }
      onSectionChange?.(tabId)
      scrollTabIntoHorizontalView(tabId)
    },
    [activeSection, onSectionChange, scrollTabIntoHorizontalView]
  )

  const handleJumpToSection = (tabId: SectionJumpId) => {
    isProgrammaticScrollRef.current = true
    if (programmaticScrollTimerRef.current) {
      clearTimeout(programmaticScrollTimerRef.current)
    }
    updateActiveTab(tabId)

    const target = document.getElementById(tabId)
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" })
    }

    programmaticScrollTimerRef.current = setTimeout(() => {
      isProgrammaticScrollRef.current = false
    }, 750)
  }

  useEffect(() => {
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (isProgrammaticScrollRef.current) return
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)

        const topEntry = visible[0]
        const id = topEntry?.target?.id as SectionJumpId | undefined
        if (id && OBSERVED_SECTION_IDS.includes(id)) {
          if (activeSection === undefined) {
            setInternalActiveTab(id)
          }
          onSectionChange?.(id)
          scrollTabIntoHorizontalView(id)
        }
      },
      {
        rootMargin: "-130px 0px -55% 0px",
        threshold: 0.05,
      }
    )

    OBSERVED_SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })

    return () => {
      observer.disconnect()
    }
  }, [activeSection, onSectionChange, pkg.id, scrollTabIntoHorizontalView])

  useEffect(() => {
    return () => {
      if (programmaticScrollTimerRef.current) {
        clearTimeout(programmaticScrollTimerRef.current)
      }
      if (shareResetTimerRef.current) {
        clearTimeout(shareResetTimerRef.current)
      }
    }
  }, [])

  const handleToggleWishlist = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    toggleWishlist({
      id: pkg.id,
      title: displayTitle,
      slug: pkg.slug,
      image: gallery.coverImage,
      location: pkg.destination,
      destination: pkg.destination,
      duration: duration.shortLabel,
      durationDays: duration.days,
      price: pricing.currentPrice,
      pricePerPerson: pricing.currentPrice,
      originalPrice:
        pricing.originalPrice > pricing.currentPrice ? pricing.originalPrice : undefined,
      avgRating: reviewsData.avgRating,
    })
  }

  const showCopiedFeedback = () => {
    setShareCopied(true)
    if (shareResetTimerRef.current) clearTimeout(shareResetTimerRef.current)
    shareResetTimerRef.current = setTimeout(() => {
      setShareCopied(false)
    }, 2000)
  }

  const handleShare = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()

    const shareUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/packages/${pkg.slug}`
        : `/packages/${pkg.slug}`

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: displayTitle,
          text: `Check out ${displayTitle} in ${pkg.destination}, ${pkg.country}`,
          url: shareUrl,
        })
        return
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return
        }
      }
    }

    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl)
        showCopiedFeedback()
      } catch {
        // Ignore clipboard permission errors cleanly
      }
    }
  }

  const dbUrgencySpots = (pkg.availableDates ?? [])
    .filter((d) => d.isAvailable && d.spotsLeft > 0)
    .reduce<number | null>(
      (min, d) => (min === null ? d.spotsLeft : Math.min(min, d.spotsLeft)),
      null
    )
  const urgencySpots =
    dbUrgencySpots !== null && dbUrgencySpots <= 2 ? dbUrgencySpots : 3

  const jumpTabs: Array<{ id: SectionJumpId; label: string }> = [
    { id: SECTION_IDS.overview, label: "Overview" },
    { id: SECTION_IDS.itinerary, label: `Itinerary (${duration.days}D)` },
    { id: SECTION_IDS.stays, label: "Stays" },
    { id: SECTION_IDS.inclusions, label: "Inclusions" },
    { id: SECTION_IDS.reviews, label: `Reviews (${reviewsData.totalReviews})` },
  ]

  return (
    <>
      <section className={cn("w-full", className)}>
      {/* 1. Compact Back Bar */}
      <div className="px-4 py-2.5 flex items-center justify-between gap-2 bg-white dark:bg-slate-950">
        <Link
          href="/packages"
          className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition shrink-0"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Back to Packages</span>
        </Link>

        <nav aria-label="Breadcrumb" className="min-w-0 flex-1 text-right">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate block">
            Packages / {pkg.destination}
          </span>
        </nav>
      </div>

      {/* 2. Rounded Hero Image Card */}
      <div className="mx-4 rounded-2xl overflow-hidden relative aspect-[16/11] lg:aspect-[21/9] lg:max-h-[460px] bg-slate-900 shadow-sm group">
        <button
          type="button"
          onClick={() => onOpenLightbox?.(0)}
          aria-label={`Open photo gallery for ${displayTitle}`}
          className="block w-full h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- Package cover photos come from varied external hosts and rely on resilient onError fallback */}
          <img
            src={coverSrc}
            alt={displayTitle}
            onError={() => setFailedCoverUrl(gallery.coverImage)}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </button>

        {/* Top-Left Bestseller Badge */}
        <span className="pointer-events-none absolute top-3 left-3 z-10 bg-amber-400 text-slate-950 text-[10px] font-extrabold tracking-wide px-2.5 py-1 rounded-full shadow-sm">
          ✨ BESTSELLER
        </span>

        {/* Top-Right Floating Quick Actions */}
        <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleWishlist}
              aria-label={isSaved ? "Remove from saved packages" : "Save package to wishlist"}
              aria-pressed={isSaved}
              className={cn(
                "w-8 h-8 rounded-full bg-black/50 backdrop-blur-md flex items-center justify-center hover:bg-black/70 transition active:scale-90 cursor-pointer",
                isSaved ? "text-amber-400 ring-1 ring-amber-400/60" : "text-white"
              )}
            >
              <Heart
                className={cn(
                  "w-4 h-4 transition-transform duration-200",
                  isSaved ? "fill-amber-400 text-amber-400 scale-110" : "text-white"
                )}
              />
            </button>

            <button
              type="button"
              onClick={handleShare}
              aria-label={shareCopied ? "Package link copied" : "Share this package"}
              className="w-8 h-8 rounded-full bg-black/50 backdrop-blur-md text-white flex items-center justify-center hover:bg-black/70 transition active:scale-90 cursor-pointer"
            >
              {shareCopied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </button>
          </div>

          {shareCopied && (
            <span
              role="status"
              aria-live="polite"
              className="bg-slate-900/90 text-white text-[10px] font-semibold px-2.5 py-0.5 rounded-full shadow-sm border border-white/15"
            >
              Link copied
            </span>
          )}
        </div>

        {/* Bottom Gradient Scrim: Title, Location & Non-overlapping Photo Pill */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/30 to-transparent p-3.5 pt-10 flex items-end justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-extrabold text-white leading-tight line-clamp-2">
              {displayTitle}
            </h1>
            <p className="text-[11px] text-slate-200 mt-1 truncate">
              📍 {pkg.destination}, {pkg.country}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onOpenLightbox?.(0)}
            aria-label={`View all ${gallery.images.length} photos`}
            className="pointer-events-auto shrink-0 bg-black/65 backdrop-blur-md border border-white/20 text-white text-[10px] font-semibold px-2.5 py-1.5 rounded-full whitespace-nowrap hover:bg-black/80 transition active:scale-95 cursor-pointer"
          >
            📷 Photos ({gallery.images.length})
          </button>
        </div>
      </div>

      {/* 3. Rating & Scarcity Strip */}
      <div className="px-4 pt-3 flex items-center justify-between gap-2 flex-wrap">
        <button
          type="button"
          onClick={() => handleJumpToSection(SECTION_IDS.reviews)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition cursor-pointer"
        >
          <span className="text-amber-400 text-sm leading-none" aria-hidden="true">
            ★
          </span>
          <span className="font-extrabold">{reviewsData.avgRating.toFixed(1)}</span>
          <span className="font-medium text-slate-600 dark:text-slate-300">
            ({reviewsData.totalReviews} verified reviews)
          </span>
        </button>

        <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 px-2.5 py-0.5 rounded-full whitespace-nowrap">
          🔥 Only {urgencySpots} {urgencySpots === 1 ? "slot" : "slots"} left this week
        </span>
      </div>

      {/* 4. 3x2 Quick Specs Grid */}
      <div className="mx-4 mt-3 bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-3 grid grid-cols-3 gap-2.5 text-center">
        {quickSpecs.map((spec) => (
          <div
            key={spec.id}
            className="flex flex-col items-center justify-start gap-0.5 min-w-0 px-0.5"
          >
            <span className="text-base leading-none" aria-hidden="true">
              {spec.emoji}
            </span>
            <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 leading-tight mt-1">
              {spec.label}
            </span>
            <span className="text-[11px] font-bold text-slate-900 dark:text-slate-100 leading-tight break-words max-w-full">
              {spec.value}
            </span>
          </div>
        ))}
      </div>

      {/* Close hero summary section so sibling Jump-Tabs remain sticky through the entire detail container */}
      </section>

      {/* 5. Sticky Section Jump-Tabs (clears global Navbar sticky height) */}
      <div
        ref={jumpTabsContainerRef}
        role="tablist"
        aria-label="Package detail sections"
        className="sticky top-[65px] md:top-16 z-30 mt-4 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar"
      >
        {jumpTabs.map((tab) => {
          const isActive = currentTab === tab.id
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabButtonRefs.current[tab.id] = el
              }}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleJumpToSection(tab.id)}
              className={cn(
                "shrink-0 px-3 py-1.5 rounded-full text-xs transition cursor-pointer active:scale-95 whitespace-nowrap",
                isActive
                  ? "bg-slate-900 dark:bg-blue-600 text-white font-semibold shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-medium"
              )}
            >
              {tab.label}
            </button>
          )
        })}
      </div>
    </>
  )
}

export default PackageDetailHero
