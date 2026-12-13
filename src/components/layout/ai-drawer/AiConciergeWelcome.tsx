"use client"

import React, { memo, useEffect } from "react"
import { useRouter } from "next/navigation"
import { ChevronRight, Sparkles } from "lucide-react"
import {
  PREFETCH_PACKAGE_URLS,
  STARTER_PROMPT_CARDS,
} from "@/lib/aiConciergeEngine"

const warmedWelcomeRoutes = new Set<string>()

export interface AiConciergeWelcomeProps {
  firstName: string
  onSelectPrompt: (prompt: string) => void
  disabled?: boolean
}

function AiConciergeWelcomeComponent({
  firstName,
  onSelectPrompt,
  disabled = false,
}: AiConciergeWelcomeProps) {
  const router = useRouter()
  const displayName = firstName.trim() || "Explorer"

  // Warm top curated catalog routes as soon as the welcome view mounts
  useEffect(() => {
    if (typeof router.prefetch !== "function") return
    for (const url of PREFETCH_PACKAGE_URLS.slice(0, 4)) {
      if (!url.startsWith("/") || warmedWelcomeRoutes.has(url)) continue
      warmedWelcomeRoutes.add(url)
      router.prefetch(url)
    }
  }, [router])

  return (
    <div className="w-full space-y-3">
      {/* Crisp Concierge Welcome Header Card */}
      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5">
        <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 mb-1">
          <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Instant Trip Concierge</span>
        </div>
        <p className="text-[13px] font-bold text-slate-900 dark:text-white leading-snug">
          Hey {displayName}! Where are we escaping next?
        </p>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mt-1">
          Share your vibe, travel dates &amp; budget — I&apos;ll craft a 3-step plan and match verified Travelytrip packages in seconds.
        </p>
      </div>

      {/* 4 Tappable Starter Prompt Cards */}
      <div className="space-y-2">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 px-0.5">
          Tap a quick trip idea
        </p>
        <div className="grid grid-cols-1 gap-2">
          {STARTER_PROMPT_CARDS.map((card) => (
            <button
              key={card.id}
              type="button"
              disabled={disabled}
              onClick={() => onSelectPrompt(card.prompt)}
              className="group w-full min-h-[44px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-950/20 rounded-2xl p-3 text-left shadow-xs active:scale-[0.98] transition duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed flex items-center gap-3"
            >
              <span
                aria-hidden="true"
                className="w-9 h-9 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-base shrink-0"
              >
                {card.emoji}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-bold text-slate-900 dark:text-white leading-snug group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-150">
                  {card.title}
                </span>
                <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                  <span>{card.vibe}</span>
                  <span
                    aria-hidden="true"
                    className="text-slate-300 dark:text-slate-600"
                  >
                    •
                  </span>
                  <span className="inline-flex items-center font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800 px-1.5 py-0.5 rounded-full leading-none">
                    {card.tag}
                  </span>
                </span>
              </span>
              <ChevronRight
                className="w-4 h-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export const AiConciergeWelcome = memo(AiConciergeWelcomeComponent)
export default AiConciergeWelcome
