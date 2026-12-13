"use client"

import React from "react"

interface StatItem {
  value: string
  label: string
}

const STATS_DATA: StatItem[] = [
  { value: "500K+", label: "Happy Travelers" },
  { value: "1,200+", label: "Handcrafted Trips" },
  { value: "98%", label: "Satisfaction Rate" },
  { value: "24/7", label: "Dedicated Support" },
]

export default function StatsStrip() {
  return (
    <section
      aria-label="Travelytrip Milestones and Statistics"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-6 sm:my-8"
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800 shadow-sm py-5 sm:py-6 px-4 sm:px-8 max-h-[160px] flex items-center">
        {/* Mobile 2x2 Grid, Desktop Inline Row with Dividers */}
        <div className="w-full grid grid-cols-2 md:flex md:items-center md:justify-between gap-y-4 gap-x-2 md:gap-x-0">
          {STATS_DATA.map((stat, index) => (
            <React.Fragment key={stat.label}>
              <div className="flex flex-col items-center justify-center text-center px-2 sm:px-4">
                <span className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {stat.value}
                </span>
                <span className="text-xs sm:text-sm font-normal text-slate-500 dark:text-slate-400 mt-1">
                  {stat.label}
                </span>
              </div>

              {/* Vertical divider on desktop only (between items) */}
              {index < STATS_DATA.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden md:block h-10 w-[1px] bg-slate-100 dark:bg-slate-800 mx-2"
                />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </section>
  )
}
