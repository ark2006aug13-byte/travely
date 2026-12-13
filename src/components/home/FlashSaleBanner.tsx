"use client"

import React, { useEffect, useState, useSyncExternalStore } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Check, Copy } from "lucide-react"

interface PromoSlide {
  id: string
  badge: string
  heading: string
  subtext: string
  code: string
  ctaLabel: string
  href: string
  gradientClass: string
}

const PROMO_SLIDES: PromoSlide[] = [
  {
    id: "monsoon-flash",
    badge: "⚡ FLASH SALE",
    heading: "Monsoon Getaways — Flat 25% OFF",
    subtext: "Use code: MONSOON25 on all Himachal & Kerala trips.",
    code: "MONSOON25",
    ctaLabel: "Grab Deal",
    href: "/packages?search=Himachal",
    gradientClass: "from-slate-900 via-blue-900 to-blue-700",
  },
  {
    id: "weekend-flash",
    badge: "🔥 WEEKEND DROP",
    heading: "Short Escapes — Extra ₹1,500 OFF",
    subtext: "Use code: WEEKEND15 on 2D/3D Rishikesh & Jaipur stays.",
    code: "WEEKEND15",
    ctaLabel: "Explore Escapes",
    href: "/packages?weekend=true",
    gradientClass: "from-slate-900 via-blue-900 to-blue-700",
  },
  {
    id: "honeymoon-flash",
    badge: "✨ LIMITED OFFER",
    heading: "Bali & Maldives — Up to 30% OFF",
    subtext: "Use code: ISLAND30 with free candlelight beach dinner.",
    code: "ISLAND30",
    ctaLabel: "View Packages",
    href: "/packages?category=HONEYMOON",
    gradientClass: "from-slate-900 via-blue-900 to-blue-700",
  },
]

const INITIAL_SECONDS_LEFT = 2 * 3600 + 14 * 60 + 7 // 02h : 14m : 07s

export default function FlashSaleBanner() {
  const router = useRouter()
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )
  const [secondsLeft, setSecondsLeft] = useState(INITIAL_SECONDS_LEFT)
  const [activeSlideIdx, setActiveSlideIdx] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)

  useEffect(() => {
    let targetTime = Date.now() + INITIAL_SECONDS_LEFT * 1000
    try {
      const stored = sessionStorage.getItem("travely_monsoon_flash_target")
      if (stored && Number(stored) > Date.now()) {
        targetTime = Number(stored)
      } else {
        sessionStorage.setItem(
          "travely_monsoon_flash_target",
          targetTime.toString()
        )
      }
    } catch {
      // sessionStorage unavailable; fallback to in-memory target
    }

    const updateCountdown = () => {
      const remainingSeconds = Math.max(
        0,
        Math.floor((targetTime - Date.now()) / 1000)
      )
      setSecondsLeft(remainingSeconds)
    }

    const frame = requestAnimationFrame(updateCountdown)
    const interval = setInterval(updateCountdown, 1000)
    return () => {
      cancelAnimationFrame(frame)
      clearInterval(interval)
    }
  }, [])

  // Gentle auto-rotation across promo slides; pause on hover/interaction
  useEffect(() => {
    if (isPaused || PROMO_SLIDES.length <= 1) return
    const timer = setInterval(() => {
      setActiveSlideIdx((prev) => (prev + 1) % PROMO_SLIDES.length)
    }, 6500)
    return () => clearInterval(timer)
  }, [isPaused])

  const pad = (val: number) => val.toString().padStart(2, "0")
  const hours = Math.floor(secondsLeft / 3600)
  const minutes = Math.floor((secondsLeft % 3600) / 60)
  const seconds = secondsLeft % 60
  const formattedCountdown = mounted
    ? `Ends in ${pad(hours)}h : ${pad(minutes)}m : ${pad(seconds)}s`
    : "Ends in 02h : 14m : 07s"

  const activeSlide = PROMO_SLIDES[activeSlideIdx]

  const handleClaimDeal = async () => {
    try {
      await navigator.clipboard?.writeText(activeSlide.code)
      setCopiedCode(activeSlide.code)
    } catch {
      // clipboard permission optional
    }
    router.push(activeSlide.href)
  }

  return (
    <section
      aria-label="Promotional Flash Sale"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={`bg-gradient-to-r ${activeSlide.gradientClass} rounded-2xl p-3.5 sm:p-5 text-white shadow-lg relative overflow-hidden mx-4 md:mx-0 my-3 transition-colors duration-500`}
    >
      {/* Subtle Decorative Radial Accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-8 -top-10 w-36 h-36 rounded-full bg-white/10 blur-xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-10 -bottom-12 w-32 h-32 rounded-full bg-blue-400/20 blur-xl"
      />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          {/* Top Row: Badge + Clean Tabular Sans Countdown Pill */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-blue-500/30 border border-blue-400/30 text-blue-100 text-[10px] font-bold px-2 py-0.5 rounded-full tracking-wider uppercase inline-flex items-center gap-1">
              <span>{activeSlide.badge}</span>
            </span>

            <span className="bg-black/30 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-full tabular-nums font-sans">
              {formattedCountdown}
            </span>
          </div>

          {/* Heading & Subtext */}
          <h3 className="text-base sm:text-lg font-bold leading-snug tracking-tight">
            {activeSlide.heading}
          </h3>
          <p className="text-xs text-white/90 leading-relaxed">
            {activeSlide.subtext}
          </p>
        </div>

        {/* Action Pill + Slide Switcher */}
        <div className="flex items-center justify-between sm:flex-col sm:items-end gap-3 shrink-0">
          <button
            type="button"
            onClick={handleClaimDeal}
            className="bg-white text-blue-800 font-bold text-xs px-3.5 py-1.5 rounded-full shadow-sm mt-2.5 sm:mt-0 inline-flex items-center gap-1 hover:bg-blue-50 active:scale-95 transition cursor-pointer min-h-[36px]"
          >
            {copiedCode === activeSlide.code ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Code Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3 h-3 opacity-80" />
                <span>{activeSlide.ctaLabel}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>

          {/* Subtle Carousel Dots */}
          <div
            className="flex items-center gap-1.5 mt-2.5 sm:mt-0"
            role="tablist"
            aria-label="Promotional offers"
          >
            {PROMO_SLIDES.map((slide, idx) => {
              const isCurrent = idx === activeSlideIdx
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`Promo slide ${idx + 1}: ${slide.heading}`}
                  onClick={() => {
                    setIsPaused(true)
                    setActiveSlideIdx(idx)
                  }}
                  className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                    isCurrent ? "w-5 bg-white" : "w-1.5 bg-white/45 hover:bg-white/75"
                  }`}
                />
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
