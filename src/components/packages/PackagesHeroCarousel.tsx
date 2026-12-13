"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

export interface PackageHeroSlide {
  destination: string
  title: string
  duration: string
  price: number
  originalPrice: number
  slug: string
  image: string
  badge?: string
}

export interface PackagesHeroCarouselProps {
  slides?: PackageHeroSlide[]
  autoPlayMs?: number
  className?: string
}

const FALLBACK_HERO_IMAGE =
  "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80"

export const DEFAULT_PACKAGE_HERO_SLIDES: PackageHeroSlide[] = [
  {
    destination: "Maldives",
    title: "Maldives Overwater Lagoon Retreat & Luxury Villa",
    duration: "5D / 4N",
    price: 49999,
    originalPrice: 64999,
    slug: "maldives-paradise-island-escape",
    badge: "🔥 FLAT ₹15,000 OFF",
    image:
      "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=2000&q=90",
  },
  {
    destination: "Swiss Alps",
    title: "Swiss Alps Scenic Rail & Mountain Villages",
    duration: "6D / 5N",
    price: 89999,
    originalPrice: 114999,
    slug: "swiss-alps-magic",
    badge: "🔥 FLAT ₹15,000 OFF",
    image:
      "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=2000&q=90",
  },
  {
    destination: "Bali",
    title: "Bali Tropical Cascades & Sacred Rice Terraces",
    duration: "7D / 6N",
    price: 34999,
    originalPrice: 44999,
    slug: "bali-tropical-paradise-7-days",
    badge: "🔥 FLAT ₹15,000 OFF",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=2000&q=90",
  },
  {
    destination: "Kerala",
    title: "Kerala Backwaters Houseboat & Munnar Tea Hills",
    duration: "5D / 4N",
    price: 18999,
    originalPrice: 24999,
    slug: "kerala-backwaters-beach-escape",
    badge: "🔥 FLAT ₹15,000 OFF",
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=2000&q=90",
  },
  {
    destination: "Rishikesh",
    title: "Rishikesh Himalayan Camp & White Water Rafting",
    duration: "3D / 2N",
    price: 7999,
    originalPrice: 10999,
    slug: "rishkesh-wandrers-1780508054425",
    badge: "🔥 FLAT ₹15,000 OFF",
    image:
      "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=2000&q=90",
  },
]

const INITIAL_URGENCY_SECONDS = 3 * 3600 + 42 * 60 + 18

function formatUrgencyCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds)
  const hrs = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  const pad = (n: number) => String(n).padStart(2, "0")
  return `⏳ Ends in ${pad(hrs)}h : ${pad(mins)}m : ${pad(secs)}s`
}

export function PackagesHeroCarousel({
  slides = DEFAULT_PACKAGE_HERO_SLIDES,
  autoPlayMs = 4500,
  className,
}: PackagesHeroCarouselProps) {
  const safeSlides = slides.length > 0 ? slides : DEFAULT_PACKAGE_HERO_SLIDES
  const [slideIdx, setSlideIdx] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({})
  const [urgencySeconds, setUrgencySeconds] = useState(INITIAL_URGENCY_SECONDS)
  const touchStartXRef = useRef<number | null>(null)

  const currentIdx = slideIdx < safeSlides.length ? slideIdx : 0
  const activeSlide = safeSlides[currentIdx]

  useEffect(() => {
    const timer = setInterval(() => {
      setUrgencySeconds((prev) =>
        prev > 1 ? prev - 1 : INITIAL_URGENCY_SECONDS
      )
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (isPaused || safeSlides.length <= 1 || autoPlayMs <= 0) return
    const interval = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % safeSlides.length)
    }, autoPlayMs)
    return () => clearInterval(interval)
  }, [isPaused, safeSlides.length, autoPlayMs])

  const goToNext = () => {
    setSlideIdx((prev) => (prev + 1) % safeSlides.length)
  }

  const goToPrev = () => {
    setSlideIdx((prev) => (prev === 0 ? safeSlides.length - 1 : prev - 1))
  }

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null
  }

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartXRef.current === null || safeSlides.length <= 1) return
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current
    const deltaX = endX - touchStartXRef.current
    touchStartXRef.current = null
    if (Math.abs(deltaX) < 36) return
    if (deltaX < 0) goToNext()
    else goToPrev()
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured holiday packages"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={cn(
        "mx-4 md:mx-0 mt-2 rounded-2xl overflow-hidden relative h-[140px] md:h-[180px] bg-slate-900 border border-slate-200/70 dark:border-slate-800 shadow-sm select-none group",
        className
      )}
    >
      {/* Background Slide Media */}
      {safeSlides.map((slide, idx) => {
        const isCurrent = idx === currentIdx
        const imageSrc = failedImages[slide.slug]
          ? FALLBACK_HERO_IMAGE
          : slide.image || FALLBACK_HERO_IMAGE

        return (
          <div
            key={slide.slug}
            aria-hidden={!isCurrent}
            className={cn(
              "absolute inset-0 transition-opacity duration-700 ease-out",
              isCurrent
                ? "opacity-100"
                : "opacity-0 pointer-events-none"
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- Hero slides may use external Unsplash or provider URLs with graceful onError fallback */}
            <img
              src={imageSrc}
              alt={slide.title}
              loading={idx === 0 ? "eager" : "lazy"}
              decoding="async"
              onError={() => {
                setFailedImages((prev) =>
                  prev[slide.slug] ? prev : { ...prev, [slide.slug]: true }
                )
              }}
              className="w-full h-full object-cover"
            />
          </div>
        )
      })}

      {/* Deep Slate Contrast Overlays (Zero pink/rose) */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/65 to-slate-900/20 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent pointer-events-none"
      />

      {/* Foreground Content */}
      <div className="relative z-10 h-full flex flex-col justify-between p-3 md:p-5">
        {/* Top Badge Row: Flat Discount Left + Live 1-Second Ticking Urgency Timer Right */}
        <div className="flex items-center justify-between gap-2">
          <span className="bg-blue-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full tracking-wide uppercase shadow-xs shrink-0">
            {activeSlide.badge ?? "🔥 FLAT ₹15,000 OFF"}
          </span>
          <span
            aria-label="Limited deal countdown timer"
            className="bg-black/70 backdrop-blur-md border border-amber-400/50 text-amber-300 text-[10px] font-bold px-2.5 py-0.5 rounded-full tabular-nums shadow-sm shrink-0"
          >
            {formatUrgencyCountdown(urgencySeconds)}
          </span>
        </div>

        {/* Title, Destination Subtitle & Bottom Action Row */}
        <div>
          <h2 className="text-sm sm:text-lg md:text-xl font-bold text-white font-heading tracking-tight truncate mt-1.5 drop-shadow-sm">
            {activeSlide.title}
          </h2>
          <p className="text-[11px] text-slate-200 font-medium mt-0.5 truncate">
            📍 {activeSlide.destination} • {activeSlide.duration}
          </p>

          <div className="flex items-center justify-between gap-2 mt-2">
            {/* Price & Explore Deal CTA */}
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-base sm:text-lg font-extrabold text-emerald-400 tracking-tight tabular-nums shrink-0">
                ₹{activeSlide.price.toLocaleString("en-IN")}
              </span>
              {activeSlide.originalPrice > activeSlide.price && (
                <span className="text-[10px] sm:text-xs text-slate-300/70 line-through tabular-nums hidden sm:inline shrink-0">
                  ₹{activeSlide.originalPrice.toLocaleString("en-IN")}
                </span>
              )}
              <Link
                href={`/packages/${activeSlide.slug}`}
                className="bg-white hover:bg-slate-100 text-slate-900 font-bold text-[11px] px-3 py-1 rounded-full shadow-sm active:scale-95 transition shrink-0 whitespace-nowrap"
              >
                Explore Deal →
              </Link>
            </div>

            {/* Bottom-Right Pagination Dots + Compact 28x28px Prev/Next Arrows */}
            {safeSlides.length > 1 && (
              <div className="flex items-center gap-1.5 shrink-0">
                <div
                  role="tablist"
                  aria-label="Featured package slides"
                  className="flex items-center gap-1 mr-0.5"
                >
                  {safeSlides.map((slide, idx) => {
                    const isCurrent = idx === currentIdx
                    return (
                      <button
                        key={slide.slug}
                        type="button"
                        role="tab"
                        aria-selected={isCurrent}
                        aria-label={`Go to slide ${idx + 1}: ${slide.destination}`}
                        onClick={() => setSlideIdx(idx)}
                        className={cn(
                          "h-1.5 rounded-full transition-all duration-300 cursor-pointer",
                          isCurrent
                            ? "w-4 bg-white"
                            : "w-1.5 bg-white/45 hover:bg-white/75"
                        )}
                      />
                    )
                  })}
                </div>

                <button
                  type="button"
                  onClick={goToPrev}
                  aria-label="Previous featured package"
                  className="w-7 h-7 bg-black/40 hover:bg-black/65 backdrop-blur-md text-white rounded-full flex items-center justify-center border border-white/15 transition active:scale-95 cursor-pointer shrink-0"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={goToNext}
                  aria-label="Next featured package"
                  className="w-7 h-7 bg-black/40 hover:bg-black/65 backdrop-blur-md text-white rounded-full flex items-center justify-center border border-white/15 transition active:scale-95 cursor-pointer shrink-0"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default PackagesHeroCarousel
