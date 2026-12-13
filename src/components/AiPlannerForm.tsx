"use client"

import React, { useState, useEffect, useRef, useCallback } from "react"
import Link from "next/link"
import Image from "next/image"
import {
  MapPin,
  Calendar,
  Compass,
  Sparkles,
  Heart,
  Check,
  CheckCircle2,
  RotateCcw,
  Utensils,
  BedDouble,
  Car,
  TrendingUp,
  ExternalLink,
  Brain,
  DollarSign,
  Ticket,
} from "lucide-react"
import { useWishlist } from "@/context/CartWishlistContext"
import PriceDisplay from "@/components/ui/PriceDisplay"

export interface AiPlannerTriggerRequest {
  destination: string
  duration: string
  travelStyle: string
  triggerKey: number
}

export interface AiPlannerFormProps {
  initialDestination?: string
  initialDays?: string
  initialStyle?: string
  externalTrigger?: AiPlannerTriggerRequest | null
  listenToGlobalTrigger?: boolean
  onSubmitted?: () => void
  compact?: boolean
  className?: string
  autoFocus?: boolean
}

export interface OptionTier {
  tag: string
  tier?: string
  title: string
  vibe: string
  estimatedCostPerPerson: string
  estimatedPrice?: string
  idealFor?: string
  highlights: string[]
}

export interface DayPlan {
  day: number
  title: string
  stayArea: string
  morning: string
  afternoon: string
  evening: string
  mustTryFood: string
  estimatedDaySpend?: string
}

export interface AiPlannerResponse {
  recommendedDestination: string
  matchScore: number
  whyBestForYou: string
  summary: string
  bestOptionsForYou: OptionTier[]
  budgetBreakdown: {
    stay: string
    transport: string
    foodAndCafes: string
    activities: string
    totalEstimated: string
  }
  bestTimeAndWeather:
    | string
    | {
        season?: string
        avgTemp?: string
        proTip?: string
      }
  dailyItinerary: DayPlan[]
  matchingPackage?: {
    id?: string
    title: string
    slug: string
    location?: string
    duration?: string
    price: number
    originalPrice?: number
    image: string
    rating: number
    discountBadge?: string
  }
  proTips: string[]
}

const INSPIRATION_CHIPS = [
  { label: "Off the Beaten Path", dest: "Hidden Gems & Offbeat Escapes" },
  { label: "Scenic Views", dest: "Scenic Mountain & Lake Vistas" },
  { label: "Food & Wine Tours", dest: "Culinary & Vineyard Trails" },
  { label: "Culture & Heritage", dest: "Heritage Forts & Sacred Temples" },
  { label: "Family Friendly", dest: "Family Resorts & Leisure" },
  { label: "Budget Conscious", dest: "Budget Friendly Backpacker" },
]

export default function AiPlannerForm({
  initialDestination = "",
  initialDays = "5 Days / 4 Nights",
  initialStyle = "Adventure & Sightseeing",
  externalTrigger = null,
  listenToGlobalTrigger = false,
  onSubmitted,
  className = "",
}: AiPlannerFormProps) {
  const { toggleWishlist, isWishlisted } = useWishlist()

  const [destination, setDestination] = useState(initialDestination)
  const [duration, setDuration] = useState(initialDays)
  const [travelStyle, setTravelStyle] = useState(initialStyle)
  const [isLoading, setIsLoading] = useState(false)
  const [loadingStepIndex, setLoadingStepIndex] = useState(0)
  const [result, setResult] = useState<AiPlannerResponse | null>(null)
  const [activeDayIdx, setActiveDayIdx] = useState(0)
  const [activeTierIdx, setActiveTierIdx] = useState(0)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [isPlanSaved, setIsPlanSaved] = useState(false)

  const resultContainerRef = useRef<HTMLDivElement>(null)

  const loadingSteps = [
    `🧠 Analyzing weather, routes & comparing 50+ stays to find what's best for your ${travelStyle} trip...`,
    `🏨 Scouting verified 4-star boutique stays & hidden viewpoints for ${destination || "your escape"}...`,
    `🚗 Optimizing daily travel pacing and local culinary secrets...`,
    `✨ Finalizing your tailored day-by-day plan & budget breakdown...`,
  ]

  // Rotating loading steps indicator
  useEffect(() => {
    let interval: NodeJS.Timeout
    if (isLoading) {
      interval = setInterval(() => {
        setLoadingStepIndex((prev) => (prev + 1) % loadingSteps.length)
      }, 1800)
    }
    return () => clearInterval(interval)
  }, [isLoading, loadingSteps.length])

  const generateItinerary = useCallback(async (params?: {
    dest?: string
    dur?: string
    style?: string
    modifier?: string
  }) => {
    setIsLoading(true)
    setErrorMsg(null)

    const dest = params?.dest !== undefined ? params.dest : destination
    const dur = params?.dur !== undefined ? params.dur : duration
    const style = params?.style !== undefined ? params.style : travelStyle
    const modifier = params?.modifier || ""

    try {
      const res = await fetch("/api/ai-planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destination: dest,
          duration: dur,
          travelStyle: style,
          modifierPrompt: modifier,
        }),
      })

      if (!res.ok) {
        const errData = await res.json().catch(() => null)
        throw new Error(
          errData?.error || "Failed to generate itinerary. Please try again."
        )
      }

      const data: AiPlannerResponse = await res.json()
      setResult(data)
      setActiveDayIdx(0)
      setActiveTierIdx(0)
      setIsPlanSaved(false)

      if (onSubmitted) {
        onSubmitted()
      }

      // Smooth scroll down to view results
      setTimeout(() => {
        resultContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
      }, 150)
    } catch (err: unknown) {
      console.error(err)
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong while generating itinerary.")
    } finally {
      setIsLoading(false)
    }
  }, [destination, duration, travelStyle, onSubmitted])

  // Handle direct external trigger props (avoids colliding with global mobile/desktop drawer events)
  const lastExternalTriggerKeyRef = useRef<number | null>(null)
  useEffect(() => {
    if (!externalTrigger || lastExternalTriggerKeyRef.current === externalTrigger.triggerKey) {
      return
    }
    lastExternalTriggerKeyRef.current = externalTrigger.triggerKey
    setDestination(externalTrigger.destination)
    setDuration(externalTrigger.duration)
    setTravelStyle(externalTrigger.travelStyle)
    generateItinerary({
      dest: externalTrigger.destination,
      dur: externalTrigger.duration,
      style: externalTrigger.travelStyle,
    })
  }, [externalTrigger, generateItinerary])

  // Listen to global "open-travely-ai" event only when explicitly opted-in and on desktop
  useEffect(() => {
    if (!listenToGlobalTrigger) return
    const handleOpenTravelyAi = (e: Event) => {
      if (typeof window !== "undefined" && window.innerWidth < 768) {
        return
      }
      const detail = (
        e as CustomEvent<{
          destination?: string
          duration?: string
          travelStyle?: string
          autoSubmit?: boolean
        }>
      ).detail
      if (!detail) return

      if (detail.destination) setDestination(detail.destination)
      if (detail.duration) setDuration(detail.duration)
      if (detail.travelStyle) setTravelStyle(detail.travelStyle)

      if (detail.autoSubmit) {
        generateItinerary({
          dest: detail.destination || destination,
          dur: detail.duration || duration,
          style: detail.travelStyle || travelStyle,
        })
      }
    }

    window.addEventListener("open-travely-ai", handleOpenTravelyAi)
    return () => window.removeEventListener("open-travely-ai", handleOpenTravelyAi)
  }, [listenToGlobalTrigger, destination, duration, travelStyle, generateItinerary])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    generateItinerary()
  }

  const handleChipClick = (chipDest: string) => {
    setDestination(chipDest)
  }

  const handleRefine = (modifierText: string) => {
    generateItinerary({ modifier: modifierText })
  }

  const handleSavePlanToWishlist = () => {
    if (!result?.matchingPackage?.slug) return
    const pkg = result.matchingPackage

    toggleWishlist({
      id: pkg.id || pkg.slug,
      title: `AI Curated: ${result.recommendedDestination} (${duration})`,
      slug: pkg.slug,
      image:
        pkg.image ||
        "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80",
      location: pkg.location || result.recommendedDestination,
      destination: result.recommendedDestination,
      price: pkg.price || 14999,
      pricePerPerson: pkg.price || 14999,
      originalPrice: pkg.originalPrice || 19999,
      duration: duration,
      durationDays: result.dailyItinerary.length || 5,
      avgRating: pkg.rating || 4.9,
    })
    setIsPlanSaved(true)
  }

  // Format weather info cleanly whether object or string
  const formatWeather = (w: string | { season?: string; avgTemp?: string } | null | undefined) => {
    if (!w) return "Pleasant & Clear Skies"
    if (typeof w === "string") return w
    return `${w.season || "Pleasant"} • ${w.avgTemp || "22°C"}`
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* ─────────────────────────────────────────────────────────────
          1. FORM CONTROLS & INSPIRATION CHIPS
      ───────────────────────────────────────────────────────────── */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Destination Field */}
          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">
              Destination
            </label>
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-blue-500 shrink-0" />
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Where to? (e.g. Bali, Swiss Alps)"
                className="w-full bg-transparent text-sm font-medium text-white outline-none placeholder-slate-500"
              />
            </div>
          </div>

          {/* Duration Selector */}
          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">
              Duration
            </label>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-blue-500 shrink-0" />
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-white outline-none cursor-pointer"
              >
                <option value="3 Days / 2 Nights" className="bg-slate-900 text-white">
                  3 Days (Weekend Escape)
                </option>
                <option value="5 Days / 4 Nights" className="bg-slate-900 text-white">
                  5 Days (Popular Choice)
                </option>
                <option value="7 Days / 6 Nights" className="bg-slate-900 text-white">
                  7 Days (Full Holiday)
                </option>
                <option value="10+ Days" className="bg-slate-900 text-white">
                  10+ Days (Grand Tour)
                </option>
              </select>
            </div>
          </div>

          {/* Travel Style Selector */}
          <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/20 transition">
            <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-1">
              Travel Style
            </label>
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-blue-500 shrink-0" />
              <select
                value={travelStyle}
                onChange={(e) => setTravelStyle(e.target.value)}
                className="w-full bg-transparent text-sm font-medium text-white outline-none cursor-pointer"
              >
                <option value="Adventure & Sightseeing" className="bg-slate-900 text-white">
                  Adventure & Sightseeing
                </option>
                <option value="Romantic & Relaxing" className="bg-slate-900 text-white">
                  Romantic & Relaxing
                </option>
                <option value="Family Friendly" className="bg-slate-900 text-white">
                  Family Friendly
                </option>
                <option value="Budget Backpacker" className="bg-slate-900 text-white">
                  Budget Backpacker
                </option>
                <option value="Luxury Retreat" className="bg-slate-900 text-white">
                  Luxury Retreat
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Quick Inspiration Chips */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide pt-1 pb-1">
          {INSPIRATION_CHIPS.map((chip, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleChipClick(chip.dest)}
              className="shrink-0 px-3.5 py-1.5 rounded-full text-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 dark:text-slate-200 dark:hover:text-white font-medium text-xs border border-slate-200 dark:border-white/10 transition-colors cursor-pointer active:scale-95 whitespace-nowrap"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Submit CTA Button */}
        <div className="flex items-center justify-between pt-1">
          {result ? (
            <button
              type="button"
              onClick={() => {
                setResult(null)
                setErrorMsg(null)
              }}
              className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center gap-1 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset & Plan Another</span>
            </button>
          ) : (
            <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-blue-500" />
              <span>Powered by Groq LLM Intelligence</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-blue-600/30 transition cursor-pointer active:scale-95 disabled:opacity-70"
          >
            <Sparkles className={`w-4 h-4 fill-white/20 ${isLoading ? "animate-spin" : "animate-pulse"}`} />
            <span>{isLoading ? "Designing Itinerary..." : "Discover AI Itinerary"}</span>
          </button>
        </div>
      </form>

      {/* ─────────────────────────────────────────────────────────────
          2. ENGAGING THINKING STATE (Animated Brain Banner)
      ───────────────────────────────────────────────────────────── */}
      {isLoading && (
        <div className="rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/40 p-4 sm:p-5 flex items-center gap-3.5 animate-pulse">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-md">
            <Brain className="w-5 h-5 animate-bounce" />
          </div>
          <div className="space-y-1 flex-1">
            <p className="text-xs sm:text-sm font-bold text-blue-950 dark:text-blue-100">
              {loadingSteps[loadingStepIndex]}
            </p>
            <div className="w-full bg-blue-200 dark:bg-blue-900 rounded-full h-1.5 overflow-hidden">
              <div className="bg-blue-600 h-1.5 rounded-full animate-indeterminate" style={{ width: "65%" }} />
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          3. COMPREHENSIVE AI ITINERARY RESULTS
      ───────────────────────────────────────────────────────────── */}
      {result && !isLoading && (
        <div ref={resultContainerRef} className="space-y-5 pt-3 animate-in fade-in slide-in-from-bottom-2 duration-300">
          
          {/* A. "Why This Is Best For You" Verdict Card */}
          <div className="rounded-2xl border border-emerald-200/90 dark:border-emerald-900/50 bg-gradient-to-br from-emerald-50/70 via-blue-50/60 to-slate-50 dark:from-slate-900 dark:via-blue-950/30 dark:to-slate-900 p-4 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-black">
                🎯 {result.matchScore || 98}% Match for Your Style
              </span>
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                <span>🌤️ {formatWeather(result.bestTimeAndWeather)}</span>
              </div>
            </div>

            <h3 className="text-lg sm:text-xl font-black font-heading text-slate-900 dark:text-white tracking-tight">
              Recommended: {result.recommendedDestination}
            </h3>

            <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-medium leading-relaxed mt-1.5">
              {result.whyBestForYou}
            </p>

            {/* Budget Breakdown Strip: 5 Columns (Stay, Transport, Food, Activities, Total) */}
            {result.budgetBreakdown && (
              <div className="mt-4 pt-3 border-t border-emerald-200/60 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-2">
                <div className="bg-white/85 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
                    <BedDouble className="w-3 h-3 text-blue-600" /> Stay (🏨)
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate block mt-0.5">
                    {result.budgetBreakdown.stay}
                  </span>
                </div>
                <div className="bg-white/85 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
                    <Car className="w-3 h-3 text-blue-600" /> Transport (🚗/✈️)
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate block mt-0.5">
                    {result.budgetBreakdown.transport}
                  </span>
                </div>
                <div className="bg-white/85 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
                    <Utensils className="w-3 h-3 text-blue-600" /> Food (🍽️)
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate block mt-0.5">
                    {result.budgetBreakdown.foodAndCafes}
                  </span>
                </div>
                <div className="bg-white/85 dark:bg-slate-800/80 p-2.5 rounded-xl border border-slate-200/70 dark:border-slate-700">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block flex items-center gap-1">
                    <Ticket className="w-3 h-3 text-blue-600" /> Activities (🎟️)
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate block mt-0.5">
                    {result.budgetBreakdown.activities}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-gradient-to-br from-blue-600 to-indigo-600 text-white p-2.5 rounded-xl shadow-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-100 block flex items-center gap-1">
                    <DollarSign className="w-3 h-3" /> Total Per Person (💰)
                  </span>
                  <span className="text-xs font-black truncate block mt-0.5">
                    {result.budgetBreakdown.totalEstimated}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* B. 3-Way "Best Options For You" Cards */}
          {result.bestOptionsForYou && result.bestOptionsForYou.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                <span>3 Tailored Tiers for You</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {result.bestOptionsForYou.map((opt, i) => {
                  const isSelected = activeTierIdx === i
                  const tagText = opt.tag || opt.tier || "Best Option"
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveTierIdx(i)}
                      className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? "bg-white dark:bg-slate-800 border-blue-500 shadow-md ring-2 ring-blue-500/20"
                          : "bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700 hover:border-blue-300"
                      }`}
                    >
                      <div>
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1.5 ${
                            tagText.includes("Budget")
                              ? "bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300"
                              : tagText.includes("Premium") || tagText.includes("Upgrade")
                              ? "bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300"
                              : "bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300"
                          }`}
                        >
                          {tagText}
                        </span>
                        <h5 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                          {opt.title}
                        </h5>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5">
                          {opt.vibe}
                        </p>
                        {opt.idealFor && (
                          <p className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 mt-1 line-clamp-1">
                            🎯 Ideal for: {opt.idealFor}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700/80">
                        <span className="text-xs font-black text-blue-600 dark:text-blue-400 block mb-1.5">
                          {opt.estimatedCostPerPerson || opt.estimatedPrice}
                        </span>
                        <ul className="space-y-1">
                          {opt.highlights?.map((h, hi) => (
                            <li key={hi} className="text-[10px] text-slate-600 dark:text-slate-300 flex items-start gap-1">
                              <Check className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
                              <span className="line-clamp-1">{h}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* C. Match with Existing Travelytrip Bookable Packages */}
          {result.matchingPackage && (
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm flex flex-col sm:flex-row items-stretch">
              <div className="relative w-full sm:w-48 sm:min-w-[190px] h-32 sm:h-auto bg-slate-100 dark:bg-slate-800 shrink-0">
                <Image
                  src={result.matchingPackage.image}
                  alt={result.matchingPackage.title}
                  fill
                  unoptimized
                  className="object-cover"
                />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-bold bg-blue-600 text-white shadow-xs">
                  {result.matchingPackage.discountBadge || "Top Match"}
                </span>
              </div>

              <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center gap-1">
                      <span>🎒</span> Bookable Travelytrip Package Match
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (!result.matchingPackage) return
                        toggleWishlist({
                          id: result.matchingPackage.id || result.matchingPackage.slug,
                          title: result.matchingPackage.title,
                          slug: result.matchingPackage.slug,
                          image: result.matchingPackage.image,
                          location: result.matchingPackage.location,
                          destination: result.recommendedDestination,
                          price: result.matchingPackage.price,
                          pricePerPerson: result.matchingPackage.price,
                          originalPrice: result.matchingPackage.originalPrice,
                          duration: result.matchingPackage.duration,
                          avgRating: result.matchingPackage.rating,
                        })
                      }}
                      className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-rose-500 transition cursor-pointer"
                      title="Save to Wishlist"
                    >
                      <Heart
                        className={`w-4 h-4 ${
                          isWishlisted(result.matchingPackage.id || result.matchingPackage.slug)
                            ? "fill-rose-500 text-rose-500"
                            : ""
                        }`}
                      />
                    </button>
                  </div>

                  <h5 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                    {result.matchingPackage.title}
                  </h5>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {result.matchingPackage.duration} • {result.matchingPackage.location}
                  </p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <PriceDisplay
                    price={result.matchingPackage.price}
                    originalPrice={result.matchingPackage.originalPrice}
                    size="xs"
                    showPerPerson={true}
                  />

                  <Link
                    href={`/packages/${result.matchingPackage.slug}`}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1 shadow-sm transition active:scale-95"
                  >
                    <span>View & Book Package →</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* D. Interactive Day-by-Day Itinerary */}
          {result.dailyItinerary && result.dailyItinerary.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Day-by-Day Timeline ({result.dailyItinerary.length} Days)
                </h4>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Click any day to view details
                </span>
              </div>

              {/* Day Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-1">
                {result.dailyItinerary.map((d, di) => {
                  const isActiveDay = activeDayIdx === di
                  return (
                    <button
                      key={di}
                      type="button"
                      onClick={() => setActiveDayIdx(di)}
                      className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                        isActiveDay
                          ? "bg-blue-600 text-white shadow-sm"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200"
                      }`}
                    >
                      Day {d.day}
                    </button>
                  )
                })}
              </div>

              {/* Active Day Card */}
              {result.dailyItinerary[activeDayIdx] && (
                <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3 shadow-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
                    <div>
                      <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">
                        Day {result.dailyItinerary[activeDayIdx].day}
                      </span>
                      <h5 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                        {result.dailyItinerary[activeDayIdx].title}
                      </h5>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-600 dark:text-slate-300 font-medium bg-slate-50 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                        🏨 Stay Area: {result.dailyItinerary[activeDayIdx].stayArea}
                      </span>
                      {result.dailyItinerary[activeDayIdx].estimatedDaySpend && (
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg">
                          💰 Est. Spend: {result.dailyItinerary[activeDayIdx].estimatedDaySpend}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-900/40">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400 block mb-1">
                        🌅 Morning
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                        {result.dailyItinerary[activeDayIdx].morning}
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/50 dark:border-blue-900/40">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 block mb-1">
                        ☀️ Afternoon
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                        {result.dailyItinerary[activeDayIdx].afternoon}
                      </p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/50 dark:border-indigo-900/40">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400 block mb-1">
                        🌙 Evening & Food
                      </span>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
                        {result.dailyItinerary[activeDayIdx].evening}
                      </p>
                      <p className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                        🍜 Must-Try Food: {result.dailyItinerary[activeDayIdx].mustTryFood}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* E. 1-Click AI Refinement Actions & Wishlist Sync */}
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                1-Click AI Refinements
              </span>
              {isPlanSaved && (
                <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Saved to Wishlist
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleRefine("Make it 30% cheaper with smart budget stays and public transit")}
                className="px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition cursor-pointer active:scale-95"
              >
                💸 Make it 30% Cheaper
              </button>

              <button
                type="button"
                onClick={() => handleRefine("Add high-adrenaline adventure sports and outdoor thrill activities")}
                className="px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition cursor-pointer active:scale-95"
              >
                ⚡ Add More Adventure Sports
              </button>

              <button
                type="button"
                onClick={() => handleRefine("Upgrade to 5-star luxury resorts, private villas, and chauffeur transfers")}
                className="px-3 py-1.5 rounded-full bg-white dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition cursor-pointer active:scale-95"
              >
                💎 Upgrade to Luxury Stays
              </button>

              {result.matchingPackage?.slug && (
                <button
                  type="button"
                  onClick={handleSavePlanToWishlist}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition cursor-pointer active:scale-95 flex items-center gap-1.5 ${
                    isPlanSaved
                      ? "bg-rose-50 border border-rose-200 text-rose-600 dark:bg-rose-950/40 dark:border-rose-900"
                      : "bg-rose-600 hover:bg-rose-700 text-white shadow-xs"
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${isPlanSaved ? "fill-rose-500" : ""}`} />
                  <span>{isPlanSaved ? "Plan Saved in Wishlist" : "Save AI Plan to Wishlist"}</span>
                </button>
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  )
}
