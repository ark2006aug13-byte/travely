import React from "react"

export function formatINR(amount: number | string | null | undefined): string {
  if (amount === null || amount === undefined || isNaN(Number(amount))) {
    return "₹0"
  }
  return `₹${Math.round(Number(amount)).toLocaleString("en-IN")}`
}

export interface PriceDisplayProps {
  price: number | string
  originalPrice?: number | string | null
  showSavings?: boolean
  showPerPerson?: boolean
  perPersonLabel?: string
  size?: "xs" | "sm" | "md" | "lg" | "xl"
  className?: string
  compactBadge?: boolean
  stacked?: boolean
}

export default function PriceDisplay({
  price,
  originalPrice,
  showSavings = true,
  showPerPerson = false,
  perPersonLabel = "/ person",
  size = "md",
  className = "",
  compactBadge = false,
  stacked = false,
}: PriceDisplayProps) {
  const currentNum = Math.max(0, Number(price) || 0)
  
  // If originalPrice is not passed or <= price, calculate standard 15-25% baseline for promotional value
  const originalNum = originalPrice
    ? Math.max(0, Number(originalPrice))
    : Math.round(currentNum * 1.22)

  const savings = Math.max(0, originalNum - currentNum)
  const savingsPercent = originalNum > 0 ? Math.round((savings / originalNum) * 100) : 0
  const hasDiscount = savings > 0 && originalNum > currentNum

  // Typography sizing configurations
  const sizeConfig = {
    xs: {
      deal: "text-xs font-black",
      original: "text-[10px]",
      badge: "text-[9px] px-1 py-0.2",
      perPerson: "text-[9px]",
    },
    sm: {
      deal: "text-sm font-extrabold",
      original: "text-xs",
      badge: "text-[10px] px-1.5 py-0.5",
      perPerson: "text-[10px]",
    },
    md: {
      deal: "text-base sm:text-lg font-black",
      original: "text-xs sm:text-sm",
      badge: "text-[11px] px-2 py-0.5",
      perPerson: "text-xs",
    },
    lg: {
      deal: "text-xl sm:text-2xl font-black",
      original: "text-sm sm:text-base",
      badge: "text-xs px-2.5 py-0.5 font-bold",
      perPerson: "text-xs font-medium",
    },
    xl: {
      deal: "text-2xl sm:text-3xl lg:text-4xl font-black",
      original: "text-base sm:text-lg",
      badge: "text-xs sm:text-sm px-3 py-1 font-bold",
      perPerson: "text-xs sm:text-sm font-medium",
    },
  }

  const currentSize = sizeConfig[size]

  return (
    <div
      className={`flex ${stacked ? "flex-col items-start gap-1" : "flex-wrap items-baseline gap-x-2 gap-y-1"} ${className}`}
      aria-label={`Price: ${formatINR(currentNum)}${hasDiscount ? `, original price ${formatINR(originalNum)}, you save ${formatINR(savings)} (${savingsPercent}%)` : ""}`}
    >
      {/* Deal Price */}
      <div className="flex items-baseline gap-1">
        <span className={`${currentSize.deal} text-slate-900 dark:text-white tracking-tight`}>
          {formatINR(currentNum)}
        </span>
        {showPerPerson && (
          <span className={`${currentSize.perPerson} text-slate-500 dark:text-slate-400 font-medium`}>
            {perPersonLabel}
          </span>
        )}
      </div>

      {/* Original Strikethrough Price */}
      {hasDiscount && (
        <span className={`${currentSize.original} text-slate-400 dark:text-slate-500 line-through select-none`}>
          {formatINR(originalNum)}
        </span>
      )}

      {/* Green Savings Badge */}
      {showSavings && hasDiscount && (
        <span
          className={`inline-flex items-center rounded-md font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/50 ${currentSize.badge}`}
        >
          {compactBadge ? `${savingsPercent}% OFF` : `Save ${formatINR(savings)} (${savingsPercent}%)`}
        </span>
      )}
    </div>
  )
}
