"use client"

import React, { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { X, ShieldCheck, CalendarCheck2, Lock, ArrowRight } from "lucide-react"

export interface LockPriceModalDetail {
  title?: string
  slug?: string
  price?: number
}

/**
 * Interactive Bottom Sheet Modal triggered globally via the `"open-lock-price-modal"`
 * custom window event. Explains Travelytrip's ₹999 price-lock guarantee and free cancellation.
 */
export function LockPriceModal() {
  const [isMounted, setIsMounted] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const [detail, setDetail] = useState<LockPriceModalDetail>({})

  const closeModal = useCallback(() => {
    setIsVisible(false)
    const timer = setTimeout(() => {
      setIsMounted(false)
    }, 220)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    const handleOpen = (e: Event) => {
      const customEvent = e as CustomEvent<LockPriceModalDetail>
      setDetail(customEvent.detail ?? {})
      setIsMounted(true)
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsVisible(true)
        })
      })
    }

    window.addEventListener("open-lock-price-modal", handleOpen)
    return () => window.removeEventListener("open-lock-price-modal", handleOpen)
  }, [])

  useEffect(() => {
    if (!isMounted) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeModal()
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [isMounted, closeModal])

  if (!isMounted) return null

  const formattedPrice =
    typeof detail.price === "number" && detail.price > 0
      ? `₹${Math.round(detail.price).toLocaleString("en-IN")}`
      : null

  return (
    <div
      role="presentation"
      onClick={closeModal}
      className={`fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 transition-opacity duration-200 ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lock-price-modal-title"
        onClick={(e) => e.stopPropagation()}
        className={`w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white dark:bg-slate-900 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5 shadow-2xl border border-slate-100 dark:border-slate-800 transition-transform duration-200 ease-out ${
          isVisible ? "translate-y-0 sm:scale-100" : "translate-y-full sm:translate-y-4 sm:scale-95"
        }`}
      >
        {/* Mobile drag handle indicator */}
        <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="lock-price-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white leading-snug"
              >
                Lock Price @ ₹999
              </h2>
              {detail.title && (
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {detail.title}
                  {formattedPrice ? ` • ${formattedPrice}` : ""}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={closeModal}
            aria-label="Close price lock details"
            className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-2 -mt-2 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Core Trust Explanation */}
        <p className="mt-3.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-3.5 border border-slate-100 dark:border-slate-800">
          Reserve your slot today for just ₹999. Pay the rest 7 days before your trip. Free cancellation up to 7 days before departure.
        </p>

        {/* Quick 3-point highlights */}
        <div className="mt-4 space-y-2.5">
          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span className="w-7 h-7 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Lock className="w-3.5 h-3.5" />
            </span>
            <span>Freeze today&apos;s discounted fare with zero price surge</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span className="w-7 h-7 rounded-full bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <CalendarCheck2 className="w-3.5 h-3.5" />
            </span>
            <span>Pay remaining balance flexibly 7 days before departure</span>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
            <span className="w-7 h-7 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
            </span>
            <span>Free cancellation up to 7 days before departure</span>
          </div>
        </div>

        {/* CTA Buttons */}
        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          {detail.slug && (
            <Link
              href={`/packages/${detail.slug}`}
              onClick={closeModal}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98]"
            >
              <span>Lock Slot &amp; View Trip</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
          <button
            type="button"
            onClick={closeModal}
            className={`min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold transition active:scale-[0.98] cursor-pointer ${
              detail.slug
                ? "sm:w-28 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                : "w-full bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100"
            }`}
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  )
}

export default LockPriceModal
