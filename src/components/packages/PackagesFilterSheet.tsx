"use client"

import React, { useEffect, useState } from "react"
import { Star, X } from "lucide-react"
import type { PackageDurationBand } from "@/lib/packageDisplay"
import { cn } from "@/lib/utils"

export interface PackageSheetFilterValues {
  budget: number | null
  durationBand: PackageDurationBand
  minRating: number | null
}

export interface PackagesFilterSheetProps {
  isOpen: boolean
  onClose: () => void
  budget: number | null
  durationBand: PackageDurationBand
  minRating: number | null
  onApply: (filters: PackageSheetFilterValues) => void
  onReset: () => void
}

const SHEET_BUDGET_OPTIONS: { label: string; value: number | null }[] = [
  { label: "Any budget", value: null },
  { label: "Under ₹15,000", value: 15000 },
  { label: "Under ₹30,000", value: 30000 },
  { label: "Under ₹50,000", value: 50000 },
  { label: "Under ₹1,00,000", value: 100000 },
]

const SHEET_DURATION_OPTIONS: { label: string; value: PackageDurationBand }[] = [
  { label: "Any duration", value: "all" },
  { label: "2-4D", value: "2-4" },
  { label: "5-7D", value: "5-7" },
  { label: "8D+", value: "8+" },
]

const SHEET_RATING_OPTIONS: { label: string; value: number | null }[] = [
  { label: "Any rating", value: null },
  { label: "4.5+", value: 4.5 },
]

interface PackagesFilterSheetBodyProps {
  initialBudget: number | null
  initialDurationBand: PackageDurationBand
  initialMinRating: number | null
  onClose: () => void
  onApply: (filters: PackageSheetFilterValues) => void
  onReset: () => void
}

function PackagesFilterSheetBody({
  initialBudget,
  initialDurationBand,
  initialMinRating,
  onClose,
  onApply,
  onReset,
}: PackagesFilterSheetBodyProps) {
  const [draftBudget, setDraftBudget] = useState<number | null>(initialBudget)
  const [draftDurationBand, setDraftDurationBand] =
    useState<PackageDurationBand>(initialDurationBand)
  const [draftMinRating, setDraftMinRating] = useState<number | null>(
    initialMinRating
  )

  const handleReset = () => {
    setDraftBudget(null)
    setDraftDurationBand("all")
    setDraftMinRating(null)
    onReset()
    onClose()
  }

  const handleApply = () => {
    onApply({
      budget: draftBudget,
      durationBand: draftDurationBand,
      minRating: draftMinRating,
    })
    onClose()
  }

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4 animate-backdrop-fade"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="packages-filter-sheet-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5 max-h-[85dvh] overflow-y-auto space-y-5 shadow-2xl border border-slate-100 dark:border-slate-800 animate-sheet-up"
      >
        {/* Drag Handle Indicator */}
        <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3
              id="packages-filter-sheet-title"
              className="text-base font-bold text-slate-900 dark:text-white font-heading"
            >
              Filter Packages
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Refine by budget, trip duration &amp; rating
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Budget Range */}
        <div>
          <span className="text-[11px] font-semibold tracking-wide uppercase text-slate-500 dark:text-slate-400 block mb-2.5">
            Budget Range
          </span>
          <div className="grid grid-cols-2 gap-2">
            {SHEET_BUDGET_OPTIONS.map((opt) => {
              const isSelected = draftBudget === opt.value
              return (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setDraftBudget(opt.value)}
                  className={cn(
                    "min-h-[40px] py-2 px-3 rounded-xl text-xs font-semibold border text-left cursor-pointer transition-all active:scale-[0.98]",
                    isSelected
                      ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60"
                  )}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Duration */}
        <div>
          <span className="text-[11px] font-semibold tracking-wide uppercase text-slate-500 dark:text-slate-400 block mb-2.5">
            Duration
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SHEET_DURATION_OPTIONS.map((opt) => {
              const isSelected = draftDurationBand === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setDraftDurationBand(opt.value)}
                  className={cn(
                    "min-h-[40px] py-2 px-3 rounded-xl text-xs font-semibold border text-center cursor-pointer transition-all active:scale-[0.98]",
                    isSelected
                      ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60"
                  )}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Rating */}
        <div>
          <span className="text-[11px] font-semibold tracking-wide uppercase text-slate-500 dark:text-slate-400 block mb-2.5">
            Rating
          </span>
          <div className="grid grid-cols-2 gap-2">
            {SHEET_RATING_OPTIONS.map((opt) => {
              const isSelected = draftMinRating === opt.value
              return (
                <button
                  key={opt.label}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setDraftMinRating(opt.value)}
                  className={cn(
                    "min-h-[40px] py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.98]",
                    isSelected
                      ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                      : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700/60"
                  )}
                >
                  {opt.value !== null && (
                    <Star
                      className={cn(
                        "w-3.5 h-3.5 shrink-0",
                        isSelected
                          ? "fill-amber-300 text-amber-300"
                          : "fill-amber-400 text-amber-400"
                      )}
                    />
                  )}
                  <span>{opt.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handleReset}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition active:scale-[0.98] cursor-pointer"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={handleApply}
            className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-md shadow-blue-600/20 transition active:scale-[0.98] cursor-pointer"
          >
            Apply Filters
          </button>
        </div>
      </div>
    </div>
  )
}

export function PackagesFilterSheet({
  isOpen,
  onClose,
  budget,
  durationBand,
  minRating,
  onApply,
  onReset,
}: PackagesFilterSheetProps) {
  useEffect(() => {
    if (!isOpen) return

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
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <PackagesFilterSheetBody
      initialBudget={budget}
      initialDurationBand={durationBand}
      initialMinRating={minRating}
      onClose={onClose}
      onApply={onApply}
      onReset={onReset}
    />
  )
}

export default PackagesFilterSheet
