"use client"

import React, { useState, useRef, useEffect } from "react"
import { Sparkles, Compass, ShieldCheck, Zap, ArrowRight, MapPin } from "lucide-react"
import AiPlannerForm, { type AiPlannerTriggerRequest } from "@/components/AiPlannerForm"

export default function AiPlannerPage() {
  const [selectedPrompt, setSelectedPrompt] = useState<AiPlannerTriggerRequest | null>(null)
  const formCardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window === "undefined") return
    const dest = new URLSearchParams(window.location.search).get("destination")?.trim()
    if (!dest) return
    const frame = requestAnimationFrame(() => {
      setSelectedPrompt({
        destination: dest,
        duration: "5 Days / 4 Nights",
        travelStyle: "Adventure & Sightseeing",
        triggerKey: Date.now(),
      })
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  const popularPrompts = [
    { label: "Swiss Alps Panoramic Rail & Villages (6D/5N)", destination: "Interlaken, Switzerland" },
    { label: "Maldives Overwater Lagoon Retreat (5D/4N)", destination: "North Malé, Maldives" },
    { label: "Bali Ubud Waterfalls & Pool Villas (7D/6N)", destination: "Ubud, Bali" },
    { label: "Rishikesh Himalayan Camp & White Water Rafting (3D/2N)", destination: "Rishikesh, India" },
  ]

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] font-sans py-6 sm:py-10 px-4 sm:px-6 lg:px-12">
      <div className="max-w-[1200px] mx-auto space-y-6 sm:space-y-8">
        
        {/* Header Hero Banner */}
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white p-6 sm:p-10 shadow-xl border border-blue-900/40">
          <div className="relative z-10 max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Travelytrip Intelligent Concierge</span>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black font-heading tracking-tight leading-tight">
              AI Trip Planner.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-300">
                Customized for you.
              </span>
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-medium">
              Tell our AI where you want to wander, your target days, and preferred travel vibe. We will design an instant custom itinerary with verified stays, transfers, and local hidden gems.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-300">
              <div className="flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>Instant Itineraries</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Zero Hidden Costs</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-cyan-400" />
                <span>Local Expert Grounding</span>
              </div>
            </div>
          </div>
        </div>

        {/* Unified AI Planner Form Card */}
        <div
          ref={formCardRef}
          className="rounded-2xl sm:rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-xl"
        >
          <div className="border-b border-slate-100 dark:border-slate-800 pb-3 mb-5">
            <h2 className="text-lg sm:text-xl font-black font-heading tracking-tight flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <span>Configure Your Adventure</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select your parameters below to generate a tailored day-by-day travel plan.
            </p>
          </div>

          <AiPlannerForm externalTrigger={selectedPrompt} />

          {/* Quick Inspiration Prompts */}
          <div className="mt-8 pt-5 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Trending Destination Ideas
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {popularPrompts.map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    const duration = p.label.includes("6D")
                      ? "7 Days / 6 Nights"
                      : p.label.includes("3D")
                        ? "3 Days / 2 Nights"
                        : "5 Days / 4 Nights"
                    const travelStyle =
                      p.label.includes("Adventure") || p.label.includes("Rafting")
                        ? "Adventure & Sightseeing"
                        : "Romantic & Relaxing"

                    setSelectedPrompt({
                      destination: p.destination,
                      duration,
                      travelStyle,
                      triggerKey: Date.now(),
                    })
                    formCardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }}
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-500 text-left transition group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <MapPin className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {p.label}
                    </span>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </div>

      </div>
    </div>
  )
}
