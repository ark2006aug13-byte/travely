"use client"

import { Lock, Check, Sparkles } from "lucide-react"
import { CheckoutBreakdown, CheckoutPlanType, formatInr, formatCheckoutDate } from "./types"

interface PaymentPlanSectionProps {
  planType: CheckoutPlanType
  breakdown: CheckoutBreakdown
  basePrice: number
  isInternational: boolean
  hasAppliedCoupon: boolean
  onSelectPlan: (plan: CheckoutPlanType) => void
}

export default function PaymentPlanSection({
  planType,
  breakdown,
  basePrice,
  isInternational,
  hasAppliedCoupon,
  onSelectPlan,
}: PaymentPlanSectionProps) {
  // Compute clean non-double-counted previews for both options using exact server formula
  const platformFee = breakdown.platformFee || Math.round(basePrice * 0.02)
  const fullDiscountApplies = !hasAppliedCoupon && basePrice >= 1500
  const estimatedFullSubtotal = Math.max(
    0,
    basePrice - (fullDiscountApplies ? 1500 : 0) - breakdown.promoDiscount - breakdown.bankOfferDiscount
  )
  const estimatedFullTax =
    Math.round(estimatedFullSubtotal * 0.05) +
    (isInternational ? Math.round(estimatedFullSubtotal * 0.05) : 0)
  const fullDisplayTotal =
    planType === "full" && breakdown.grandTotal > 0
      ? breakdown.grandTotal
      : Math.max(0, estimatedFullSubtotal + estimatedFullTax + platformFee - breakdown.walletOffset)

  const lockSubtotal = Math.max(
    0,
    basePrice - breakdown.promoDiscount - breakdown.bankOfferDiscount
  )
  const lockTax =
    Math.round(lockSubtotal * 0.05) +
    (isInternational ? Math.round(lockSubtotal * 0.05) : 0)
  const lockTotalBeforeWallet = lockSubtotal + lockTax + platformFee
  const lockDeposit =
    planType === "lock999" && breakdown.depositAmount > 0
      ? breakdown.depositAmount
      : Math.min(999, lockTotalBeforeWallet)
  const lockRemaining =
    planType === "lock999"
      ? breakdown.balanceDue
      : Math.max(0, lockTotalBeforeWallet - lockDeposit)

  const isLockRecommended = lockTotalBeforeWallet > 999

  return (
    <section className="p-5 sm:p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs space-y-4">
      <div>
        <h3 className="text-base sm:text-lg font-bold text-[var(--text)] font-heading">
          Choose Payment Plan
        </h3>
        <p className="text-xs text-[var(--text-secondary)] mt-1">
          Reserve with a low deposit or pay in full to unlock instant savings.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* OPTION 1: LOCK YOUR PRICE */}
        <button
          type="button"
          onClick={() => onSelectPlan("lock999")}
          className={`relative p-4 sm:p-5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
            planType === "lock999"
              ? "border-[var(--accent)] ring-1 ring-[var(--accent)] bg-[var(--accent-soft)]"
              : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[var(--accent)]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                  Lock Your Price
                </span>
              </div>
              {isLockRecommended && (
                <span className="px-2 py-0.5 rounded-full bg-[var(--accent)] text-[var(--on-accent)] text-[10px] font-bold">
                  Recommended
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-1.5">
              <span className="text-xl font-bold text-[var(--text)] tabular-nums">
                {formatInr(planType === "lock999" ? breakdown.payableNow : lockDeposit)}
              </span>
              <span className="text-xs text-[var(--text-secondary)]">today</span>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Remaining balance{" "}
              <strong className="text-[var(--text)] tabular-nums">
                {formatInr(lockRemaining)}
              </strong>{" "}
              payable 15 days before departure
              {planType === "lock999" && breakdown.balanceDueDate
                ? ` (${formatCheckoutDate(breakdown.balanceDueDate)})`
                : ""}
              .
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">
              Flexible seat lock
            </span>
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center ${
                planType === "lock999"
                  ? "bg-[var(--accent)] text-white"
                  : "border border-[var(--border-strong)]"
              }`}
            >
              {planType === "lock999" && <Check className="w-3 h-3" />}
            </span>
          </div>
        </button>

        {/* OPTION 2: PAY IN FULL */}
        <button
          type="button"
          onClick={() => onSelectPlan("full")}
          className={`relative p-4 sm:p-5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-3 ${
            planType === "full"
              ? "border-[var(--accent)] ring-1 ring-[var(--accent)] bg-[var(--accent-soft)]"
              : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
          }`}
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[var(--success)]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
                  Pay In Full
                </span>
              </div>
              {fullDiscountApplies && (
                <span className="px-2 py-0.5 rounded-full bg-[var(--success-soft)] text-[var(--success)] border border-[color:var(--success-border)] text-[10px] font-bold">
                  Save ₹1,500
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-xl font-bold text-[var(--text)] tabular-nums">
                {formatInr(fullDisplayTotal)}
              </span>
              {fullDiscountApplies && (
                <span className="text-xs text-[var(--text-muted)] line-through tabular-nums">
                  {formatInr(fullDisplayTotal + 1500)}
                </span>
              )}
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {fullDiscountApplies
                ? "Includes instant ₹1,500 full-payment discount. Nothing due later."
                : hasAppliedCoupon
                  ? "Pay full amount now with your applied promo coupon. Nothing due later."
                  : "One-time full settlement. Zero remaining balance."}
            </p>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
            <span className="text-[11px] font-medium text-[var(--success)]">
              {fullDiscountApplies ? "Best total price" : "Instant confirmation"}
            </span>
            <span
              className={`w-5 h-5 rounded-full flex items-center justify-center ${
                planType === "full"
                  ? "bg-[var(--accent)] text-white"
                  : "border border-[var(--border-strong)]"
              }`}
            >
              {planType === "full" && <Check className="w-3 h-3" />}
            </span>
          </div>
        </button>
      </div>
    </section>
  )
}
