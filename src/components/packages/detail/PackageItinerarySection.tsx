"use client"

import React, { useState } from "react"
import {
  BedDouble,
  ChevronDown,
  MapPin,
  Mountain,
  Sparkles,
} from "lucide-react"
import {
  SECTION_IDS,
  type PackageDetailInput,
  getDestinationHighlights,
  getDurationNightsDays,
  getFullItineraryDays,
  normalizePackageTitle,
} from "@/lib/packageDetailData"
import { cn } from "@/lib/utils"

export interface PackageItinerarySectionProps {
  pkg: PackageDetailInput
  className?: string
}

function formatMealBadge(meal: string): string {
  const lower = meal.trim().toLowerCase()
  if (lower.includes("breakfast")) return `🍳 ${meal}`
  if (lower.includes("dinner")) return `🍲 ${meal}`
  if (lower.includes("lunch")) return `🥗 ${meal}`
  return `🍽️ ${meal}`
}

/**
 * Mobile-first Overview, authentic Trip Highlights grid, and single unified
 * Day-by-Day interactive Accordion Itinerary for `/packages/[slug]`.
 */
export function PackageItinerarySection({
  pkg,
  className,
}: PackageItinerarySectionProps) {
  const displayTitle = normalizePackageTitle(pkg.title)
  const duration = getDurationNightsDays(pkg)
  const highlights = getDestinationHighlights(pkg)
  const days = getFullItineraryDays(pkg)

  const [expandedDays, setExpandedDays] = useState<number[]>(() =>
    days.length > 0 ? [days[0].dayNumber] : [1]
  )

  const allDayNumbers = days.map((d) => d.dayNumber)
  const allExpanded =
    days.length > 0 && allDayNumbers.every((n) => expandedDays.includes(n))

  const toggleDay = (dayNumber: number) => {
    setExpandedDays((prev) =>
      prev.includes(dayNumber)
        ? prev.filter((id) => id !== dayNumber)
        : [...prev, dayNumber]
    )
  }

  const handleToggleAll = () => {
    setExpandedDays(allExpanded ? [] : allDayNumbers)
  }

  const overviewCopy =
    pkg.overview?.trim() ||
    pkg.description?.trim() ||
    `Explore ${pkg.destination || displayTitle} with handpicked boutique stays, verified local transfers, and daily breakfast & dinner.`

  const nightsLabel = `${duration.nights} ${duration.nights === 1 ? "Night" : "Nights"}`
  const daysLabel = `${duration.days} ${duration.days === 1 ? "Day" : "Days"}`

  return (
    <div className={cn("px-4 lg:px-0 space-y-8", className)}>
      {/* ── Section: Trip Overview & Authentic Destination Highlights ── */}
      <section id={SECTION_IDS.overview} className="scroll-mt-32 space-y-5 pt-2">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Trip Overview</span>
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
            Experience {displayTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
            {overviewCopy}
          </p>
        </div>

        {/* Trip Highlights Grid (2x2 on mobile >=360px, 1-col on ultra-narrow) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              Trip Highlights
            </h3>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {pkg.destination || pkg.country}
            </span>
          </div>

          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 sm:gap-3">
            {highlights.map((item) => (
              <article
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 shadow-xs flex flex-col gap-2 min-w-0"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900/60 flex items-center justify-center text-base shrink-0">
                  <span aria-hidden="true">{item.emoji}</span>
                </div>
                <div className="min-w-0 space-y-1">
                  <h4 className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white leading-snug">
                    {item.title}
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Section: Single Unified Day-by-Day Accordion Itinerary ── */}
      <section
        id={SECTION_IDS.itinerary}
        className="scroll-mt-32 pt-6 border-t border-slate-200/80 dark:border-slate-800 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
              Day-by-Day Itinerary{" "}
              <span className="block sm:inline text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 mt-0.5 sm:mt-0">
                ({duration.nights > 0 ? `${nightsLabel} / ${daysLabel}` : daysLabel})
              </span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Complete {days.length}-day route with stays, activities &amp; meals
            </p>
          </div>

          <button
            type="button"
            onClick={handleToggleAll}
            aria-expanded={allExpanded}
            className="shrink-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60 text-xs font-semibold transition-colors cursor-pointer active:scale-95 whitespace-nowrap"
          >
            {allExpanded ? "Collapse All" : "Expand All"}
          </button>
        </div>

        <div className="space-y-2.5">
          {days.map((day) => {
            const isExpanded = expandedDays.includes(day.dayNumber)
            const panelId = `itinerary-day-panel-${day.dayNumber}`

            return (
              <div
                key={day.id}
                className={cn(
                  "rounded-2xl border transition-colors overflow-hidden bg-white dark:bg-slate-900 shadow-xs",
                  isExpanded
                    ? "border-blue-200 dark:border-blue-800/70"
                    : "border-slate-200/80 dark:border-slate-800"
                )}
              >
                <button
                  type="button"
                  onClick={() => toggleDay(day.dayNumber)}
                  aria-expanded={isExpanded}
                  aria-controls={panelId}
                  className="w-full min-h-[44px] px-3.5 py-3 flex items-start justify-between gap-2.5 text-left cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide shrink-0 transition-colors",
                          isExpanded
                            ? "bg-slate-900 text-white dark:bg-blue-600"
                            : "bg-blue-50 text-blue-700 border border-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60"
                        )}
                      >
                        Day {day.dayNumber}
                      </span>

                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 min-w-0 truncate">
                        <MapPin
                          className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">{day.location}</span>
                      </span>
                    </div>

                    <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 mt-1.5">
                      {day.title}
                    </h3>

                    {!isExpanded && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {day.subtitle}
                      </p>
                    )}
                  </div>

                  <span
                    className={cn(
                      "w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 transition-colors",
                      isExpanded
                        ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white"
                        : "text-slate-400 dark:text-slate-500"
                    )}
                  >
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 transition-transform duration-200",
                        isExpanded && "rotate-180"
                      )}
                      aria-hidden="true"
                    />
                  </span>
                </button>

                {isExpanded && (
                  <div
                    id={panelId}
                    className="px-3.5 pb-3.5 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-3"
                  >
                    <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed pt-1.5">
                      {day.description}
                    </p>

                    {/* Meals & Activity Chips */}
                    {(day.mealsIncluded.length > 0 ||
                      day.activities.length > 0) && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {day.mealsIncluded.map((meal) => (
                          <span
                            key={meal}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60 text-[11px] font-semibold"
                          >
                            {formatMealBadge(meal)}
                          </span>
                        ))}

                        {day.activities.map((activity) => (
                          <span
                            key={activity}
                            className="inline-flex items-center px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700 text-[11px] font-medium"
                          >
                            {activity}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Stay & Altitude Footer Note */}
                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300 min-w-0">
                        <BedDouble
                          className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">{day.stayType}</span>
                      </span>

                      {day.altitude && (
                        <span className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-300 shrink-0">
                          <Mountain className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Alt: {day.altitude}</span>
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

export default PackageItinerarySection
