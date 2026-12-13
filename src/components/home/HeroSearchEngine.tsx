"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import {
  Building2,
  Calendar,
  Compass,
  MapPin,
  Plane,
  Search,
  Sparkles,
  Train,
  Users,
} from "lucide-react"
import {
  formatGuestsSummary,
  formatWhenSummary,
  type SearchCategory,
  type SearchFocusSection,
  type SmartSearchState,
} from "@/components/home/SmartSearchBottomSheet"

interface HeroSlide {
  id: string
  title: string
  image: string
}

const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: "slide-maldives",
    title: "Maldives Overwater Lagoon Retreat",
    image:
      "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=2000&q=90",
  },
  {
    id: "slide-swiss",
    title: "Swiss Alps Scenic Rail & Villages",
    image:
      "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=2000&q=90",
  },
  {
    id: "slide-bali",
    title: "Bali Tropical Cascades & Rice Terraces",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=2000&q=90",
  },
  {
    id: "slide-kerala",
    title: "Kerala Backwaters & Tea Plantations",
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=2000&q=90",
  },
  {
    id: "slide-rishikesh",
    title: "Rishikesh Himalayan Camp & Rafting",
    image:
      "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=2000&q=90",
  },
]

const FALLBACK_HERO_IMAGE =
  "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1600&q=80"

const CATEGORY_TABS: {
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

interface HeroSearchEngineProps {
  searchState: SmartSearchState
  onUpdateState: React.Dispatch<React.SetStateAction<SmartSearchState>>
  onOpenSheet: (section: SearchFocusSection) => void
  heroImages?: string[]
}

export default function HeroSearchEngine({
  searchState,
  onUpdateState,
  onOpenSheet,
  heroImages = [],
}: HeroSearchEngineProps) {
  const router = useRouter()
  const [slideIdx, setSlideIdx] = useState(0)

  const slides: HeroSlide[] =
    heroImages.length > 0
      ? heroImages.map((img, i) => ({
          id: `hero-img-${i}`,
          title: DEFAULT_HERO_SLIDES[i % DEFAULT_HERO_SLIDES.length].title,
          image: img,
        }))
      : DEFAULT_HERO_SLIDES

  // Smoothly crossfade background destination photos every 5s
  useEffect(() => {
    if (slides.length <= 1) return
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [slides.length])

  const whenDisplay = formatWhenSummary(searchState)
  const guestsDisplay = searchState.guestsSelected
    ? formatGuestsSummary(searchState.adults, searchState.children)
    : ""

  const activeCategoryConfig =
    CATEGORY_TABS.find((t) => t.id === searchState.category) ?? CATEGORY_TABS[0]

  const handleDirectSearch = () => {
    const params = new URLSearchParams()
    if (searchState.destination.trim()) {
      params.set("search", searchState.destination.trim())
    }
    const whenVal =
      searchState.startDate && searchState.endDate
        ? `${searchState.startDate} to ${searchState.endDate}`
        : searchState.startDate
          ? searchState.startDate
          : searchState.whenPreset
    if (whenVal) {
      params.set("when", whenVal)
    }
    if (searchState.guestsSelected) {
      params.set("guests", String(searchState.adults + searchState.children))
    }

    const q = params.toString()
    router.push(
      q ? `${activeCategoryConfig.route}?${q}` : activeCategoryConfig.route
    )
  }

  const handleAiSurpriseMe = () => {
    const dest = searchState.destination.trim()
    const detail = dest
      ? {
          destination: dest,
          message: `Surprise me with a trip itinerary for ${dest}`,
          autoSubmit: true,
        }
      : undefined

    if (typeof window !== "undefined" && window.innerWidth < 768) {
      window.dispatchEvent(new CustomEvent("open-ai-planner-drawer", { detail }))
    } else {
      window.dispatchEvent(new CustomEvent("open-travely-ai", { detail }))
    }
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-3 sm:mt-5">
      <section
        aria-label="Hero Search"
        className="relative w-full rounded-2xl sm:rounded-3xl lg:rounded-[32px] overflow-hidden shadow-2xl text-white bg-slate-950 p-4 sm:p-8 lg:p-12 min-h-[360px] sm:min-h-[440px] lg:min-h-[470px] flex flex-col justify-end sm:justify-center"
      >
        {/* Immersive Full-Bleed Background Photo Crossfade */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          {slides.map((slide, idx) => {
            const isActive = slideIdx === idx
            return (
              <Image
                key={slide.id}
                src={slide.image}
                alt={slide.title}
                fill
                unoptimized
                loading={idx === 0 ? "eager" : "lazy"}
                onError={(e) => {
                  if (e.currentTarget.src !== FALLBACK_HERO_IMAGE) {
                    e.currentTarget.src = FALLBACK_HERO_IMAGE
                  }
                }}
                className={`object-cover object-center transition-all duration-700 ease-out ${
                  isActive
                    ? "opacity-100 scale-100"
                    : "opacity-0 scale-105 pointer-events-none"
                }`}
              />
            )
          })}
          {/* Smooth Dark Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-900/45 to-slate-950/80 pointer-events-none" />
        </div>

        {/* Clean Focused Hero Content */}
        <div className="relative z-10 w-full max-w-3xl space-y-3 sm:space-y-4">
          {/* Headline */}
          <h1 className="text-[28px] font-bold text-white leading-tight sm:text-4xl lg:text-5xl font-heading tracking-tight drop-shadow-[0_2px_12px_rgba(0,0,0,0.75)]">
            Travel more, <span className="text-amber-300">worry less.</span>
          </h1>

          {/* Category Switcher Tabs */}
          <div
            role="tablist"
            aria-label="Booking categories"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-2 px-1"
          >
            {CATEGORY_TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = searchState.category === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() =>
                    onUpdateState((prev) => ({ ...prev, category: tab.id }))
                  }
                  className={
                    isActive
                      ? "bg-blue-600 text-white font-medium shadow-sm px-4 py-2 rounded-full text-xs whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                      : "bg-white/90 text-slate-700 hover:bg-white px-4 py-2 rounded-full text-xs whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          {/* 3-Pill Smart Booking Bar */}
          <div
            id="search-widget"
            className="bg-white dark:bg-slate-900 rounded-2xl p-2 shadow-xl border border-slate-100 dark:border-slate-800 flex flex-col gap-2 text-slate-900 dark:text-white"
          >
            <div className="flex flex-col md:flex-row md:items-center gap-2">
              {/* Pill 1: Where to? */}
              <button
                type="button"
                onClick={() => onOpenSheet("where")}
                aria-label="Select destination"
                className="min-h-[44px] w-full md:flex-[1.35] flex items-center gap-2.5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition active:scale-[0.99] cursor-pointer min-w-0"
              >
                <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none mb-0.5">
                    Where
                  </span>
                  <span
                    className={`block text-xs sm:text-sm truncate ${
                      searchState.destination.trim()
                        ? "font-semibold text-slate-900 dark:text-white"
                        : "font-medium text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {searchState.destination.trim() || "Where to?"}
                  </span>
                </div>
              </button>

              {/* Pills 2 & 3: When? | Guests */}
              <div className="grid grid-cols-2 md:flex md:items-center gap-2 md:flex-[1.3]">
                <button
                  type="button"
                  onClick={() => onOpenSheet("when")}
                  aria-label="Select travel dates"
                  className="min-h-[44px] w-full md:flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition active:scale-[0.99] cursor-pointer min-w-0"
                >
                  <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none mb-0.5">
                      When
                    </span>
                    <span
                      className={`block text-xs sm:text-sm truncate ${
                        whenDisplay
                          ? "font-semibold text-slate-900 dark:text-white"
                          : "font-medium text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {whenDisplay || "When?"}
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenSheet("guests")}
                  aria-label="Select guests"
                  className="min-h-[44px] w-full md:flex-1 flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 text-left transition active:scale-[0.99] cursor-pointer min-w-0"
                >
                  <Users className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none mb-0.5">
                      Travelers
                    </span>
                    <span
                      className={`block text-xs sm:text-sm truncate ${
                        guestsDisplay
                          ? "font-semibold text-slate-900 dark:text-white"
                          : "font-medium text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {guestsDisplay || "Guests"}
                    </span>
                  </div>
                </button>
              </div>

              {/* Primary Search CTA */}
              <button
                type="button"
                onClick={handleDirectSearch}
                className="min-h-[44px] w-full md:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/25 transition active:scale-95 cursor-pointer shrink-0"
              >
                <Search className="w-4 h-4" />
                <span>Search {searchState.category}</span>
              </button>
            </div>

            {/* Quick Filter Chips below search */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
              <button
                type="button"
                onClick={() => router.push("/packages?budget=10000")}
                className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-slate-700 text-[11px] font-medium px-3 py-1.5 rounded-full flex items-center gap-1.5 whitespace-nowrap active:scale-95 transition cursor-pointer shrink-0"
              >
                <span>🔥</span>
                <span>Under ₹10k</span>
              </button>

              <button
                type="button"
                onClick={() => router.push("/packages?weekend=true")}
                className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-slate-700 text-[11px] font-medium px-3 py-1.5 rounded-full flex items-center gap-1.5 whitespace-nowrap active:scale-95 transition cursor-pointer shrink-0"
              >
                <span>⚡</span>
                <span>Weekend from Delhi</span>
              </button>

              <button
                type="button"
                onClick={() => router.push("/packages?search=Rishikesh")}
                className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-slate-700 text-[11px] font-medium px-3 py-1.5 rounded-full flex items-center gap-1.5 whitespace-nowrap active:scale-95 transition cursor-pointer shrink-0"
              >
                <span>🏕️</span>
                <span>Rishikesh</span>
              </button>

              <button
                type="button"
                onClick={() => router.push("/packages?search=Goa")}
                className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-slate-700 text-[11px] font-medium px-3 py-1.5 rounded-full flex items-center gap-1.5 whitespace-nowrap active:scale-95 transition cursor-pointer shrink-0"
              >
                <span>🏖️</span>
                <span>Goa</span>
              </button>

              <button
                type="button"
                onClick={handleAiSurpriseMe}
                className="bg-slate-100 dark:bg-slate-800 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/50 border border-purple-200/70 dark:border-purple-800/60 text-[11px] font-medium px-3 py-1.5 rounded-full flex items-center gap-1.5 whitespace-nowrap active:scale-95 transition cursor-pointer shrink-0"
              >
                <Sparkles className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                <span>AI Surprise Me</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
