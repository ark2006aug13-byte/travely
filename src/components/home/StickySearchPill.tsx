"use client"

import React, { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Search, SlidersHorizontal } from "lucide-react"
import type {
  SearchFocusSection,
  SmartSearchState,
} from "@/components/home/SmartSearchBottomSheet"
import { formatWhenSummary } from "@/components/home/SmartSearchBottomSheet"

interface StickySearchPillProps {
  searchState: SmartSearchState
  onOpenSheet: (section: SearchFocusSection) => void
  scrollThreshold?: number
}

export default function StickySearchPill({
  searchState,
  onOpenSheet,
  scrollThreshold = 380,
}: StickySearchPillProps) {
  const router = useRouter()
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > scrollThreshold)
    }

    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [scrollThreshold])

  const whereText = searchState.destination.trim() || "Where next?"
  const whenText = formatWhenSummary(searchState) || "Any dates"

  const handleFilterClick = () => {
    const params = new URLSearchParams()
    if (searchState.destination.trim()) {
      params.set("search", searchState.destination.trim())
    }
    const q = params.toString()
    router.push(q ? `/packages?${q}` : "/packages")
  }

  return (
    <div
      aria-hidden={!isVisible}
      className={`fixed top-16 md:top-[72px] inset-x-0 z-30 px-3 pointer-events-none transition-all duration-300 ease-out ${
        isVisible
          ? "translate-y-0 opacity-100"
          : "-translate-y-4 opacity-0"
      }`}
    >
      <div
        className={`bg-white/95 dark:bg-slate-900/95 backdrop-blur-md shadow-lg border border-slate-200 dark:border-slate-700 rounded-full px-4 py-2 mx-auto max-w-[90%] md:max-w-md text-xs font-medium text-slate-700 dark:text-slate-200 flex justify-between items-center ${
          isVisible ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        <button
          type="button"
          tabIndex={isVisible ? 0 : -1}
          onClick={() => onOpenSheet("where")}
          aria-label="Open smart search"
          className="flex-1 min-w-0 flex items-center gap-2 text-left py-1 pr-2 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
        >
          <Search className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span className="truncate">
            <span className="font-semibold text-slate-900 dark:text-white">
              {whereText}
            </span>
            <span className="mx-1.5 text-slate-400">•</span>
            <span className="text-slate-500 dark:text-slate-400">
              {whenText}
            </span>
          </span>
        </button>

        <button
          type="button"
          tabIndex={isVisible ? 0 : -1}
          onClick={handleFilterClick}
          aria-label="Filter packages"
          className="shrink-0 pl-3 ml-1 border-l border-slate-200 dark:border-slate-700 flex items-center gap-1.5 py-1 text-blue-600 dark:text-blue-400 font-semibold hover:text-blue-700 dark:hover:text-blue-300 transition-colors active:scale-95 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Filter</span>
        </button>
      </div>
    </div>
  )
}
