"use client"

import React, { useEffect, useRef, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import {
  Calendar,
  Compass,
  Building2,
  MapPin,
  Minus,
  Plane,
  Plus,
  Search,
  Sparkles,
  Train,
  Users,
  X,
} from "lucide-react"

export type SearchCategory = "Packages" | "Flights" | "Hotels" | "Trains"
export type SearchFocusSection = "where" | "when" | "guests"

export interface SmartSearchState {
  category: SearchCategory
  destination: string
  whenPreset: string
  startDate: string
  endDate: string
  adults: number
  children: number
  guestsSelected?: boolean
}

interface SmartSearchBottomSheetProps {
  isOpen: boolean
  onClose: () => void
  initialSection?: SearchFocusSection
  searchState: SmartSearchState
  onUpdateState: React.Dispatch<React.SetStateAction<SmartSearchState>>
}

const POPULAR_DESTINATIONS = [
  { label: "Goa", emoji: "🏖️" },
  { label: "Rishikesh", emoji: "🏕️" },
  { label: "Bali", emoji: "🌴" },
  { label: "Kashmir", emoji: "🏔️" },
]

const TIMING_PRESETS = ["Any weekend", "This Month", "Flexible Dates"]

const CATEGORY_CONFIG: {
  id: SearchCategory
  label: string
  route: string
  icon: React.ComponentType<{ className?: string }>
}[] = [
  { id: "Packages", label: "Packages", route: "/packages", icon: Compass },
  { id: "Flights", label: "Flights", route: "/flights", icon: Plane },
  { id: "Hotels", label: "Hotels", route: "/hotels", icon: Building2 },
  { id: "Trains", label: "Trains", route: "/trains", icon: Train },
]

export function formatWhenSummary(state: SmartSearchState): string {
  if (state.startDate && state.endDate) {
    return `${formatShortDate(state.startDate)} – ${formatShortDate(state.endDate)}`
  }
  if (state.startDate) {
    return `From ${formatShortDate(state.startDate)}`
  }
  if (state.whenPreset) {
    return state.whenPreset
  }
  return ""
}

function formatShortDate(isoDate: string): string {
  if (!isoDate) return ""
  const parsed = new Date(`${isoDate}T00:00:00`)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short" })
}

export function formatGuestsSummary(adults: number, children: number): string {
  const total = adults + children
  if (children > 0) {
    return `${adults}A, ${children}C`
  }
  return `${total} ${total === 1 ? "Guest" : "Guests"}`
}

export default function SmartSearchBottomSheet({
  isOpen,
  onClose,
  initialSection = "where",
  searchState,
  onUpdateState,
}: SmartSearchBottomSheetProps) {
  const router = useRouter()
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  const todayIso = mounted ? new Date().toISOString().split("T")[0] : ""

  const destinationInputRef = useRef<HTMLInputElement>(null)
  const whereSectionRef = useRef<HTMLDivElement>(null)
  const whenSectionRef = useRef<HTMLDivElement>(null)
  const guestsSectionRef = useRef<HTMLDivElement>(null)

  // Close on Escape and lock body scroll while open
  useEffect(() => {
    if (!isOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen, onClose])

  // Focus / scroll to tapped section when opening
  useEffect(() => {
    if (!isOpen) return

    const timer = setTimeout(() => {
      if (initialSection === "where") {
        whereSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
        destinationInputRef.current?.focus()
      } else if (initialSection === "when") {
        whenSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
      } else if (initialSection === "guests") {
        guestsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
      }
    }, 120)

    return () => clearTimeout(timer)
  }, [isOpen, initialSection])

  if (!isOpen) return null

  const activeCategoryConfig =
    CATEGORY_CONFIG.find((c) => c.id === searchState.category) ?? CATEGORY_CONFIG[0]

  const handleDestinationChip = (city: string) => {
    onUpdateState((prev) => ({
      ...prev,
      destination: prev.destination === city ? "" : city,
    }))
  }

  const handleTimingPreset = (preset: string) => {
    onUpdateState((prev) => ({
      ...prev,
      whenPreset: prev.whenPreset === preset ? "" : preset,
      startDate: "",
      endDate: "",
    }))
  }

  const handleStartDateChange = (value: string) => {
    onUpdateState((prev) => ({
      ...prev,
      startDate: value,
      endDate: prev.endDate && value && prev.endDate < value ? value : prev.endDate,
      whenPreset: "",
    }))
  }

  const handleEndDateChange = (value: string) => {
    onUpdateState((prev) => ({
      ...prev,
      endDate: value,
      whenPreset: "",
    }))
  }

  const updateAdults = (delta: number) => {
    onUpdateState((prev) => ({
      ...prev,
      adults: Math.min(12, Math.max(1, prev.adults + delta)),
      guestsSelected: true,
    }))
  }

  const updateChildren = (delta: number) => {
    onUpdateState((prev) => ({
      ...prev,
      children: Math.min(10, Math.max(0, prev.children + delta)),
      guestsSelected: true,
    }))
  }

  const handleReset = () => {
    onUpdateState((prev) => ({
      ...prev,
      destination: "",
      whenPreset: "",
      startDate: "",
      endDate: "",
      adults: 2,
      children: 0,
      guestsSelected: false,
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const params = new URLSearchParams()
    if (searchState.destination.trim()) {
      params.set("search", searchState.destination.trim())
    }

    const whenSummary =
      searchState.startDate && searchState.endDate
        ? `${searchState.startDate} to ${searchState.endDate}`
        : searchState.startDate
          ? searchState.startDate
          : searchState.whenPreset
    if (whenSummary) {
      params.set("when", whenSummary)
    }

    const totalGuests = searchState.adults + searchState.children
    params.set(
      "guests",
      `${totalGuests}`
    )

    const queryString = params.toString()
    router.push(
      queryString
        ? `${activeCategoryConfig.route}?${queryString}`
        : activeCategoryConfig.route
    )
    onClose()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-search-sheet-title"
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm transition-opacity"
        aria-hidden="true"
      />

      {/* Bottom Sheet / Modal Container */}
      <form
        onSubmit={handleSubmit}
        className="relative w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border-t sm:border border-slate-200 dark:border-slate-800 max-h-[90dvh] flex flex-col overflow-hidden animate-sheet-up"
      >
        {/* Mobile Drag Handle */}
        <div className="pt-3 pb-1 flex justify-center sm:hidden shrink-0">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Sticky Header */}
        <div className="flex items-center justify-between px-5 pt-2 sm:pt-5 pb-3 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div>
            <h2
              id="smart-search-sheet-title"
              className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight"
            >
              Plan your trip
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pick destination, dates &amp; travelers
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search modal"
            className="min-w-[44px] min-h-[44px] rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Category Switcher inside Sheet */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scrollbar-hide pb-0.5">
            {CATEGORY_CONFIG.map((cat) => {
              const Icon = cat.icon
              const isActive = searchState.category === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    onUpdateState((prev) => ({ ...prev, category: cat.id }))
                  }
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 transition cursor-pointer ${
                    isActive
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{cat.label}</span>
                </button>
              )
            })}
          </div>

          {/* 1. WHERE TO SECTION */}
          <div
            ref={whereSectionRef}
            className={`rounded-2xl p-4 border transition-all ${
              initialSection === "where"
                ? "border-blue-500 bg-blue-50/30 dark:bg-blue-950/20 ring-2 ring-blue-500/15"
                : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40"
            }`}
          >
            <label
              htmlFor="smart-search-destination"
              className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2.5"
            >
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              <span>Where to?</span>
            </label>

            <div className="relative flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 min-h-[48px] focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition">
              <Search className="w-4 h-4 text-slate-400 shrink-0 mr-2.5" />
              <input
                ref={destinationInputRef}
                id="smart-search-destination"
                type="text"
                value={searchState.destination}
                onChange={(e) =>
                  onUpdateState((prev) => ({
                    ...prev,
                    destination: e.target.value,
                  }))
                }
                placeholder="Search Goa, Rishikesh, Bali, Kashmir..."
                className="w-full bg-transparent text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 outline-none"
              />
              {searchState.destination && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateState((prev) => ({ ...prev, destination: "" }))
                  }
                  aria-label="Clear destination"
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Popular Destination Quick-Chips (44px touch targets) */}
            <div className="mt-3">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Popular destinations
              </p>
              <div className="flex flex-wrap gap-2">
                {POPULAR_DESTINATIONS.map((dest) => {
                  const isSelected =
                    searchState.destination.trim().toLowerCase() ===
                    dest.label.toLowerCase()
                  return (
                    <button
                      key={dest.label}
                      type="button"
                      onClick={() => handleDestinationChip(dest.label)}
                      className={`min-h-[44px] px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 border transition active:scale-95 cursor-pointer ${
                        isSelected
                          ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                          : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400"
                      }`}
                    >
                      <span>{dest.emoji}</span>
                      <span>{dest.label}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* 2. WHEN SECTION */}
          <div
            ref={whenSectionRef}
            className={`rounded-2xl p-4 border transition-all ${
              initialSection === "when"
                ? "border-blue-500 bg-blue-50/30 dark:bg-blue-950/20 ring-2 ring-blue-500/15"
                : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40"
            }`}
          >
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span>When are you traveling?</span>
            </div>

            {/* Quick Timing Pills */}
            <div className="flex flex-wrap gap-2 mb-3">
              {TIMING_PRESETS.map((preset) => {
                const isSelected = searchState.whenPreset === preset
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handleTimingPreset(preset)}
                    className={`min-h-[44px] px-3.5 rounded-full text-xs font-semibold border transition active:scale-95 cursor-pointer ${
                      isSelected
                        ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400"
                    }`}
                  >
                    {preset}
                  </button>
                )
              })}
            </div>

            {/* Date Range Inputs */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus-within:border-blue-500 transition">
                <label
                  htmlFor="smart-search-start-date"
                  className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5"
                >
                  Start Date
                </label>
                <input
                  id="smart-search-start-date"
                  type="date"
                  min={todayIso || undefined}
                  value={searchState.startDate}
                  onChange={(e) => handleStartDateChange(e.target.value)}
                  className="w-full min-h-[28px] bg-transparent text-xs font-semibold text-slate-900 dark:text-white outline-none"
                />
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 focus-within:border-blue-500 transition">
                <label
                  htmlFor="smart-search-end-date"
                  className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-0.5"
                >
                  End Date
                </label>
                <input
                  id="smart-search-end-date"
                  type="date"
                  min={searchState.startDate || todayIso || undefined}
                  value={searchState.endDate}
                  onChange={(e) => handleEndDateChange(e.target.value)}
                  className="w-full min-h-[28px] bg-transparent text-xs font-semibold text-slate-900 dark:text-white outline-none"
                />
              </div>
            </div>
          </div>

          {/* 3. GUESTS SECTION */}
          <div
            ref={guestsSectionRef}
            className={`rounded-2xl p-4 border transition-all ${
              initialSection === "guests"
                ? "border-blue-500 bg-blue-50/30 dark:bg-blue-950/20 ring-2 ring-blue-500/15"
                : "border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40"
            }`}
          >
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-3">
              <Users className="w-3.5 h-3.5 text-blue-600" />
              <span>Who&apos;s coming?</span>
            </div>

            <div className="space-y-3 divide-y divide-slate-200/70 dark:divide-slate-700/70">
              {/* Adults Row */}
              <div className="flex items-center justify-between pt-0.5">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Adults
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ages 13 or above
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => updateAdults(-1)}
                    disabled={searchState.adults <= 1}
                    aria-label="Decrease adults"
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:border-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition active:scale-95 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                    {searchState.adults}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateAdults(1)}
                    disabled={searchState.adults >= 12}
                    aria-label="Increase adults"
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:border-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Children Row */}
              <div className="flex items-center justify-between pt-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Children
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Ages 2 – 12
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => updateChildren(-1)}
                    disabled={searchState.children <= 0}
                    aria-label="Decrease children"
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:border-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition active:scale-95 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold tabular-nums text-slate-900 dark:text-white">
                    {searchState.children}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateChildren(1)}
                    disabled={searchState.children >= 10}
                    aria-label="Increase children"
                    className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 flex items-center justify-center hover:border-blue-500 disabled:opacity-40 disabled:cursor-not-allowed transition active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sticky Action Footer */}
        <div className="px-5 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] px-3 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white underline underline-offset-4 cursor-pointer"
          >
            Clear all
          </button>

          <button
            type="submit"
            className="flex-1 min-h-[48px] px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-blue-600/25 transition active:scale-[0.98] cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>Search {searchState.category}</span>
            <Sparkles className="w-3.5 h-3.5 text-sky-200" />
          </button>
        </div>
      </form>
    </div>
  )
}
