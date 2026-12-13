"use client"

import React, { useState } from "react"
import {
  BedDouble,
  CheckCircle2,
  ChevronDown,
  Info,
  MapPin,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react"
import {
  SECTION_IDS,
  type PackageDetailInput,
  type StayHighlightItem,
  getConsolidatedInclusions,
  getPackageGalleryImages,
  getStayHighlights,
} from "@/lib/packageDetailData"
import { cn } from "@/lib/utils"

export interface PackageInclusionsAndStaysProps {
  pkg: PackageDetailInput
  className?: string
}

function StayCard({
  stay,
  fallbackUrl,
}: {
  stay: StayHighlightItem
  fallbackUrl: string
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const imageSrc = imgFailed ? fallbackUrl : stay.imageUrl || fallbackUrl

  return (
    <article className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden shadow-xs flex flex-col sm:flex-row">
      {/* Stay Photo */}
      <div className="relative w-full sm:w-44 h-40 sm:h-auto shrink-0 bg-slate-100 dark:bg-slate-800">
        {/* eslint-disable-next-line @next/next/no-img-element -- Curated stay URLs use varied remote hosts with deterministic fallback */}
        <img
          src={imageSrc}
          alt={stay.name}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />

        <span className="absolute top-2.5 left-2.5 bg-slate-900/85 backdrop-blur-md text-white text-[10px] font-semibold px-2.5 py-1 rounded-full">
          {stay.nightsLabel}
        </span>

        {stay.verified && (
          <span className="absolute top-2.5 right-2.5 bg-emerald-600/95 text-white text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 shadow-xs">
            <ShieldCheck className="w-3 h-3" aria-hidden="true" />
            <span>Verified</span>
          </span>
        )}
      </div>

      {/* Stay Details */}
      <div className="p-4 flex-1 min-w-0 space-y-2.5">
        <div className="space-y-1">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60 text-[10px] font-bold">
            {stay.tier}
          </span>
          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
            {stay.name}
          </h3>
          <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <MapPin
              className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0"
              aria-hidden="true"
            />
            <span>{stay.location}</span>
          </p>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {stay.description}
        </p>

        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {stay.amenities.map((amenity) => (
            <span
              key={amenity}
              className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-medium"
            >
              {amenity}
            </span>
          ))}
        </div>
      </div>
    </article>
  )
}

/**
 * Handpicked Stays & Comfort (#stays) + single consolidated What's Included /
 * What's Excluded + Cancellation Assurance (#inclusions) for `/packages/[slug]`.
 */
export function PackageInclusionsAndStays({
  pkg,
  className,
}: PackageInclusionsAndStaysProps) {
  const stays = getStayHighlights(pkg)
  const gallery = getPackageGalleryImages(pkg)
  const consolidated = getConsolidatedInclusions(pkg)

  const [showGuidelines, setShowGuidelines] = useState(false)

  return (
    <div className={cn("px-4 lg:px-0 space-y-8", className)}>
      {/* ── Section: Handpicked Stays & Comfort ── */}
      <section
        id={SECTION_IDS.stays}
        className="scroll-mt-32 pt-6 border-t border-slate-200/80 dark:border-slate-800 space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              Handpicked Stays &amp; Comfort
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Quality-inspected accommodations matched to each stop
            </p>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 text-[11px] font-semibold">
            <BedDouble className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {stays.length} {stays.length === 1 ? "Stay Tier" : "Stay Tiers"}
            </span>
          </span>
        </div>

        <div className="space-y-3">
          {stays.map((stay) => (
            <StayCard
              key={stay.id}
              stay={stay}
              fallbackUrl={gallery.fallbackImage}
            />
          ))}
        </div>
      </section>

      {/* ── Section: Single Consolidated Inclusions, Exclusions & Policy ── */}
      <section
        id={SECTION_IDS.inclusions}
        className="scroll-mt-32 pt-6 border-t border-slate-200/80 dark:border-slate-800 space-y-4"
      >
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            What&apos;s Included &amp; Excluded
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Complete clarity on everything covered in your trip fare
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 items-stretch">
          {/* What's Included Card */}
          <div className="bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-emerald-100 dark:border-emerald-900/40">
              <div className="w-8 h-8 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  What&apos;s Included
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Covered in your package price
                </p>
              </div>
            </div>

            <ul className="space-y-2.5">
              {consolidated.included.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-200"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed font-medium">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* What's Excluded Card (Neutral Slate, Zero Rose/Red) */}
          <div className="bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-slate-200/80 dark:border-slate-800">
              <div className="w-8 h-8 rounded-full bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0">
                <XCircle className="w-4 h-4" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  What&apos;s Excluded
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Self-managed or optional add-ons
                </p>
              </div>
            </div>

            <ul className="space-y-2.5">
              {consolidated.excluded.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300"
                >
                  <XCircle
                    className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span className="leading-relaxed font-medium">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Cancellation Policy & Flexi-Booking Assurance */}
        <div className="bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/60 rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <RotateCcw
                className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Cancellation &amp; Flexi-Booking Policy
              </h3>
            </div>

            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 text-[10px] font-bold">
              <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>Refundable Lock</span>
            </span>
          </div>

          <ul className="space-y-2">
            {consolidated.cancellationSummary.map((line) => (
              <li
                key={line}
                className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200 leading-relaxed"
              >
                <CheckCircle2
                  className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{line}</span>
              </li>
            ))}
          </ul>

          {consolidated.policyHighlights.length > 0 && (
            <div className="pt-2 border-t border-blue-100 dark:border-blue-900/50">
              <button
                type="button"
                onClick={() => setShowGuidelines((prev) => !prev)}
                aria-expanded={showGuidelines}
                className="w-full min-h-[44px] flex items-center justify-between gap-2 text-left text-xs font-semibold text-blue-900 dark:text-blue-200 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
                  <span>Important ID &amp; Traveler Guidelines</span>
                </span>
                <ChevronDown
                  className={cn(
                    "w-4 h-4 text-blue-600 dark:text-blue-400 transition-transform duration-200 shrink-0",
                    showGuidelines && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>

              {showGuidelines && (
                <ul className="pt-1 pb-1 space-y-1.5">
                  {consolidated.policyHighlights.map((note) => (
                    <li
                      key={note}
                      className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed pl-5 relative before:content-['•'] before:absolute before:left-1.5 before:text-blue-600"
                    >
                      {note}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default PackageInclusionsAndStays
