"use client"

import { Tag, Wallet, X, Loader2 } from "lucide-react"
import { AvailableCouponItem, BankOfferItem, formatInr } from "./types"

interface OffersPromotionsSectionProps {
  couponInput: string
  appliedCoupon: string
  isApplyingCoupon: boolean
  promoError: string
  promoSuccess: string
  availableCoupons: AvailableCouponItem[]
  bankOffers: BankOfferItem[]
  selectedBankOfferId: string
  walletBalance: number
  applyWallet: boolean
  onChangeCouponInput: (val: string) => void
  onApplyCoupon: () => void
  onRemoveCoupon: () => void
  onSelectCoupon: (code: string) => void
  onSelectBankOffer: (id: string) => void
  onToggleWallet: (checked: boolean) => void
}

export default function OffersPromotionsSection({
  couponInput,
  appliedCoupon,
  isApplyingCoupon,
  promoError,
  promoSuccess,
  availableCoupons,
  bankOffers,
  selectedBankOfferId,
  walletBalance,
  applyWallet,
  onChangeCouponInput,
  onApplyCoupon,
  onRemoveCoupon,
  onSelectCoupon,
  onSelectBankOffer,
  onToggleWallet,
}: OffersPromotionsSectionProps) {
  return (
    <section className="p-5 sm:p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs space-y-4">
      <h3 className="text-base sm:text-lg font-bold text-[var(--text)] font-heading flex items-center gap-2">
        <Tag className="w-4 h-4 text-[var(--accent)]" />
        <span>Offers &amp; Promotions</span>
      </h3>

      {/* Coupon Code Input */}
      <div className="space-y-2">
        <label
          htmlFor="checkout-coupon-input"
          className="block text-xs font-semibold text-[var(--text-secondary)]"
        >
          Have a coupon code?
        </label>

        {!appliedCoupon ? (
          <div className="flex gap-2">
            <input
              id="checkout-coupon-input"
              type="text"
              placeholder="Enter coupon code"
              value={couponInput}
              onChange={(e) => onChangeCouponInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  onApplyCoupon()
                }
              }}
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-sm text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={onApplyCoupon}
              disabled={isApplyingCoupon || !couponInput.trim()}
              className="px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-[var(--on-accent)] text-xs font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              {isApplyingCoupon && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Apply</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--success-soft)] border border-[color:var(--success-border)]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs font-bold text-[var(--success)] tabular-nums">
                {appliedCoupon}
              </span>
              <span className="text-xs text-[var(--text-secondary)] truncate">
                applied
              </span>
            </div>
            <button
              type="button"
              onClick={onRemoveCoupon}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--danger)] hover:underline cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          </div>
        )}

        {promoError && (
          <p className="text-xs text-[var(--danger)] font-medium">{promoError}</p>
        )}
        {promoSuccess && (
          <p className="text-xs text-[var(--success)] font-medium">{promoSuccess}</p>
        )}
      </div>

      {/* Available Coupon Cards */}
      {availableCoupons.length > 0 && !appliedCoupon && (
        <div className="space-y-2 pt-2 border-t border-[var(--border)]">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            Available Offers
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {availableCoupons.map((c) => (
              <button
                key={c.id}
                type="button"
                disabled={isApplyingCoupon}
                onClick={() => onSelectCoupon(c.code)}
                className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--accent)] text-left flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-bold tabular-nums">
                    {c.code}
                  </span>
                  <p className="text-xs font-semibold text-[var(--text)] mt-1 truncate">
                    {c.title}
                  </p>
                  {c.description && (
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {c.description}
                    </p>
                  )}
                </div>
                <span className="text-xs font-bold text-[var(--accent)] shrink-0">
                  Apply
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bank Offers & Wallet */}
      {(bankOffers.length > 0 || walletBalance > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
          {bankOffers.length > 0 && (
            <div className="space-y-1.5">
              <label
                htmlFor="checkout-bank-offer"
                className="block text-xs font-semibold text-[var(--text-secondary)]"
              >
                Bank Offer
              </label>
              <select
                id="checkout-bank-offer"
                value={selectedBankOfferId}
                onChange={(e) => onSelectBankOffer(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
              >
                <option value="">No bank offer selected</option>
                {bankOffers.map((offer) => (
                  <option key={offer.id} value={offer.id}>
                    {offer.bankName} — {offer.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {walletBalance > 0 && (
            <div className="flex items-end">
              <label className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center gap-2.5 text-xs font-semibold text-[var(--text)] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={applyWallet}
                  onChange={(e) => onToggleWallet(e.target.checked)}
                  className="w-4 h-4 rounded accent-[var(--accent)]"
                />
                <Wallet className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span className="truncate">
                  Use Wallet ({formatInr(walletBalance)})
                </span>
              </label>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
