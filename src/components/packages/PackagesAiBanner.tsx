"use client"

import React from "react"
import { cn } from "@/lib/utils"

export interface PackagesAiBannerProps {
  destination?: string
  className?: string
}

/**
 * High-contrast Slate/Royal Blue conversion banner placed below the packages grid
 * to launch the Travelytrip AI custom package builder.
 */
export function PackagesAiBanner({
  destination,
  className,
}: PackagesAiBannerProps) {
  const handleBuildCustomPackage = () => {
    const cleanDestination = destination?.trim() || undefined
    const promptMessage = cleanDestination
      ? `Build a custom ${cleanDestination} travel package for my budget, dates, and group size.`
      : "Help me build a custom travel package based on my budget, dates, and group size:"

    window.dispatchEvent(
      new CustomEvent("open-travely-ai", {
        detail: {
          destination: cleanDestination,
          message: promptMessage,
          autoSubmit: false,
        },
      })
    )
  }

  return (
    <section
      aria-label="Custom AI package builder"
      className={cn(
        "mx-4 md:mx-0 mt-5 mb-4 bg-gradient-to-r from-slate-900 via-blue-900 to-blue-700 rounded-2xl p-4 text-white shadow-md",
        className
      )}
    >
      <h2 className="text-sm font-bold text-white">
        Didn&apos;t find your exact itinerary?
      </h2>
      <p className="text-xs text-blue-100 mt-1 leading-relaxed">
        Tell our AI your budget, dates &amp; group size to build a custom package in 10 seconds.
      </p>
      <button
        type="button"
        onClick={handleBuildCustomPackage}
        className="mt-3 bg-white hover:bg-blue-50 text-blue-900 font-bold text-xs px-4 py-2 rounded-full active:scale-95 transition cursor-pointer inline-flex items-center gap-1 shadow-xs"
      >
        ✨ Build Custom Package
      </button>
    </section>
  )
}

export default PackagesAiBanner
