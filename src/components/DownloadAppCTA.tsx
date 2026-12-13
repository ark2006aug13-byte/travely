"use client"

import React, { useEffect, useState } from "react"

export default function DownloadAppCTA() {
  const [appNotice, setAppNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!appNotice) return
    const timer = window.setTimeout(() => setAppNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [appNotice])
  return (
    <section
      aria-label="Download Travelytrip Mobile App"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-6 sm:my-10"
    >
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white p-5 sm:p-8 lg:p-10 shadow-xl border border-blue-900/40">
        {/* Ambient Decorative Glows */}
        <div className="absolute -top-24 -left-24 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 lg:gap-10">
          {/* Left / Main Column: Copy */}
          <div className="flex-1 space-y-3 text-left max-w-2xl">
            <div className="text-xs font-semibold tracking-wider uppercase text-amber-400 flex items-center gap-1.5 mb-1.5">
              <span>📱 EASY MOBILE BOOKING</span>
            </div>

            <h2 className="text-2xl md:text-3xl font-bold tracking-tight leading-tight">
              Your Pocket Travel Assistant.{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-300">
                Anytime, Anywhere.
              </span>
            </h2>

            <p className="text-sm text-slate-300 leading-relaxed font-normal">
              Download the Travelytrip app for exclusive mobile-only deals, offline itineraries, 24/7 on-trip chat support, and real-time gate change alerts.
            </p>

            {/* Feature Highlights Pills */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-4 pt-1">
              <div className="flex items-center gap-1.5 text-xs text-slate-200">
                <span className="text-emerald-400 font-bold">✔</span>
                <span>24/7 On-Trip Chat</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-200">
                <span className="text-emerald-400 font-bold">✔</span>
                <span>Real-Time Updates</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-200">
                <span className="text-emerald-400 font-bold">✔</span>
                <span>Offline Access & Maps</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-200">
                <span className="text-emerald-400 font-bold">✔</span>
                <span>App-Exclusive Offers</span>
              </div>
            </div>
          </div>

          {/* Right Column: Store Badges (Clean & Compact) */}
          <div className="w-full md:w-auto flex flex-col items-stretch sm:items-end gap-2.5 shrink-0 pt-2 md:pt-0">
            <div className="flex flex-row flex-wrap sm:flex-nowrap items-center gap-3">
              {/* Apple App Store */}
              <button
                type="button"
                onClick={() =>
                  setAppNotice("Travelytrip iOS App is launching soon on the Apple App Store. Meanwhile, use Travelytrip seamlessly in Safari or Chrome!")
                }
                className="flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 transition cursor-pointer shadow-sm active:scale-95"
              >
                <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.61-.74 1.03-1.77.91-2.8-.88.04-1.95.59-2.58 1.33-.55.63-.99 1.67-.86 2.67 1 .08 2.01-.52 2.53-1.2" />
                </svg>
                <div className="text-left">
                  <div className="text-[9px] uppercase tracking-wider text-slate-300">Download on</div>
                  <div className="text-xs font-bold leading-tight">App Store</div>
                </div>
              </button>

              {/* Google Play Store */}
              <button
                type="button"
                onClick={() =>
                  setAppNotice("Travelytrip Android App is launching soon on Google Play. Meanwhile, install Travelytrip as a web app from your browser!")
                }
                className="flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 transition cursor-pointer shadow-sm active:scale-95"
              >
                <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                  <path d="M3.609 1.814L13.793 12 3.61 22.186a1.996 1.996 0 0 1-.61-.954V2.768c0-.36.096-.708.267-1.006l.342.052zm11.242 11.244l2.428 2.428-11.83 6.822 9.402-9.25zm0-2.116L5.449 1.69 17.279 8.51l-2.428 2.428zm1.058 1.058l3.197-1.844a1.83 1.83 0 0 0 0-3.167l-3.197-1.843-2.122 2.122 2.122 2.122z" />
                </svg>
                <div className="text-left">
                  <div className="text-[9px] uppercase tracking-wider text-slate-300">Get it on</div>
                  <div className="text-xs font-bold leading-tight">Google Play</div>
                </div>
              </button>
            </div>

            {appNotice && (
              <div
                role="status"
                aria-live="polite"
                className="max-w-sm rounded-xl bg-white/10 border border-blue-400/30 px-3.5 py-2 text-xs text-blue-100 backdrop-blur-sm"
              >
                {appNotice}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
