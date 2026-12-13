"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, X } from "lucide-react"
import { DEFAULT_PACKAGE_FALLBACK_IMAGES } from "@/lib/packageDetailData"
import { cn } from "@/lib/utils"

export interface PackagePhotoLightboxProps {
  isOpen: boolean
  images: string[]
  title: string
  activeIndex?: number
  initialIndex?: number
  fallbackImage?: string
  onIndexChange?: (index: number) => void
  onClose: () => void
}

/**
 * Fullscreen mobile-first photo gallery lightbox (`z-[110]`).
 * Supports keyboard navigation (Escape / ArrowLeft / ArrowRight), touch swipe,
 * thumbnail switcher, resilient image error fallback, and accessible 44px targets.
 */
export function PackagePhotoLightbox({
  isOpen,
  images,
  title,
  activeIndex,
  initialIndex = 0,
  fallbackImage,
  onIndexChange,
  onClose,
}: PackagePhotoLightboxProps) {
  const [internalIndex, setInternalIndex] = useState(initialIndex)
  const [wasOpen, setWasOpen] = useState(isOpen)
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({})
  const touchStartXRef = useRef<number | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  if (isOpen !== wasOpen) {
    setWasOpen(isOpen)
    if (isOpen && activeIndex === undefined) {
      setInternalIndex(initialIndex)
    }
  }

  const defaultFallback = fallbackImage || DEFAULT_PACKAGE_FALLBACK_IMAGES[0]
  const sanitizedImages = images
    .map((url) => url?.trim())
    .filter((url): url is string => Boolean(url))
  const gallery = sanitizedImages.length > 0 ? sanitizedImages : [defaultFallback]
  const totalImages = gallery.length

  const rawIndex = activeIndex !== undefined ? activeIndex : internalIndex
  const safeIndex = ((rawIndex % totalImages) + totalImages) % totalImages

  const setCurrentIndex = useCallback(
    (nextIndex: number) => {
      const normalized = ((nextIndex % totalImages) + totalImages) % totalImages
      if (activeIndex === undefined) {
        setInternalIndex(normalized)
      }
      onIndexChange?.(normalized)
    },
    [activeIndex, onIndexChange, totalImages]
  )

  const handlePrev = useCallback(() => {
    setCurrentIndex(safeIndex - 1)
  }, [safeIndex, setCurrentIndex])

  const handleNext = useCallback(() => {
    setCurrentIndex(safeIndex + 1)
  }, [safeIndex, setCurrentIndex])

  const resolveImageSrc = (url: string, idx: number) => {
    if (!url || failedUrls[url]) {
      return (
        fallbackImage ||
        DEFAULT_PACKAGE_FALLBACK_IMAGES[idx % DEFAULT_PACKAGE_FALLBACK_IMAGES.length]
      )
    }
    return url
  }

  const markUrlFailed = (url: string) => {
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }))
  }

  useEffect(() => {
    if (!isOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const frame = requestAnimationFrame(() => {
      closeButtonRef.current?.focus()
    })

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        onClose()
      } else if (event.key === "ArrowLeft" && totalImages > 1) {
        event.preventDefault()
        handlePrev()
      } else if (event.key === "ArrowRight" && totalImages > 1) {
        event.preventDefault()
        handleNext()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      cancelAnimationFrame(frame)
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen, onClose, handlePrev, handleNext, totalImages])

  if (!isOpen) return null

  const activeUrl = gallery[safeIndex]
  const activeSrc = resolveImageSrc(activeUrl, safeIndex)

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} photo gallery`}
      onClick={onClose}
      className="fixed inset-0 z-[110] bg-black/95 backdrop-blur-xl flex flex-col justify-between p-4 sm:p-6 animate-backdrop-fade"
    >
      {/* Top Bar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl mx-auto flex items-center justify-between gap-3 pb-3 border-b border-white/10 text-white"
      >
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-white truncate">{title}</p>
          <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
            {safeIndex + 1} / {totalImages}
          </p>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close photo gallery"
          className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition active:scale-95 cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Center Stage Image */}
      <div
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => {
          touchStartXRef.current = e.touches[0]?.clientX ?? null
        }}
        onTouchEnd={(e) => {
          if (touchStartXRef.current === null || totalImages <= 1) return
          const endX = e.changedTouches[0]?.clientX
          if (typeof endX === "number") {
            const deltaX = endX - touchStartXRef.current
            if (deltaX > 45) handlePrev()
            else if (deltaX < -45) handleNext()
          }
          touchStartXRef.current = null
        }}
        className="relative flex-1 w-full max-w-4xl mx-auto flex items-center justify-center my-4 overflow-hidden select-none"
      >
        {totalImages > 1 && (
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous photo"
            className="absolute left-1 sm:left-3 z-10 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-lg"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}

        {/* eslint-disable-next-line @next/next/no-img-element -- Package gallery URLs come from varied external hosts and rely on onError fallback */}
        <img
          src={activeSrc}
          alt={`${title} — photo ${safeIndex + 1} of ${totalImages}`}
          onError={() => markUrlFailed(activeUrl)}
          className="max-h-[70vh] max-w-full rounded-2xl object-contain shadow-2xl"
        />

        {totalImages > 1 && (
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next photo"
            className="absolute right-1 sm:right-3 z-10 w-11 h-11 rounded-full bg-black/60 hover:bg-black/80 border border-white/20 text-white flex items-center justify-center transition active:scale-95 cursor-pointer shadow-lg"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Bottom Thumbnail Strip */}
      {totalImages > 1 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-4xl mx-auto flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar py-2 px-1"
        >
          {gallery.map((url, idx) => {
            const isSelected = idx === safeIndex
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`View photo ${idx + 1}`}
                aria-current={isSelected ? "true" : undefined}
                className={cn(
                  "shrink-0 w-14 h-14 rounded-xl overflow-hidden border-2 transition cursor-pointer focus:outline-none",
                  isSelected
                    ? "border-amber-400 ring-2 ring-amber-400/30 opacity-100 scale-105"
                    : "border-white/15 opacity-55 hover:opacity-90"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- Thumbnail gallery supports arbitrary external URLs with error fallback */}
                <img
                  src={resolveImageSrc(url, idx)}
                  alt={`${title} thumbnail ${idx + 1}`}
                  onError={() => markUrlFailed(url)}
                  className="w-full h-full object-cover"
                />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default PackagePhotoLightbox
