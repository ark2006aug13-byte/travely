"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Phone,
  Mail,
  Building2,
  FileText,
  CreditCard,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  X,
  Printer,
  ShieldAlert,
  Ban,
} from "lucide-react"

type RazorpayResponse = {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

type WindowWithRazorpay = Window & {
  Razorpay?: new (options: Record<string, unknown>) => { open: () => void }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false)
  if ((window as WindowWithRazorpay).Razorpay) return Promise.resolve(true)

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    )
    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true })
      existing.addEventListener("error", () => resolve(false), { once: true })
      return
    }
    const script = document.createElement("script")
    script.src = "https://checkout.razorpay.com/v1/checkout.js"
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export function PrintVoucherButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-xs font-semibold transition-colors cursor-pointer print:hidden"
    >
      <Printer className="w-4 h-4" />
      <span>Print / Save PDF</span>
    </button>
  )
}

export type BookingDisputeSummary = {
  id: string
  referenceCode: string
  category: string
  status: string
  createdAt: string
  resolutionNotes: string | null
  refundAmount: number | null
}

type Props = {
  booking: {
    id: string
    status: string
    planType: string
    totalAmount: number
    paidAmount: number
    balanceDue: number
    balanceDueDate: string | null
    packageTitle: string
    packageSlug: string
    departureDate: string
  }
  provider: {
    businessName: string
    phone: string | null
    email: string | null
    baseCity: string | null
  }
  disputes?: BookingDisputeSummary[]
  user?: {
    name?: string | null
    email?: string | null
  }
  variant?: "bookings" | "confirmation"
}

const DISPUTE_CATEGORIES = [
  "Operator Unresponsive",
  "Itinerary / Stay Mismatch",
  "Safety or Quality Concern",
  "Billing / Refund Issue",
  "Other",
] as const

const disputeStatusStyles: Record<string, string> = {
  OPEN: "bg-[var(--danger-soft)] text-[var(--danger)] border-[color:var(--danger-border)]",
  UNDER_REVIEW: "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]",
  ESCALATED: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  RESOLVED: "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]",
}

export default function BookingActionsClient({
  booking,
  provider,
  disputes: initialDisputes = [],
  user,
  variant = "bookings",
}: Props) {
  const router = useRouter()
  const [disputes, setDisputes] = useState<BookingDisputeSummary[]>(initialDisputes)
  const [payingBalance, setPayingBalance] = useState(false)
  const [balanceSuccess, setBalanceSuccess] = useState(false)
  const [actionError, setActionError] = useState("")

  const [disputeOpen, setDisputeOpen] = useState(false)
  const [category, setCategory] = useState<string>(DISPUTE_CATEGORIES[0])
  const [description, setDescription] = useState("")
  const [submittingDispute, setSubmittingDispute] = useState(false)
  const [disputeSuccessCode, setDisputeSuccessCode] = useState<string | null>(null)

  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [cancelResult, setCancelResult] = useState<string | null>(null)

  const showBalanceButton =
    booking.status === "CONFIRMED" &&
    booking.planType === "lock999" &&
    booking.balanceDue > 0 &&
    !balanceSuccess

  const handlePayBalance = async () => {
    setActionError("")
    setPayingBalance(true)
    try {
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          paymentStage: "BALANCE",
        }),
      })

      const orderData = await orderRes.json().catch(() => ({}))
      if (!orderRes.ok) {
        setActionError(orderData.error || "Failed to initialize balance payment.")
        setPayingBalance(false)
        return
      }

      if (orderData.zeroAmount) {
        const verifyRes = await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookingId: booking.id,
            isZeroAmount: true,
            paymentStage: "BALANCE",
          }),
        })
        if (!verifyRes.ok) {
          const vErr = await verifyRes.json().catch(() => ({}))
          setActionError(vErr.error || "Balance verification failed.")
          setPayingBalance(false)
          return
        }
        setBalanceSuccess(true)
        setPayingBalance(false)
        router.refresh()
        return
      }

      const loaded = await loadRazorpayScript()
      const RazorpayCtor = (window as WindowWithRazorpay).Razorpay
      if (!loaded || !RazorpayCtor) {
        setActionError("Razorpay checkout failed to load. Please retry.")
        setPayingBalance(false)
        return
      }

      const checkoutAccent =
        getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#0053e6"

      const rzp = new RazorpayCtor({
        key: orderData.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "Travelytrip",
        description: `${booking.packageTitle} (Remaining Balance)`,
        order_id: orderData.orderId,
        prefill: {
          name: user?.name ?? undefined,
          email: user?.email ?? undefined,
        },
        theme: { color: checkoutAccent },
        handler: async (response: RazorpayResponse) => {
          const verifyRes = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              bookingId: booking.id,
              paymentStage: "BALANCE",
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              isZeroAmount: false,
            }),
          })
          if (verifyRes.ok) {
            setBalanceSuccess(true)
            router.refresh()
          } else {
            const vErr = await verifyRes.json().catch(() => ({}))
            setActionError(vErr.error || "Payment verification failed. Contact support.")
          }
          setPayingBalance(false)
        },
        modal: {
          ondismiss: () => setPayingBalance(false),
        },
      })

      rzp.open()
    } catch {
      setActionError("Network error while processing balance payment.")
      setPayingBalance(false)
    }
  }

  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault()
    setActionError("")
    if (description.trim().length < 15) {
      setActionError("Please describe the issue in at least 15 characters.")
      return
    }

    setSubmittingDispute(true)
    try {
      const res = await fetch("/api/disputes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          category,
          description: description.trim(),
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setActionError(data.error || "Could not submit issue report.")
        return
      }

      if (data.dispute) {
        setDisputes((prev) => [
          {
            id: data.dispute.id,
            referenceCode: data.dispute.referenceCode,
            category: data.dispute.category,
            status: data.dispute.status,
            createdAt: data.dispute.createdAt || new Date().toISOString(),
            resolutionNotes: null,
            refundAmount: null,
          },
          ...prev,
        ])
        setDisputeSuccessCode(data.dispute.referenceCode)
      }
      setDescription("")
      setDisputeOpen(false)
      router.refresh()
    } catch {
      setActionError("Network error while submitting issue.")
    } finally {
      setSubmittingDispute(false)
    }
  }

  const handleCancelBooking = async () => {
    setActionError("")
    setCancelling(true)
    try {
      const res = await fetch("/api/bookings/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: booking.id }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setActionError(data.error || "Unable to cancel booking.")
        return
      }
      setCancelConfirmOpen(false)
      const refundTotal = data.refund?.totalRefund ?? 0
      setCancelResult(
        refundTotal > 0
          ? `Booking cancelled. Refund of ₹${Number(refundTotal).toLocaleString("en-IN")} initiated (${data.refund?.slabLabel || ""}).`
          : `Booking cancelled (${data.refund?.slabLabel || "No refund applicable"}).`
      )
      router.refresh()
    } catch {
      setActionError("Network error while cancelling booking.")
    } finally {
      setCancelling(false)
    }
  }

  const isConfirmedOrCompleted =
    booking.status === "CONFIRMED" || booking.status === "COMPLETED"

  return (
    <div className="space-y-3">
      {/* Direct Operator Contact (Unlocked on CONFIRMED / COMPLETED) */}
      {isConfirmedOrCompleted && (
        <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <span className="text-xs font-bold text-[var(--text)]">
                Direct Operator Contact: {provider.businessName}
              </span>
              {provider.baseCity && (
                <span className="text-[11px] text-[var(--text-muted)]">
                  · {provider.baseCity}
                </span>
              )}
            </div>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[var(--success-soft)] text-[var(--success)] border border-[color:var(--success-border)]">
              Unlocked
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            {provider.phone && (
              <a
                href={`tel:${provider.phone}`}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)] hover:underline"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{provider.phone}</span>
              </a>
            )}
            {provider.email && (
              <a
                href={`mailto:${provider.email}`}
                className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--accent)]"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>{provider.email}</span>
              </a>
            )}
            {!provider.phone && !provider.email && (
              <span className="text-[var(--text-muted)]">
                Contact support via Report Issue if operator details are missing.
              </span>
            )}
          </div>
        </div>
      )}

      {/* Action Buttons Row */}
      {isConfirmedOrCompleted && (
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={`/bookings/${booking.id}/voucher`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text)] transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>View Voucher</span>
          </Link>

          {showBalanceButton && (
            <button
              type="button"
              disabled={payingBalance}
              onClick={handlePayBalance}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-xs font-bold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {payingBalance ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CreditCard className="w-3.5 h-3.5" />
              )}
              <span>
                Pay Remaining Balance (₹{booking.balanceDue.toLocaleString("en-IN")})
              </span>
            </button>
          )}

          {variant === "bookings" && (
            <button
              type="button"
              onClick={() => {
                setDisputeOpen((prev) => !prev)
                setActionError("")
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[color:var(--warning-border)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--warning)] transition-colors cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Report Issue</span>
            </button>
          )}

          {variant === "bookings" && booking.status === "CONFIRMED" && (
            <button
              type="button"
              onClick={() => setCancelConfirmOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] text-xs font-medium text-[var(--text-muted)] hover:text-[var(--danger)] hover:border-[color:var(--danger-border)] transition-colors cursor-pointer ml-auto"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>Cancel Booking</span>
            </button>
          )}
        </div>
      )}

      {booking.status === "PENDING" && variant === "bookings" && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-[var(--text-muted)] text-xs">
            Awaiting payment confirmation.
          </p>
          <button
            type="button"
            onClick={() => setCancelConfirmOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--danger)] cursor-pointer"
          >
            Cancel Pending
          </button>
        </div>
      )}

      {/* Feedback Banners */}
      {balanceSuccess && (
        <div className="p-3 rounded-xl bg-[var(--success-soft)] border border-[color:var(--success-border)] text-xs text-[var(--success)] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Remaining balance paid! Your booking is now 100% settled.</span>
        </div>
      )}

      {disputeSuccessCode && (
        <div className="p-3 rounded-xl bg-[var(--success-soft)] border border-[color:var(--success-border)] text-xs text-[var(--success)] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            Dispute ticket <strong className="font-sans tabular-nums">{disputeSuccessCode}</strong> raised. Our support team will review it shortly.
          </span>
        </div>
      )}

      {cancelResult && (
        <div className="p-3 rounded-xl bg-[var(--info-soft)] border border-[color:var(--info-border)] text-xs text-[var(--info)] font-medium">
          {cancelResult}
        </div>
      )}

      {actionError && (
        <p className="text-xs text-[var(--danger)] font-medium">{actionError}</p>
      )}

      {/* Cancel Confirmation Box */}
      {cancelConfirmOpen && (
        <div className="p-4 rounded-xl border border-[color:var(--danger-border)] bg-[var(--danger-soft)] space-y-2.5 text-xs">
          <p className="font-semibold text-[var(--danger)]">
            Cancel this booking for {booking.packageTitle}?
          </p>
          <p className="text-[var(--text-secondary)]">
            Refunds follow Travelytrip&apos;s tiered cancellation policy (100% at 7+ days prior, 50% between 3–7 days prior, non-refundable under 72 hours).
          </p>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelConfirmOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] cursor-pointer"
            >
              Keep Booking
            </button>
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancelBooking}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[var(--danger)] text-white font-semibold disabled:opacity-50 cursor-pointer"
            >
              {cancelling && <Loader2 className="w-3 h-3 animate-spin" />}
              Confirm Cancellation
            </button>
          </div>
        </div>
      )}

      {/* Report Issue Form */}
      {disputeOpen && (
        <form
          onSubmit={handleSubmitDispute}
          className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] space-y-3"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-[var(--text)] flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-[var(--warning)]" />
              <span>Report an Issue / Open Dispute</span>
            </h4>
            <button
              type="button"
              onClick={() => setDisputeOpen(false)}
              className="text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
              aria-label="Close issue form"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
              Issue Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
            >
              {DISPUTE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
              Describe what happened (min 15 characters) *
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Provide details so our resolution desk can investigate with the operator..."
              className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setDisputeOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs text-[var(--text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingDispute}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {submittingDispute && <Loader2 className="w-3 h-3 animate-spin" />}
              Submit Issue
            </button>
          </div>
        </form>
      )}

      {/* Existing Disputes Summary */}
      {disputes.length > 0 && (
        <div className="space-y-2 pt-1">
          {disputes.map((d) => (
            <div
              key={d.id}
              className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-xs space-y-1"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="font-sans tabular-nums font-bold text-[var(--text)]">
                  {d.referenceCode} · {d.category}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${
                    disputeStatusStyles[d.status] ?? disputeStatusStyles.OPEN
                  }`}
                >
                  {d.status.replace("_", " ")}
                </span>
              </div>
              {d.resolutionNotes && (
                <p className="text-[var(--text-secondary)]">
                  <strong>Resolution:</strong> {d.resolutionNotes}
                </p>
              )}
              {d.refundAmount !== null && d.refundAmount > 0 && (
                <p className="text-[var(--success)] font-semibold">
                  Wallet Refund Credited: ₹{d.refundAmount.toLocaleString("en-IN")}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
