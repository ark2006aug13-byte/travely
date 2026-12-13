"use client"

import { Check, Loader2, ShieldCheck, Lock } from "lucide-react"
import {
  AvailableDate,
  CheckoutBreakdown,
  CheckoutPlanType,
  formatCheckoutDate,
  formatInr,
} from "./types"

interface PriceSummarySidebarProps {
  pricePerPerson: number
  travelers: number
  planType: CheckoutPlanType
  breakdown: CheckoutBreakdown
  isUpdatingPricing: boolean
  selectedDate: AvailableDate | null
  isCustomDate: boolean
  customDate: string
  inclusions: string[]
  isBooking: boolean
  canSubmit: boolean
  error: string
  onSubmitBooking: () => void
}

export default function PriceSummarySidebar({
  pricePerPerson,
  travelers,
  planType,
  breakdown,
  isUpdatingPricing,
  selectedDate,
  isCustomDate,
  customDate,
  inclusions,
  isBooking,
  canSubmit,
  error,
  onSubmitBooking,
}: PriceSummarySidebarProps) {
  const totalDiscounts =
    breakdown.fullPayDiscount +
    breakdown.promoDiscount +
    breakdown.bankOfferDiscount +
    breakdown.walletOffset

  const isPlanSyncing = isUpdatingPricing || breakdown.planType !== planType
  const displayPayableNow = isPlanSyncing
    ? planType === "lock999"
      ? Math.min(999, breakdown.grandTotal || 999)
      : breakdown.payableNow
    : breakdown.payableNow

  const ctaLabel = isPlanSyncing
    ? "Updating price..."
    : planType === "lock999"
      ? `Lock Price · Pay ${formatInr(displayPayableNow)}`
      : `Continue to Payment · Pay ${formatInr(displayPayableNow)}`

  return (
    <>
      <div className="space-y-5">
        <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-[var(--text)] font-heading">
              Price Summary
            </h3>
            {isUpdatingPricing && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <Loader2 className="w-3 h-3 animate-spin" />
                Updating
              </span>
            )}
          </div>

          {/* Selected Date Pill */}
          {(selectedDate || (isCustomDate && customDate)) && (
            <div className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[color:var(--accent-border)]">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                {isCustomDate ? "Flexible Departure" : "Selected Batch"}
              </p>
              <p className="text-sm font-semibold text-[var(--text)] mt-0.5">
                {isCustomDate && customDate
                  ? formatCheckoutDate(customDate)
                  : selectedDate
                    ? `${formatCheckoutDate(selectedDate.startDate)} → ${formatCheckoutDate(selectedDate.endDate)}`
                    : ""}
              </p>
            </div>
          )}

          {/* Itemized Breakdown */}
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-[var(--text-secondary)]">
                {formatInr(pricePerPerson)} × {travelers}{" "}
                {travelers === 1 ? "traveler" : "travelers"}
              </span>
              <span className="text-[var(--text)] font-medium tabular-nums">
                {formatInr(breakdown.basePrice)}
              </span>
            </div>

            {breakdown.fullPayDiscount > 0 && (
              <div className="flex justify-between gap-2 text-[var(--success)]">
                <span>Full payment discount</span>
                <span className="font-medium tabular-nums">
                  −{formatInr(breakdown.fullPayDiscount)}
                </span>
              </div>
            )}

            {breakdown.promoDiscount > 0 && (
              <div className="flex justify-between gap-2 text-[var(--success)]">
                <span>Coupon discount</span>
                <span className="font-medium tabular-nums">
                  −{formatInr(breakdown.promoDiscount)}
                </span>
              </div>
            )}

            {breakdown.bankOfferDiscount > 0 && (
              <div className="flex justify-between gap-2 text-[var(--success)]">
                <span>Bank offer discount</span>
                <span className="font-medium tabular-nums">
                  −{formatInr(breakdown.bankOfferDiscount)}
                </span>
              </div>
            )}

            <div className="flex justify-between gap-2">
              <span className="text-[var(--text-secondary)]">GST (5%)</span>
              <span className="text-[var(--text)] tabular-nums">
                {formatInr(breakdown.gstAmount)}
              </span>
            </div>

            {breakdown.tcsAmount > 0 && (
              <div className="flex justify-between gap-2">
                <span className="text-[var(--text-secondary)]">
                  TCS (5% International)
                </span>
                <span className="text-[var(--text)] tabular-nums">
                  {formatInr(breakdown.tcsAmount)}
                </span>
              </div>
            )}

            <div className="flex justify-between gap-2">
              <span className="text-[var(--text-secondary)]">Platform fee (2%)</span>
              <span className="text-[var(--text)] tabular-nums">
                {formatInr(breakdown.platformFee)}
              </span>
            </div>

            {breakdown.walletOffset > 0 && (
              <div className="flex justify-between gap-2 text-[var(--success)]">
                <span>Travelytrip Wallet applied</span>
                <span className="font-medium tabular-nums">
                  −{formatInr(breakdown.walletOffset)}
                </span>
              </div>
            )}
          </div>

          {/* Total & Reconciliation */}
          <div className="pt-3.5 border-t border-[var(--border)] space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-[var(--text)]">
                Total trip cost
              </span>
              <span className="text-lg font-bold text-[var(--text)] tabular-nums">
                {formatInr(breakdown.grandTotal)}
              </span>
            </div>

            {totalDiscounts > 0 && (
              <p className="text-xs font-semibold text-[var(--success)]">
                You save {formatInr(totalDiscounts)} on this booking
              </p>
            )}

            <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1.5 text-xs">
              <div className="flex justify-between font-bold text-[var(--text)]">
                <span>Payable today</span>
                <span className="text-[var(--accent)] tabular-nums">
                  {formatInr(displayPayableNow)}
                </span>
              </div>

              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Remaining balance</span>
                <span className="tabular-nums font-medium">
                  {formatInr(breakdown.balanceDue)}
                </span>
              </div>

              {planType === "lock999" && breakdown.balanceDueDate && (
                <p className="text-[11px] text-[var(--text-muted)] pt-0.5">
                  Balance due by {formatCheckoutDate(breakdown.balanceDueDate)} (15 days before departure)
                </p>
              )}
            </div>
          </div>

          {/* Package Inclusions */}
          {inclusions.length > 0 && (
            <div className="pt-3.5 border-t border-[var(--border)] space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Package Inclusions
              </p>
              <ul className="space-y-1.5">
                {inclusions.slice(0, 6).map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2 text-xs text-[var(--text-secondary)]"
                  >
                    <Check className="w-3.5 h-3.5 text-[var(--success)] mt-0.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-xl bg-[var(--danger-soft)] border border-[color:var(--danger-border)] text-[var(--danger)] text-xs font-medium"
            >
              {error}
            </div>
          )}

          {/* Desktop / Tablet Primary CTA */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onSubmitBooking}
              disabled={isBooking || !canSubmit || isPlanSyncing}
              className="w-full py-3.5 px-5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] font-bold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer shadow-xs"
            >
              {isBooking ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  {planType === "lock999" && <Lock className="w-4 h-4" />}
                  <span>{ctaLabel}</span>
                </>
              )}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-muted)]">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--success)]" />
              <span>Secure checkout · Powered by Razorpay</span>
            </p>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Payment Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--elevated)] border-t border-[var(--border)] px-4 py-3 pb-safe shadow-lg">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-[var(--text-secondary)] font-medium">
              {planType === "lock999" ? "Payable today" : "Total payable"}
            </p>
            <p className="text-lg font-bold text-[var(--text)] tabular-nums leading-tight">
              {formatInr(displayPayableNow)}
            </p>
          </div>

          <button
            type="button"
            onClick={onSubmitBooking}
            disabled={isBooking || !canSubmit || isPlanSyncing}
            className="flex-1 max-w-xs py-3 px-4 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] font-bold text-xs sm:text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {isBooking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing...</span>
              </>
            ) : (
              <>
                {planType === "lock999" && <Lock className="w-3.5 h-3.5 shrink-0" />}
                <span className="truncate">{ctaLabel}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </>
  )
}
