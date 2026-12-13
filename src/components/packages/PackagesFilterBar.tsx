"use client"

import React from "react"
import { Search, SlidersHorizontal, X } from "lucide-react"
import {
  PACKAGES_CATEGORY_TILES,
  type PackageSortOption,
} from "@/lib/packageDisplay"
import { cn } from "@/lib/utils"

export interface PackagesFilterBarProps {
  selectedCategory: string
  onCategoryChange: (category: string) => void
  searchQuery: string
  onSearchChange: (query: string) => void
  selectedBudget: number | null
  onToggleUnder15k: () => void
  isWeekendOnly: boolean
  onToggleWeekend: () => void
  onOpenFilterSheet: () => void
  activeFilterCount?: number
  hasActiveFilters?: boolean
  onResetFilters?: () => void
  totalCount: number
  loading?: boolean
  sortBy: PackageSortOption
  onSortChange: (sort: PackageSortOption) => void
  onCustomizeWithAi?: () => void
  className?: string
}

const CATEGORY_TILES = [
  ...PACKAGES_CATEGORY_TILES,
  { label: "Family", value: "FAMILY", emoji: "👨‍👩‍👧‍👦" },
  { label: "Weekend", value: "WEEKEND", emoji: "🌲" },
  { label: "International", value: "INTERNATIONAL", emoji: "✈️" },
]

const SORT_SELECTOR_OPTIONS: { label: string; value: PackageSortOption }[] = [
  { label: "Recommended", value: "recommended" },
  { label: "Price: Low to High", value: "price_asc" },
  { label: "Price: High to Low", value: "price_desc" },
  { label: "Highest Rated", value: "rating" },
]

export function PackagesFilterBar({
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  selectedBudget,
  onToggleUnder15k,
  isWeekendOnly,
  onToggleWeekend,
  onOpenFilterSheet,
  activeFilterCount = 0,
  hasActiveFilters = false,
  onResetFilters,
  totalCount,
  loading = false,
  sortBy,
  onSortChange,
  onCustomizeWithAi,
  className,
}: PackagesFilterBarProps) {
  const isUnder15kActive = selectedBudget === 15000
  const isWeekendActive =
    isWeekendOnly || selectedCategory.toLowerCase() === "weekend"
  const showFilterIndicator = activeFilterCount > 0 || hasActiveFilters

  const handleCustomizeClick = () => {
    if (onCustomizeWithAi) {
      onCustomizeWithAi()
      return
    }

    const trimmed = searchQuery.trim()
    const budgetText = selectedBudget
      ? `under ₹${selectedBudget.toLocaleString("en-IN")}`
      : undefined
    const durationText = isWeekendOnly ? "2-3 Days" : undefined

    window.dispatchEvent(
      new CustomEvent("open-travely-ai", {
        detail: {
          message: trimmed
            ? `Help me customize a travel package for ${trimmed}${budgetText ? ` ${budgetText}` : ""} with handpicked stays and activities`
            : `Help me find and customize the best travel package${budgetText ? ` ${budgetText}` : ""} for my trip`,
          destination: trimmed || undefined,
          duration: durationText,
          budget: budgetText,
          autoSubmit: true,
        },
      })
    )
  }

  return (
    <div className={cn("w-full", className)}>
      {/* 1. Unclipped Horizontal Category Strip */}
      <div
        role="tablist"
        aria-label="Package categories"
        className="flex items-center gap-3 overflow-x-auto no-scrollbar px-4 md:px-0 pt-3 pb-2"
      >
        {CATEGORY_TILES.map((cat) => {
          const selectedLower = selectedCategory.toLowerCase()
          const isActive =
            selectedLower === cat.value.toLowerCase() ||
            selectedLower === cat.label.toLowerCase() ||
            (cat.value === "CULTURAL" && selectedLower === "heritage") ||
            (cat.value === "WEEKEND" && isWeekendOnly)

          return (
            <button
              key={cat.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onCategoryChange(cat.value)}
              className="shrink-0 flex flex-col items-center gap-1.5 min-w-[64px] cursor-pointer group focus:outline-none"
            >
              <span
                className={cn(
                  "w-11 h-11 rounded-full flex items-center justify-center text-lg transition active:scale-95",
                  isActive
                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/25"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 group-hover:bg-slate-200/80 dark:group-hover:bg-slate-700"
                )}
              >
                <span aria-hidden="true">{cat.emoji}</span>
              </span>
              <span
                className={cn(
                  "text-[11px] font-semibold whitespace-nowrap transition-colors",
                  isActive
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-200"
                )}
              >
                {cat.label}
              </span>
            </button>
          )
        })}
      </div>

      {/* 2. Search + Filter Row */}
      <div className="px-4 md:px-0 pt-1 flex items-center gap-2">
        <div className="flex-1 min-w-0 bg-slate-100 dark:bg-slate-800 rounded-xl px-3.5 py-2.5 text-xs flex items-center gap-2 border border-transparent focus-within:border-blue-500 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-blue-500/15 transition">
          <Search className="w-4 h-4 text-slate-400 shrink-0 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search packages, destinations..."
            aria-label="Search packages, destinations"
            className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none font-medium"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 shrink-0 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenFilterSheet}
          aria-label="Open package filters"
          className={cn(
            "bg-white dark:bg-slate-900 border rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center gap-1.5 shrink-0 transition active:scale-95 cursor-pointer",
            showFilterIndicator
              ? "border-blue-500/60 text-blue-600 dark:text-blue-400 bg-blue-50/40 dark:bg-blue-950/30"
              : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          )}
        >
          <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
          <span>Filter</span>
          {activeFilterCount > 0 ? (
            <span className="inline-flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold leading-none">
              {activeFilterCount}
            </span>
          ) : hasActiveFilters ? (
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full bg-blue-600 shrink-0"
            />
          ) : null}
        </button>
      </div>

      {/* 3. Non-Clipped Quick Filter Pills */}
      <div
        data-testid="quick-filter-chips-row"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pl-4 pr-6 md:px-0 pt-2 pb-1"
      >
        <button
          type="button"
          aria-pressed={isUnder15kActive}
          onClick={onToggleUnder15k}
          className={cn(
            "whitespace-nowrap shrink-0 text-[11px] font-medium px-3 py-1.5 rounded-full border transition active:scale-95 cursor-pointer inline-flex items-center gap-1",
            isUnder15kActive
              ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white shadow-xs"
              : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
          )}
        >
          <span>🔥 Under ₹15k</span>
        </button>

        <button
          type="button"
          aria-pressed={isWeekendActive}
          onClick={onToggleWeekend}
          className={cn(
            "whitespace-nowrap shrink-0 text-[11px] font-medium px-3 py-1.5 rounded-full border transition active:scale-95 cursor-pointer inline-flex items-center gap-1",
            isWeekendActive
              ? "bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-slate-900 dark:border-white shadow-xs"
              : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
          )}
        >
          <span>⚡ Weekend Trips</span>
        </button>

        <button
          type="button"
          onClick={handleCustomizeClick}
          className="whitespace-nowrap shrink-0 text-[11px] font-medium px-3 py-1.5 rounded-full border bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700 dark:hover:border-blue-700 dark:hover:bg-blue-950/40 dark:hover:text-blue-300 transition active:scale-95 cursor-pointer inline-flex items-center gap-1"
        >
          <span>✨ Customize with AI</span>
        </button>
      </div>

      {/* 4. Results Header & Interactive Sort Selector */}
      <div className="px-4 md:px-0 py-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
            {loading
              ? "Searching packages..."
              : `${totalCount} ${totalCount === 1 ? "package" : "packages"} found`}
          </p>
          {!loading && hasActiveFilters && onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        <label className="relative inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100/80 dark:hover:bg-blue-950 transition px-2.5 py-1 rounded-lg shrink-0 cursor-pointer">
          <span className="select-none">Sort:</span>
          <select
            aria-label="Sort packages"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as PackageSortOption)}
            className="appearance-none bg-transparent pr-4 font-semibold text-blue-600 dark:text-blue-400 focus:outline-none cursor-pointer"
          >
            {SORT_SELECTOR_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2 text-[11px] leading-none"
          >
            ⇅
          </span>
        </label>
      </div>
    </div>
  )
}

export default PackagesFilterBar
