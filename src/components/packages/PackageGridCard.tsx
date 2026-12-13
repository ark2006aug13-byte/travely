"use client"

import React from "react"
import Link from "next/link"
import { Heart } from "lucide-react"
import { useWishlist } from "@/context/WishlistContext"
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

export interface PackageGridCardProps<T extends CatalogPackage = CatalogPackage> {
  pkg: T
  isCompared: boolean
  compareDisabled?: boolean
  onToggleCompare: (pkg: T) => void
  className?: string
}

/**
 * High-converting mobile-first 2-column package grid card.
 * Features duration & compare overlay pills, wishlist toggle, normalized title,
 * authentic highlights, micro-inclusions strip, social proof badge, per-day anchoring,
 * and interactive ₹999 price-lock modal trigger.
 */
export function PackageGridCard<T extends CatalogPackage = CatalogPackage>({
  pkg,
  isCompared,
  compareDisabled = false,
  onToggleCompare,
  className,
}: PackageGridCardProps<T>) {
  const { toggleWishlist, isWishlisted } = useWishlist()
  const isSaved = isWishlisted(pkg.id)

  const normalizedTitle = normalizePackageTitle(pkg.title)
  const highlight = getPackageHighlight(pkg)
  const durationLabel = formatDurationBadge(pkg.durationDays)
  const socialProof = formatSocialProof(pkg.avgRating, pkg.totalReviews)
  const pricing = computePackagePricing(
    pkg.pricePerPerson,
    pkg.durationDays,
    pkg.originalPrice
  )
  const imageSrc = pkg.images?.[0]?.trim() || FALLBACK_IMAGE
  const packageHref = `/packages/${pkg.slug}`

  const handleToggleWishlist = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    toggleWishlist({
      id: pkg.id,
      title: normalizedTitle,
      slug: pkg.slug,
      image: imageSrc,
      location: pkg.destination,
      destination: pkg.destination,
      duration: durationLabel,
      durationDays: pkg.durationDays,
      price: pricing.price,
      pricePerPerson: pricing.price,
      originalPrice:
        pricing.originalPrice > pricing.price
          ? pricing.originalPrice
          : undefined,
      avgRating: Number(pkg.avgRating) || 4.8,
    })
  }

  const handleToggleCompare = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    onToggleCompare(pkg)
  }

  const handleLockPriceClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    window.dispatchEvent(
      new CustomEvent("open-lock-price-modal", {
        detail: {
          title: normalizedTitle,
          slug: pkg.slug,
          price: pricing.price,
        },
      })
    )
  }

  return (
    <article
      className={cn(
        "group bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md overflow-hidden flex flex-col justify-between transition-shadow duration-200",
        isCompared && "ring-2 ring-blue-600/80 border-blue-200 dark:border-blue-800",
        className
      )}
    >
      {/* Media Header */}
      <div className="aspect-[4/3] relative overflow-hidden bg-slate-100 dark:bg-slate-800">
        <Link
          href={packageHref}
          aria-label={`View ${normalizedTitle}`}
          className="block w-full h-full"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- Package URLs from DB/API may point to varied external hosts and rely on onError fallback */}
          <img
            src={imageSrc}
            alt={normalizedTitle}
            loading="lazy"
            decoding="async"
            onError={(e) => {
              if (!e.currentTarget.dataset.fallback) {
                e.currentTarget.dataset.fallback = "1"
                e.currentTarget.src = FALLBACK_IMAGE
              }
            }}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </Link>

        {/* Top-Left Duration Pill */}
        <span className="pointer-events-none absolute top-2 left-2 z-10 bg-black/65 backdrop-blur-md text-white text-[10px] font-semibold px-2 py-0.5 rounded-full max-w-[70%] truncate">
          ⚡ {durationLabel}
        </span>

        {/* Top-Right Wishlist Heart Toggle */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={isSaved}
          className={cn(
            "absolute top-2 right-2 z-10 p-1.5 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md rounded-full shadow-xs transition active:scale-90 cursor-pointer",
            isSaved
              ? "bg-white dark:bg-slate-900 text-red-500 ring-2 ring-red-500/20"
              : "text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-900"
          )}
        >
          <Heart
            className={cn(
              "w-3.5 h-3.5 transition-transform duration-200",
              isSaved ? "fill-red-500 text-red-500 scale-110" : "scale-100"
            )}
          />
        </button>

        {/* Bottom-Left Compare Toggle Pill */}
        <button
          type="button"
          onClick={handleToggleCompare}
          aria-pressed={isCompared}
          aria-label={
            isCompared
              ? `Remove ${normalizedTitle} from compare`
              : `Add ${normalizedTitle} to compare`
          }
          title={
            compareDisabled && !isCompared
              ? "Up to 2 packages can be compared"
              : isCompared
                ? "Selected for compare"
                : "Add to compare"
          }
          className={cn(
            "absolute bottom-2 left-2 z-10 text-[9px] font-medium px-2 py-0.5 rounded-full backdrop-blur-md transition active:scale-95 cursor-pointer",
            isCompared
              ? "bg-blue-600 text-white font-semibold shadow-sm"
              : "bg-black/55 hover:bg-black/75 text-white",
            compareDisabled && !isCompared && "opacity-75"
          )}
        >
          {isCompared ? "✓ Added" : "+ Compare"}
        </button>
      </div>

      {/* Card Body */}
      <div className="p-2.5 flex-1 flex flex-col justify-between">
        <Link href={packageHref} className="block min-w-0">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 min-h-[2.1rem] group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
            {normalizedTitle}
          </h3>

          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {highlight}
          </p>

          <div className="text-[9px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 rounded mt-1.5 truncate">
            {MICRO_INCLUSIONS_TEXT}
          </div>

          {socialProof.isNewLaunch ? (
            <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 px-1.5 py-0.5 rounded-md mt-1.5 w-fit">
              {socialProof.badgeText}
            </div>
          ) : (
            <div className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 mt-1.5 flex items-center gap-1">
              <span aria-hidden="true">⭐</span>
              <span>{socialProof.ratingText}</span>
              <span className="text-slate-400 dark:text-slate-500 font-normal">
                ({socialProof.reviewsText})
              </span>
            </div>
          )}
        </Link>

        {/* Pricing + Per-Day Anchoring + Price Lock CTA */}
        <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
          <Link href={packageHref} className="block">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-sm font-bold text-slate-900 dark:text-white tracking-tight">
                ₹{pricing.price.toLocaleString("en-IN")}
              </span>
              {pricing.originalPrice > pricing.price && (
                <span className="text-[10px] text-slate-400 dark:text-slate-500 line-through">
                  ₹{pricing.originalPrice.toLocaleString("en-IN")}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
              <span className="text-[10px] text-slate-500 dark:text-slate-400">
                {pricing.perDayText}
              </span>
              {pricing.discountPercent > 0 && (
                <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  {pricing.discountPercent}% OFF
                </span>
              )}
            </div>
          </Link>

          <button
            type="button"
            onClick={handleLockPriceClick}
            aria-label={`Lock price at ₹999 for ${normalizedTitle}`}
            className="mt-1.5 text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 border border-blue-100 dark:border-blue-900 px-2 py-0.5 rounded-md w-fit cursor-pointer transition active:scale-95"
          >
            Lock @ ₹999 ⓘ
          </button>
        </div>
      </div>
    </article>
  )
}

export default PackageGridCard
