"use client"

import React, { useId, useMemo, useSyncExternalStore } from "react"
import Link from "next/link"
import {
  ArrowRight,
  Building2,
  Calendar,
  Check,
  Clock,
  Lock,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  computePackagePricing,
  getDepartureBatches,
  getSpecialistInfo,
  type DepartureBatchItem,
  type PackageDetailInput,
  type PackageDetailPricing,
  type SpecialistInfo,
} from "@/lib/packageDetailData"

export type BookingPaymentOption = "lock" | "full"

export const LOCK_DEPOSIT_INR = 999
export const FULL_PAYMENT_DISCOUNT_INR = 1500
export const MIN_TRAVELERS = 1
export const MAX_TRAVELERS = 12

export interface ResolvedDepartureSelection {
  activeBatch: DepartureBatchItem
  effectiveDate: string
  effectiveDateId: string
  displayLabel: string
  isCustomDate: boolean
}

const subscribeNoop = () => () => {}

function getTodayIsoClient(): string {
  return new Date().toISOString().slice(0, 10)
}

function getTodayIsoServer(): string | undefined {
  return undefined
}

function formatIsoDisplayDate(isoDate: string): string {
  if (!isoDate) return "Custom Date"
  const parsed = new Date(`${isoDate}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })
}

export function resolveDepartureSelection(
  batches: DepartureBatchItem[],
  selectedBatch: string,
  customDate: string
): ResolvedDepartureSelection {
  const firstFixed = batches.find((b) => !b.isCustom) ?? batches[0]
  const matched =
    batches.find((b) => b.id === selectedBatch) ??
    firstFixed ?? {
      id: "custom-date",
      dateId: "flexible",
      label: "Custom Date",
      sublabel: "Pick any date",
      dateIso: "",
      isoDate: "",
      endDateIso: "",
      seatsLeft: 8,
      spotsLeft: 8,
      isCustom: true,
    }

  const isCustomDate = Boolean(matched.isCustom)
  const fallbackIso = firstFixed?.dateIso || "2026-11-20"
  const effectiveDate = isCustomDate
    ? customDate || fallbackIso
    : matched.dateIso || fallbackIso
  const effectiveDateId = matched.dateId || firstFixed?.dateId || "flexible"
  const displayLabel = isCustomDate
    ? customDate
      ? `Custom (${formatIsoDisplayDate(customDate)})`
      : "Custom Date"
    : matched.label

  return {
    activeBatch: matched,
    effectiveDate,
    effectiveDateId,
    displayLabel,
    isCustomDate,
  }
}

export interface ProviderTrustSummary {
  businessName: string
  status: string
  baseCity: string | null
  yearsInBusiness: number | null
  avgRating: number
  totalReviews: number
  avgResponseMinutes: number | null
}

export interface PackageCustomizerCardProps {
  pkg: PackageDetailInput
  selectedBatch: string
  onSelectBatch: (batchId: string) => void
  customDate: string
  onCustomDateChange: (isoDate: string) => void
  travelers: number
  onTravelersChange: (count: number) => void
  paymentOption: BookingPaymentOption
  onPaymentOptionChange: (option: BookingPaymentOption) => void
  onOpenQuote: () => void
  onOpenSpecialistChat: () => void
  batches?: DepartureBatchItem[]
  pricing?: PackageDetailPricing
  specialist?: SpecialistInfo
  providerTrust?: ProviderTrustSummary
  /** Pass `"booking-customizer"` ONLY on the mobile inline card to avoid duplicate DOM IDs across mobile/desktop. */
  sectionId?: string
  /** Briefly highlights the card after jumping from the sticky bar Book Now button. */
  isHighlighted?: boolean
  className?: string
}

export function PackageCustomizerCard({
  pkg,
  selectedBatch,
  onSelectBatch,
  customDate,
  onCustomDateChange,
  travelers,
  onTravelersChange,
  paymentOption,
  onPaymentOptionChange,
  onOpenQuote,
  onOpenSpecialistChat,
  batches: batchesProp,
  pricing: pricingProp,
  specialist: specialistProp,
  providerTrust,
  sectionId,
  isHighlighted = false,
  className,
}: PackageCustomizerCardProps) {
  const customDateInputId = useId()
  const todayIso = useSyncExternalStore(
    subscribeNoop,
    getTodayIsoClient,
    getTodayIsoServer
  )

  const batches = useMemo(
    () => batchesProp ?? getDepartureBatches(pkg),
    [batchesProp, pkg]
  )
  const pricing = useMemo(
    () =>
      pricingProp ??
      computePackagePricing(pkg.pricePerPerson, pkg.originalPrice),
    [pricingProp, pkg.pricePerPerson, pkg.originalPrice]
  )
  const specialist = useMemo(
    () => specialistProp ?? getSpecialistInfo(pkg),
    [specialistProp, pkg]
  )

  const clampedTravelers = Math.min(
    MAX_TRAVELERS,
    Math.max(MIN_TRAVELERS, Math.round(travelers) || 2)
  )

  const departure = useMemo(
    () => resolveDepartureSelection(batches, selectedBatch, customDate),
    [batches, selectedBatch, customDate]
  )

  const totalBase = pricing.currentPrice * clampedTravelers
  const remainingAfterLock = Math.max(0, totalBase - LOCK_DEPOSIT_INR)
  const fullPayable = Math.max(0, totalBase - FULL_PAYMENT_DISCOUNT_INR)

  const checkoutParams = new URLSearchParams({
    dateId: departure.effectiveDateId,
    travelers: String(clampedTravelers),
    date: departure.effectiveDate,
    plan: paymentOption === "lock" ? "lock999" : "full",
  })
  const checkoutHref = `/packages/${pkg.slug}/book?${checkoutParams.toString()}`

  return (
    <section
      id={sectionId}
      aria-label="Trip customizer and booking"
      className={cn(sectionId ? "scroll-mt-32" : "", "space-y-4", className)}
    >
      {/* ── Main Interactive Trip Customizer Card ── */}
      <div
        className={cn(
          "bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-sm space-y-5 transition-all duration-300",
          isHighlighted &&
            "ring-2 ring-blue-600/60 border-blue-600 shadow-lg shadow-blue-600/15"
        )}
      >
        {/* Header: Per-Person Deal Price & Savings */}
        <div className="space-y-1.5 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Trip Customizer
            </span>
            {pricing.discountPct > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/70 text-[10px] font-bold">
                {pricing.discountPct}% OFF
              </span>
            )}
          </div>

          <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
            <div className="flex items-baseline">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
                ₹{pricing.currentPrice.toLocaleString("en-IN")}
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">
                / person
              </span>
            </div>

            {pricing.savings > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-slate-400 line-through tabular-nums">
                  ₹{pricing.originalPrice.toLocaleString("en-IN")}
                </span>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  Save ₹{pricing.savings.toLocaleString("en-IN")}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 1. Select Departure Batch */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              Select Departure Batch
            </span>
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {departure.displayLabel}
            </span>
          </div>

          <div
            role="group"
            aria-label="Departure batches"
            className="grid grid-cols-2 gap-2"
          >
            {batches.map((batch) => {
              const isSelected = departure.activeBatch.id === batch.id
              const isLowSeats = !batch.isCustom && batch.seatsLeft <= 5
              return (
                <button
                  key={batch.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectBatch(batch.id)}
                  className={cn(
                    "min-h-[48px] px-3 py-2 rounded-xl border text-left transition-all cursor-pointer active:scale-[0.98] flex flex-col justify-center",
                    isSelected
                      ? "bg-slate-900 dark:bg-blue-600 text-white border-blue-600 ring-1 ring-blue-600/40 shadow-sm"
                      : "bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600"
                  )}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-bold leading-tight truncate">
                      {batch.label}
                    </span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400 dark:text-white" />
                    )}
                  </div>
                  <span
                    className={cn(
                      "text-[10px] font-medium mt-0.5 truncate",
                      isLowSeats
                        ? isSelected
                          ? "text-amber-300"
                          : "text-amber-700 dark:text-amber-400"
                        : isSelected
                          ? "text-slate-300 dark:text-blue-100"
                          : "text-slate-500 dark:text-slate-400"
                    )}
                  >
                    {batch.sublabel}
                  </span>
                </button>
              )
            })}
          </div>

          {departure.isCustomDate && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-1.5">
              <label
                htmlFor={customDateInputId}
                className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between gap-2"
              >
                <span>Choose Preferred Departure Date</span>
                <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                  Flexi / Private
                </span>
              </label>
              <input
                id={customDateInputId}
                type="date"
                value={customDate}
                min={todayIso}
                onChange={(e) => onCustomDateChange(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 tabular-nums"
              />
            </div>
          )}
        </div>

        {/* 2. Travelers Stepper & Live Line-Item Math */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              Travelers
            </span>
            <span className="text-xs font-bold text-slate-900 dark:text-white tabular-nums">
              ₹{pricing.currentPrice.toLocaleString("en-IN")} ×{" "}
              {clampedTravelers} = ₹{totalBase.toLocaleString("en-IN")}
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 p-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              aria-label="Decrease travelers"
              disabled={clampedTravelers <= MIN_TRAVELERS}
              onClick={() =>
                onTravelersChange(Math.max(MIN_TRAVELERS, clampedTravelers - 1))
              }
              className="min-w-[44px] min-h-[44px] rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer active:scale-95"
            >
              <Minus className="w-4 h-4" />
            </button>

            <div className="text-center min-w-0">
              <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                {clampedTravelers}{" "}
                {clampedTravelers === 1 ? "Adult" : "Adults"}
              </span>
              <span className="block text-[10px] font-medium text-slate-500 dark:text-slate-400">
                Twin / Double sharing basis
              </span>
            </div>

            <button
              type="button"
              aria-label="Increase travelers"
              disabled={clampedTravelers >= MAX_TRAVELERS}
              onClick={() =>
                onTravelersChange(Math.min(MAX_TRAVELERS, clampedTravelers + 1))
              }
              className="min-w-[44px] min-h-[44px] rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 3. Payment Option Selector */}
        <div className="space-y-2.5">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
            Choose Payment Option
          </span>

          <div
            role="radiogroup"
            aria-label="Payment option"
            className="space-y-2"
          >
            {/* Option A: Lock Price @ ₹999 */}
            <button
              type="button"
              role="radio"
              aria-checked={paymentOption === "lock"}
              onClick={() => onPaymentOptionChange("lock")}
              className={cn(
                "w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 active:scale-[0.99]",
                paymentOption === "lock"
                  ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/35 ring-1 ring-blue-600/30"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-600"
              )}
            >
              <span
                className={cn(
                  "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors",
                  paymentOption === "lock"
                    ? "border-blue-600 bg-blue-600"
                    : "border-slate-300 dark:border-slate-600"
                )}
              >
                {paymentOption === "lock" && (
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs sm:text-[13px] font-extrabold text-slate-900 dark:text-white">
                    Lock Price @ ₹999 today
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[9px] font-extrabold tracking-wide">
                    FLEXI LOCK
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 tabular-nums leading-snug">
                  Pay remaining ₹{remainingAfterLock.toLocaleString("en-IN")} 7
                  days before trip • 100% refundable
                </p>
              </div>
            </button>

            {/* Option B: Pay Full Now & Save Extra ₹1,500 */}
            <button
              type="button"
              role="radio"
              aria-checked={paymentOption === "full"}
              onClick={() => onPaymentOptionChange("full")}
              className={cn(
                "w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 active:scale-[0.99]",
                paymentOption === "full"
                  ? "border-blue-600 bg-blue-50/70 dark:bg-blue-950/35 ring-1 ring-blue-600/30"
                  : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-600"
              )}
            >
              <span
                className={cn(
                  "w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors",
                  paymentOption === "full"
                    ? "border-blue-600 bg-blue-600"
                    : "border-slate-300 dark:border-slate-600"
                )}
              >
                {paymentOption === "full" && (
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs sm:text-[13px] font-extrabold text-slate-900 dark:text-white">
                    Pay Full Now &amp; Save Extra ₹1,500
                  </span>
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/70 text-[9px] font-extrabold">
                    SAVE ₹1,500
                  </span>
                </div>
                <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-1 tabular-nums leading-snug">
                  Pay ₹{fullPayable.toLocaleString("en-IN")} today • Instant
                  ₹1,500 discount
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* 4. Primary CTA & Single Quote Link */}
        <div className="space-y-2 pt-1">
          <Link
            href={checkoutHref}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 px-4 rounded-xl shadow-md shadow-blue-600/20 w-full flex items-center justify-center gap-2 text-sm min-h-[48px] transition active:scale-[0.98]"
          >
            {paymentOption === "lock" ? (
              <>
                <Lock className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">Proceed to Pay ₹999</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="tabular-nums">
                  Book Now • ₹{fullPayable.toLocaleString("en-IN")}
                </span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </>
            )}
          </Link>

          <button
            type="button"
            onClick={onOpenQuote}
            className="w-full min-h-[44px] py-2 px-3 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>Need customization?</span>
            <span className="underline underline-offset-2 font-bold text-slate-800 dark:text-slate-100">
              Request Custom Quote
            </span>
          </button>
        </div>

        {/* Compact Trust Guarantee */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-[11px] font-medium text-slate-600 dark:text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>
            Verified stays • Free cancellation 7 days prior • Zero hidden fees
          </span>
        </div>
      </div>

      {/* ── Specialist Concierge Help Card (Zero static phone numbers) ── */}
      <div className="bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                {specialist.responseTimeLabel}
              </span>
            </div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              Have questions about permits, weather or customisation?
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Talk directly with {specialist.specialistName} •{" "}
              {specialist.roleSubtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSpecialistChat}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition cursor-pointer active:scale-[0.98]"
        >
          <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>💬 Chat with a {specialist.label}</span>
        </button>
      </div>

      {/* ── Verified Operator Trust Card ── */}
      {(providerTrust || pkg.provider) && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-5 space-y-3 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-800/60 flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Operated by
                </p>
                <h4 className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                  {providerTrust?.businessName || pkg.provider?.businessName}
                </h4>
              </div>
            </div>
            {(providerTrust?.status || pkg.provider?.status) === "VERIFIED" && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 text-[10px] font-bold shrink-0">
                <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                Verified Operator
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
            {providerTrust && providerTrust.totalReviews > 0 ? (
              <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-100">
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                {providerTrust.avgRating.toFixed(1)} ({providerTrust.totalReviews} service reviews)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 font-medium text-slate-600 dark:text-slate-300">
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                KYC Verified Partner
              </span>
            )}
            {providerTrust?.baseCity && (
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3 h-3 text-slate-400" />
                {providerTrust.baseCity}
              </span>
            )}
            {providerTrust?.yearsInBusiness && (
              <span>{providerTrust.yearsInBusiness}+ yrs experience</span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-blue-600 dark:text-blue-400" />
              {providerTrust?.avgResponseMinutes
                ? `~${providerTrust.avgResponseMinutes} min SLA`
                : "Fast operator SLA"}
            </span>
          </div>
        </div>
      )}
    </section>
  )
}

export default PackageCustomizerCard
