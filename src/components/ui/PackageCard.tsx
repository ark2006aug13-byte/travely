"use client"

import React from "react"
import Link from "next/link"
import { Heart, Info, Star } from "lucide-react"
import { useWishlist } from "@/context/CartWishlistContext"
import { cn } from "@/lib/utils"

export interface PackageCardProps {
  id: string
  title: string
  slug: string
  destination: string
  image: string
  price: number
  originalPrice?: number
  durationDays?: number
  durationLabel?: string
  subtitle?: string
  badge?: string
  rating?: number
  reviewsCount?: number
  variant?: "carousel" | "grid"
  className?: string
}

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80"

function formatReviewCount(count: number): string {
  if (count >= 1000) {
    const k = count / 1000
    return `${Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1).replace(/\.0$/, "")}k`
  }
  return String(count)
}

/**
 * Reusable mobile-first Rule-of-3 PackageCard component.
 * Displays 1 badge + heart wishlist toggle on media, 2-line title + 1-line highlights,
 * rating, clean discount pricing, and clickable "Lock @ ₹999" modal trigger.
 */
export function PackageCard({
  id,
  title,
  slug,
  destination,
  image,
  price,
  originalPrice,
  durationDays = 3,
  durationLabel,
  subtitle,
  badge,
  rating = 4.8,
  reviewsCount,
  variant = "grid",
  className,
}: PackageCardProps) {
  const { toggleWishlist, isWishlisted } = useWishlist()
  const isSaved = isWishlisted(id)

  const computedDurationLabel =
    durationLabel || `${durationDays}D / ${Math.max(1, durationDays - 1)}N`
  const displayBadge = badge || `⚡ ${computedDurationLabel}`
  const displaySubtitle = subtitle
    ? `${destination} • ${subtitle}`
    : `${destination} • ${computedDurationLabel}`

  const numericPrice = Number(price) || 0
  const numericOriginal = originalPrice ? Number(originalPrice) : 0
  const hasDiscount = numericOriginal > numericPrice && numericPrice > 0
  const discountPercent = hasDiscount
    ? Math.round(((numericOriginal - numericPrice) / numericOriginal) * 100)
    : 0

  const handleToggleWishlist = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    toggleWishlist({
      id,
      title,
      slug,
      image: image || FALLBACK_IMAGE,
      location: destination,
      destination,
      duration: computedDurationLabel,
      durationDays,
      price: numericPrice,
      pricePerPerson: numericPrice,
      originalPrice: hasDiscount ? numericOriginal : undefined,
      avgRating: rating,
    })
  }

  const handleLockPriceClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.stopPropagation()
    window.dispatchEvent(
      new CustomEvent("open-lock-price-modal", {
        detail: {
          title,
          slug,
          price: numericPrice,
        },
      })
    )
  }

  return (
    <Link
      href={`/packages/${slug}`}
      className={cn(
        variant === "carousel"
          ? "w-[calc(50%-6px)] min-w-[165px] shrink-0 snap-start rounded-2xl"
          : "w-full rounded-[20px]",
        "group border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md bg-white dark:bg-slate-900 overflow-hidden transition-all duration-300 flex flex-col justify-between",
        className
      )}
    >
      {/* Media Header */}
      <div
        className={cn(
          "relative w-full overflow-hidden bg-slate-100 dark:bg-slate-800",
          variant === "carousel" ? "aspect-[4/3]" : "aspect-[16/10]"
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- Package images from DB/API can come from varied external hosts and rely on onError fallback */}
        <img
          src={image || FALLBACK_IMAGE}
          alt={title}
          loading="lazy"
          decoding="async"
          onError={(e) => {
            if (e.currentTarget.src !== FALLBACK_IMAGE) {
              e.currentTarget.src = FALLBACK_IMAGE
            }
          }}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {/* Single Floating Top-Left Badge */}
        <span
          className={cn(
            "absolute bg-black/60 backdrop-blur-md text-white text-[10px] font-semibold rounded-full z-10 max-w-[70%] truncate",
            variant === "carousel" ? "top-2 left-2 px-2 py-0.5" : "top-3 left-3 px-2.5 py-1"
          )}
        >
          {displayBadge}
        </span>

        {/* Floating Top-Right Wishlist Heart Toggle */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={isSaved}
          className={cn(
            "absolute bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-full text-slate-700 dark:text-slate-200 active:scale-90 transition z-10 cursor-pointer shadow-xs",
            variant === "carousel" ? "top-2 right-2 p-1.5" : "top-2.5 right-2.5 p-2",
            isSaved && "bg-white dark:bg-slate-900 text-rose-500 ring-2 ring-rose-500/20"
          )}
        >
          <Heart
            className={cn(
              "transition-transform duration-200",
              variant === "carousel" ? "w-3.5 h-3.5" : "w-4 h-4",
              isSaved ? "fill-rose-500 text-rose-500 scale-110" : "scale-100"
            )}
          />
        </button>
      </div>

      {/* Card Body & Footer */}
      <div
        className={cn(
          "flex flex-col justify-between flex-1",
          variant === "carousel" ? "p-2.5 sm:p-3.5" : "p-3.5 sm:p-4"
        )}
      >
        <div>
          <h3
            className={cn(
              "font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors",
              variant === "carousel" ? "text-xs sm:text-sm min-h-[2.1rem]" : "text-sm"
            )}
          >
            {title}
          </h3>
          <p
            className={cn(
              "text-slate-500 dark:text-slate-400 truncate mt-0.5",
              variant === "carousel" ? "text-[11px] sm:text-xs" : "text-xs"
            )}
          >
            {displaySubtitle}
          </p>
        </div>

        {/* Footer & Pricing */}
        <div
          className={cn(
            "border-t border-slate-100 dark:border-slate-800",
            variant === "carousel" ? "mt-1.5 pt-1.5" : "mt-3 pt-2.5"
          )}
        >
          <div
            className={cn(
              "flex items-center gap-1 text-slate-700 dark:text-slate-300 font-semibold",
              variant === "carousel" ? "text-[11px]" : "text-xs mb-1"
            )}
          >
            <Star
              className={cn(
                "fill-amber-400 text-amber-400 shrink-0",
                variant === "carousel" ? "w-3 h-3" : "w-3.5 h-3.5"
              )}
            />
            <span>{Number(rating || 4.8).toFixed(1)}</span>
            {typeof reviewsCount === "number" && reviewsCount > 0 && (
              <span className="text-slate-400 dark:text-slate-500 font-normal">
                ({formatReviewCount(reviewsCount)})
              </span>
            )}
          </div>

          <div
            className={cn(
              "flex items-baseline flex-wrap",
              variant === "carousel" ? "gap-x-1 gap-y-0.5 mt-1" : "gap-1.5"
            )}
          >
            <span
              className={cn(
                "font-bold text-slate-900 dark:text-white tracking-tight",
                variant === "carousel" ? "text-sm sm:text-base" : "text-base"
              )}
            >
              ₹{Math.round(numericPrice).toLocaleString("en-IN")}
            </span>
            {hasDiscount && (
              <>
                <span
                  className={cn(
                    "text-slate-400 dark:text-slate-500 line-through shrink-0",
                    variant === "carousel" ? "text-[10px] sm:text-[11px]" : "text-[11px]"
                  )}
                >
                  ₹{Math.round(numericOriginal).toLocaleString("en-IN")}
                </span>
                <span
                  className={cn(
                    "font-bold text-emerald-600 dark:text-emerald-400 shrink-0",
                    variant === "carousel" ? "text-[10px] sm:text-[11px]" : "text-[11px]"
                  )}
                >
                  {discountPercent}% OFF
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={handleLockPriceClick}
            aria-label={`Lock price at ₹999 for ${title}`}
            className={cn(
              "inline-flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400 bg-blue-50/80 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 rounded-full transition active:scale-95 cursor-pointer w-fit",
              variant === "carousel"
                ? "text-[10px] px-2 py-0.5 mt-1.5"
                : "text-[11px] px-2.5 py-1 mt-2"
            )}
          >
            <span>Lock @ ₹999</span>
            <Info className="w-3 h-3 shrink-0" />
          </button>
        </div>
      </div>
    </Link>
  )
}

export default PackageCard
