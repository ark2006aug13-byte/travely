"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Wallet, CheckCircle2, Clock, Loader2, Landmark, AlertCircle } from "lucide-react"

export type AdminPayoutItem = {
  id: string
  providerId: string
  bookingId: string
  grossAmount: number
  commissionAmount: number
  tdsAmount: number
  netPayoutAmount: number
  status: string
  eligibleAt: string
  paidAt: string | null
  utrNumber: string | null
  notes: string | null
  provider: {
    id: string
    businessName: string
    bankAccountHolder: string | null
    bankAccountNumberMasked: string | null
    bankIfsc: string | null
    upiId: string | null
  }
  booking: {
    status: string
    packageTitle: string
  }
}

const payoutStatusStyles: Record<string, string> = {
  HELD_ESCROW: "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]",
  ELIGIBLE: "bg-[var(--info-soft)] text-[var(--info)] border-[color:var(--info-border)]",
  PROCESSING: "bg-[var(--accent-soft)] text-[var(--accent)] border-[color:var(--accent-border)]",
  PAID: "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]",
  FAILED: "bg-[var(--danger-soft)] text-[var(--danger)] border-[color:var(--danger-border)]",
}

const FILTERS = ["ALL", "HELD_ESCROW", "ELIGIBLE", "PROCESSING", "PAID", "FAILED"] as const

export default function AdminPayoutsClient({
  payouts: initialPayouts,
}: {
  payouts: AdminPayoutItem[]
}) {
  const router = useRouter()
  const [payouts, setPayouts] = useState(initialPayouts)
  const [activeFilter, setActiveFilter] = useState<string>("ALL")
  const [activePayId, setActivePayId] = useState<string | null>(null)
  const [utrNumber, setUtrNumber] = useState("")
  const [notes, setNotes] = useState("")
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const [error, setError] = useState("")

  const formatPrice = (n: number) => `₹${n.toLocaleString("en-IN")}`

  const totals = {
    HELD_ESCROW: payouts
      .filter((p) => p.status === "HELD_ESCROW")
      .reduce((s, p) => s + p.netPayoutAmount, 0),
    ELIGIBLE: payouts
      .filter((p) => p.status === "ELIGIBLE")
      .reduce((s, p) => s + p.netPayoutAmount, 0),
    PROCESSING: payouts
      .filter((p) => p.status === "PROCESSING")
      .reduce((s, p) => s + p.netPayoutAmount, 0),
    PAID: payouts
      .filter((p) => p.status === "PAID")
      .reduce((s, p) => s + p.netPayoutAmount, 0),
  }

  const filtered =
    activeFilter === "ALL"
      ? payouts
      : payouts.filter((p) => p.status === activeFilter)

  const handleUpdatePayout = async (
    id: string,
    status: string,
    utr?: string,
    noteText?: string
  ) => {
    setError("")
    if (status === "PAID" && (!utr || utr.trim().length < 4)) {
      setError("UTR / Reference Number (min 4 characters) is required to mark Paid.")
      return
    }

    setLoadingId(id)
    try {
      const res = await fetch(`/api/admin/payouts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          ...(utr ? { utrNumber: utr.trim() } : {}),
          ...(noteText !== undefined ? { notes: noteText.trim() || null } : {}),
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Failed to update payout")
        return
      }

      setPayouts((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                status,
                utrNumber: utr ? utr.trim() : p.utrNumber,
                notes: noteText !== undefined ? noteText.trim() || null : p.notes,
                paidAt: status === "PAID" ? new Date().toISOString() : p.paidAt,
              }
            : p
        )
      )
      setActivePayId(null)
      setUtrNumber("")
      setNotes("")
      router.refresh()
    } catch {
      setError("Network error while updating payout")
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-[var(--text)] font-heading">
          Operator Payouts &amp; Escrow Ledger
        </h1>
        <p className="text-[var(--text-secondary)] mt-1 text-sm">
          Track escrow holds, eligible settlements, and record UTR numbers upon bank/UPI release.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Held in Escrow", value: formatPrice(totals.HELD_ESCROW), tone: "text-[var(--warning)]" },
          { label: "Eligible to Release", value: formatPrice(totals.ELIGIBLE), tone: "text-[var(--accent)]" },
          { label: "Processing", value: formatPrice(totals.PROCESSING), tone: "text-[var(--text)]" },
          { label: "Total Paid Out", value: formatPrice(totals.PAID), tone: "text-[var(--success)]" },
        ].map((card) => (
          <div
            key={card.label}
            className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
          >
            <p className="text-xs text-[var(--text-muted)]">{card.label}</p>
            <p className={`text-xl font-bold font-heading mt-1 ${card.tone}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {FILTERS.map((f) => {
          const count =
            f === "ALL" ? payouts.length : payouts.filter((p) => p.status === f).length
          return (
            <button
              key={f}
              type="button"
              onClick={() => setActiveFilter(f)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                activeFilter === f
                  ? "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]"
                  : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]"
              }`}
            >
              <span>{f.replace("_", " ")}</span>
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-black/10 dark:bg-white/10">
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {error && (
        <div className="p-3 rounded-xl border border-[color:var(--danger-border)] bg-[var(--danger-soft)] text-xs text-[var(--danger)] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="p-10 text-center rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <Wallet className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
          <p className="text-sm text-[var(--text-secondary)]">No payout records in this filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/admin/providers/${p.provider.id}`}
                      className="text-sm font-bold text-[var(--text)] hover:text-[var(--accent)] font-heading"
                    >
                      {p.provider.businessName}
                    </Link>
                    <span
                      className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${
                        payoutStatusStyles[p.status] ?? payoutStatusStyles.HELD_ESCROW
                      }`}
                    >
                      {p.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    Package: {p.booking.packageTitle} · Booking {p.bookingId.slice(0, 12)}... ({p.booking.status})
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-lg font-bold text-[var(--text)] font-heading">
                    {formatPrice(p.netPayoutAmount)}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Gross {formatPrice(p.grossAmount)} − Comm {formatPrice(p.commissionAmount)}
                    {p.tdsAmount > 0 ? ` − TDS ${formatPrice(p.tdsAmount)}` : ""}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs">
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <Landmark className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  <span className="truncate">
                    {p.provider.bankAccountNumberMasked
                      ? `${p.provider.bankAccountHolder || "Bank"} · ${p.provider.bankAccountNumberMasked} (${p.provider.bankIfsc || ""})`
                      : p.provider.upiId
                        ? `UPI: ${p.provider.upiId}`
                        : "Bank/UPI not configured"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <Clock className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  <span>
                    Eligible: {new Date(p.eligibleAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                  <span>
                    {p.utrNumber ? `UTR: ${p.utrNumber}` : p.paidAt ? `Paid ${new Date(p.paidAt).toLocaleDateString("en-IN")}` : "Awaiting release"}
                  </span>
                </div>
              </div>

              {p.notes && (
                <p className="text-xs text-[var(--text-secondary)]">
                  <strong className="text-[var(--text)]">Notes:</strong> {p.notes}
                </p>
              )}

              {p.status !== "PAID" && (
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[var(--border)]">
                  {p.status !== "PROCESSING" && (
                    <button
                      type="button"
                      disabled={loadingId === p.id}
                      onClick={() => handleUpdatePayout(p.id, "PROCESSING")}
                      className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] transition-colors disabled:opacity-50 cursor-pointer"
                    >
                      Mark Processing
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={loadingId === p.id}
                    onClick={() => {
                      if (activePayId === p.id) {
                        setActivePayId(null)
                      } else {
                        setActivePayId(p.id)
                        setUtrNumber(p.utrNumber ?? "")
                        setNotes(p.notes ?? "")
                        setError("")
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--on-accent)] text-xs font-semibold hover:bg-[var(--accent-hover)] transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    {activePayId === p.id ? "Cancel" : "Release & Mark Paid"}
                  </button>
                </div>
              )}

              {activePayId === p.id && (
                <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                        UTR / Bank Reference Number *
                      </label>
                      <input
                        value={utrNumber}
                        onChange={(e) => setUtrNumber(e.target.value)}
                        placeholder="e.g. UTR4029184712"
                        className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                        Settlement Notes (optional)
                      </label>
                      <input
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="IMPS / NEFT transfer details"
                        className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={loadingId === p.id || utrNumber.trim().length < 4}
                      onClick={() => handleUpdatePayout(p.id, "PAID", utrNumber, notes)}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[var(--success)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      {loadingId === p.id && <Loader2 className="w-3 h-3 animate-spin" />}
                      Confirm Paid
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
