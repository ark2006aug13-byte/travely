"use client"

import React, { useMemo } from "react"
import { cn } from "@/lib/utils"
import {
  computePackagePricing,
  type PackageDetailInput,
  type PackageDetailPricing,
} from "@/lib/packageDetailData"

export interface PackageStickyBookingBarProps {
  pkg: PackageDetailInput
  pricing?: PackageDetailPricing
  onOpenQuote: () => void
  onBookNow?: () => void
  className?: string
}

export function PackageStickyBookingBar({
  pkg,
  pricing: pricingProp,
  onOpenQuote,
  onBookNow,
  className,
}: PackageStickyBookingBarProps) {
  const pricing = useMemo(
    () =>
      pricingProp ??
      computePackagePricing(pkg.pricePerPerson, pkg.originalPrice),
    [pricingProp, pkg.pricePerPerson, pkg.originalPrice]
  )

  const handleBookNowClick = () => {
    if (onBookNow) {
      onBookNow()
      return
    }
    const target = document.getElementById("booking-customizer")
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  return (
    <div
      role="region"
      aria-label="Quick booking bar"
      className={cn(
        "fixed bottom-0 inset-x-0 max-w-[430px] mx-auto bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-4 py-3 z-50 flex items-center justify-between gap-3 pb-safe lg:hidden shadow-[0_-8px_24px_rgba(15,23,42,0.08)] dark:shadow-[0_-8px_24px_rgba(0,0,0,0.4)]",
        className
      )}
    >
      {/* Left: Per-person deal price + original strikethrough + emerald savings */}
      <div className="min-w-0">
        <div className="flex items-baseline flex-wrap">
          <span className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight leading-none">
            ₹{pricing.currentPrice.toLocaleString("en-IN")}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-1 whitespace-nowrap">
            / person
          </span>
        </div>

        {pricing.savings > 0 && (
          <div className="flex items-center flex-wrap mt-0.5">
            <span className="text-[11px] text-slate-400 line-through tabular-nums">
              ₹{pricing.originalPrice.toLocaleString("en-IN")}
            </span>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 ml-1.5 whitespace-nowrap tabular-nums">
              Save ₹{pricing.savings.toLocaleString("en-IN")}
            </span>
          </div>
        )}
      </div>

      {/* Right: Single Get Quote + Book Now action cluster */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenQuote}
          className="border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 font-bold text-xs px-3.5 py-2.5 rounded-xl whitespace-nowrap cursor-pointer min-h-[42px] transition active:scale-[0.98]"
        >
          Get Quote
        </button>

        <button
          type="button"
          onClick={handleBookNowClick}
          className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md shadow-blue-600/20 whitespace-nowrap cursor-pointer min-h-[42px] transition active:scale-[0.98]"
        >
          Book Now
        </button>
      </div>
    </div>
  )
}

export default PackageStickyBookingBar
