"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, MapPin, Scale, X } from "lucide-react"
import {
  type CatalogPackage,
  MICRO_INCLUSIONS_TEXT,
  computePackagePricing,
  formatDurationBadge,
  formatSocialProof,
  getPackageHighlight,
  normalizePackageTitle,
} from "@/lib/packageDisplay"
import { cn } from "@/lib/utils"

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80"

export interface ComparePackagesModalProps {
  selectedPackages: CatalogPackage[]
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
  onRemovePackage: (id: string) => void
  onClearAll: () => void
}

/**
 * Renders a floating comparison bar above mobile bottom navigation when 1-2 packages
 * are selected, and an accessible side-by-side comparison modal when 2 packages are compared.
 */
export function ComparePackagesModal({
  selectedPackages,
  isOpen,
  onOpen,
  onClose,
  onRemovePackage,
  onClearAll,
}: ComparePackagesModalProps) {
  const [hintVisible, setHintVisible] = useState(false)
  const canCompare = selectedPackages.length === 2
  const isModalVisible = isOpen && canCompare

  useEffect(() => {
    if (!hintVisible) return
    const timer = setTimeout(() => setHintVisible(false), 2200)
    return () => clearTimeout(timer)
  }, [hintVisible])

  useEffect(() => {
    if (!isModalVisible) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [isModalVisible, onClose])

  if (selectedPackages.length === 0) return null

  const comparisonSummary = selectedPackages
    .map((pkg) => pkg.destination || normalizePackageTitle(pkg.title))
    .join(" vs ")

  const handleCompareClick = () => {
    if (canCompare) {
      setHintVisible(false)
      onOpen()
    } else {
      setHintVisible(true)
    }
  }

  const pkgA = selectedPackages[0]
  const pkgB = selectedPackages[1]

  const detailsA = pkgA
    ? {
        pkg: pkgA,
        title: normalizePackageTitle(pkgA.title),
        duration: formatDurationBadge(pkgA.durationDays),
        pricing: computePackagePricing(
          pkgA.pricePerPerson,
          pkgA.durationDays,
          pkgA.originalPrice
        ),
        social: formatSocialProof(pkgA.avgRating, pkgA.totalReviews),
        highlight: getPackageHighlight(pkgA),
        image: pkgA.images?.[0]?.trim() || FALLBACK_IMAGE,
      }
    : null

  const detailsB = pkgB
    ? {
        pkg: pkgB,
        title: normalizePackageTitle(pkgB.title),
        duration: formatDurationBadge(pkgB.durationDays),
        pricing: computePackagePricing(
          pkgB.pricePerPerson,
          pkgB.durationDays,
          pkgB.originalPrice
        ),
        social: formatSocialProof(pkgB.avgRating, pkgB.totalReviews),
        highlight: getPackageHighlight(pkgB),
        image: pkgB.images?.[0]?.trim() || FALLBACK_IMAGE,
      }
    : null

  const lowerPerDay =
    detailsA && detailsB
      ? detailsA.pricing.perDayPrice < detailsB.pricing.perDayPrice
        ? "A"
        : detailsB.pricing.perDayPrice < detailsA.pricing.perDayPrice
          ? "B"
          : null
      : null

  return (
    <>
      {/* Floating Comparison Bar */}
      <div
        role="region"
        aria-label="Package comparison tray"
        className="fixed bottom-20 mb-[env(safe-area-inset-bottom)] md:bottom-6 md:mb-0 inset-x-4 md:max-w-md md:mx-auto bg-slate-900 text-white rounded-xl px-4 py-2.5 shadow-xl border border-slate-700/70 flex items-center justify-between gap-3 z-40"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <Scale className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            <p className="text-[11px] font-bold text-white leading-tight truncate">
              {selectedPackages.length} selected for compare
            </p>
          </div>
          <p className="text-[10px] text-slate-300 truncate mt-0.5">
            {selectedPackages.length === 1 && hintVisible
              ? "Select 1 more package to compare side-by-side"
              : selectedPackages.length === 1
                ? `${comparisonSummary} • Select 1 more`
                : comparisonSummary}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCompareClick}
            title={
              canCompare
                ? "Open side-by-side comparison"
                : "Select 1 more package to compare"
            }
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-bold transition active:scale-95 cursor-pointer whitespace-nowrap",
              canCompare
                ? "bg-blue-600 hover:bg-blue-500 text-white shadow-sm"
                : "bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"
            )}
          >
            {canCompare ? "Compare (2/2)" : "Compare (1/2)"}
          </button>

          <button
            type="button"
            onClick={onClearAll}
            aria-label="Clear selected packages"
            title="Clear compare list"
            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Side-by-Side Comparison Modal */}
      {isModalVisible && detailsA && detailsB && (
        <div
          role="presentation"
          onClick={onClose}
          className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-xs p-0 sm:p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="compare-packages-modal-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 shadow-2xl max-h-[88vh] flex flex-col overflow-hidden"
          >
            {/* Mobile drag handle */}
            <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mt-2.5 sm:hidden shrink-0" />

            {/* Modal Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Scale className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="compare-packages-modal-title"
                    className="text-base font-bold text-slate-900 dark:text-white truncate"
                  >
                    Compare Packages
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    Side-by-side price, itinerary highlights &amp; inclusions
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll()
                    onClose()
                  }}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close package comparison"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Comparison Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-3.5">
              {/* Top Package Identity Cards */}
              <div className="grid grid-cols-2 gap-3">
                {[detailsA, detailsB].map((item) => (
                  <div
                    key={item.pkg.id}
                    className="relative rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-2.5 flex flex-col"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onRemovePackage(item.pkg.id)
                        onClose()
                      }}
                      aria-label={`Remove ${item.title} from comparison`}
                      className="absolute top-3.5 right-3.5 z-10 w-6 h-6 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>

                    <div className="aspect-[4/3] w-full rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-700">
                      {/* eslint-disable-next-line @next/next/no-img-element -- Package URLs from DB/API may point to varied external hosts and rely on onError fallback */}
                      <img
                        src={item.image}
                        alt={item.title}
                        onError={(e) => {
                          if (!e.currentTarget.dataset.fallback) {
                            e.currentTarget.dataset.fallback = "1"
                            e.currentTarget.src = FALLBACK_IMAGE
                          }
                        }}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 mt-2 min-h-[2.1rem]">
                      {item.title}
                    </h3>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1 truncate">
                      <MapPin className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="truncate">
                        {item.pkg.destination}
                        {item.pkg.country ? `, ${item.pkg.country}` : ""}
                      </span>
                    </p>
                  </div>
                ))}
              </div>

              {/* Structured Comparison Rows */}
              <div className="rounded-xl border border-slate-100 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden bg-white dark:bg-slate-900">
                {/* Price Row */}
                <div className="p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
                    Package Price
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[detailsA, detailsB].map((item) => (
                      <div key={item.pkg.id} className="space-y-0.5">
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                            ₹{item.pricing.price.toLocaleString("en-IN")}
                          </span>
                          {item.pricing.originalPrice > item.pricing.price && (
                            <span className="text-[10px] text-slate-400 line-through">
                              ₹{item.pricing.originalPrice.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                        {item.pricing.discountPercent > 0 && (
                          <span className="inline-block text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                            {item.pricing.discountPercent}% OFF
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Per-Day Cost Row */}
                <div className="p-3 bg-slate-50/50 dark:bg-slate-800/20">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
                    Per-Day Cost
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { item: detailsA, isBest: lowerPerDay === "A" },
                      { item: detailsB, isBest: lowerPerDay === "B" },
                    ].map(({ item, isBest }) => (
                      <div key={item.pkg.id} className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={cn(
                            "text-xs font-bold",
                            isBest
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-slate-800 dark:text-slate-200"
                          )}
                        >
                          {item.pricing.perDayText}
                        </span>
                        {isBest && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800">
                            Best Value
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Duration Row */}
                <div className="p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
                    Duration
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[detailsA, detailsB].map((item) => (
                      <span
                        key={item.pkg.id}
                        className="text-xs font-semibold text-slate-800 dark:text-slate-200"
                      >
                        ⚡ {item.duration}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Rating / Social Proof Row */}
                <div className="p-3 bg-slate-50/50 dark:bg-slate-800/20">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
                    Traveler Rating
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[detailsA, detailsB].map((item) => (
                      <div key={item.pkg.id}>
                        {item.social.isNewLaunch ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 px-1.5 py-0.5 rounded-md">
                            {item.social.badgeText}
                          </span>
                        ) : (
                          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
                            <span aria-hidden="true">⭐</span>
                            <span>{item.social.ratingText}</span>
                            <span className="text-slate-400 font-normal">
                              ({item.social.reviewsText})
                            </span>
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Highlights Row */}
                <div className="p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
                    Highlights
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[detailsA, detailsB].map((item) => (
                      <p
                        key={item.pkg.id}
                        className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug"
                      >
                        {item.highlight}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Inclusions Row */}
                <div className="p-3 bg-slate-50/50 dark:bg-slate-800/20">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
                    Inclusions
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    {[detailsA, detailsB].map((item) => {
                      const customInclusions =
                        item.pkg.inclusions?.filter(Boolean).slice(0, 3) ?? []
                      return (
                        <div key={item.pkg.id} className="space-y-1">
                          <span className="inline-block text-[10px] text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                            {MICRO_INCLUSIONS_TEXT}
                          </span>
                          {customInclusions.length > 0 && (
                            <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                              {customInclusions.join(" • ")}
                            </p>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer: Direct Book Now CTAs */}
            <div className="p-4 sm:px-5 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-2 gap-3 shrink-0">
              {[detailsA, detailsB].map((item) => (
                <Link
                  key={item.pkg.id}
                  href={`/packages/${item.pkg.slug}`}
                  onClick={onClose}
                  className="min-h-[42px] px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98]"
                >
                  <span>Book Now</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default ComparePackagesModal
