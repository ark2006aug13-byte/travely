"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Clock,
  ArrowRight,
  Loader2,
  FileCheck,
  Wallet,
} from "lucide-react"

export type FlaggedProviderItem = {
  id: string
  businessName: string
  status: string
  avgRating: number
  totalReviews: number
  totalBookings: number
  cancelledBookings: number
  cancellationRate: number
  openDisputesCount: number
  flags: string[]
}

export type DisputeItem = {
  id: string
  referenceCode: string
  bookingId: string
  category: string
  description: string
  status: string
  resolutionNotes: string | null
  refundAmount: number | null
  createdAt: string
  user: {
    name: string | null
    email: string | null
  }
  provider: {
    id: string
    businessName: string
  }
  booking: {
    totalAmount: number
    paidAmount: number
    status: string
    packageTitle: string
  }
}

export type AuditLogItem = {
  id: string
  action: string
  targetType: string
  targetId: string
  reason: string | null
  createdAt: string
  adminName: string | null
  adminEmail: string | null
}

type Props = {
  flaggedProviders: FlaggedProviderItem[]
  disputes: DisputeItem[]
  auditLogs: AuditLogItem[]
}

const disputeStatusStyles: Record<string, string> = {
  OPEN: "bg-[var(--danger-soft)] text-[var(--danger)] border-[color:var(--danger-border)]",
  UNDER_REVIEW: "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]",
  ESCALATED: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  RESOLVED: "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]",
}

export default function AdminQualityClient({
  flaggedProviders,
  disputes: initialDisputes,
  auditLogs,
}: Props) {
  const router = useRouter()
  const [disputes, setDisputes] = useState(initialDisputes)
  const [disputeFilter, setDisputeFilter] = useState<string>("ALL")
  const [editingId, setEditingId] = useState<string | null>(null)
  const [nextStatus, setNextStatus] = useState<string>("RESOLVED")
  const [resolutionNotes, setResolutionNotes] = useState("")
  const [refundAmount, setRefundAmount] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  const openEditor = (d: DisputeItem) => {
    setEditingId(d.id)
    setNextStatus(d.status === "OPEN" ? "UNDER_REVIEW" : "RESOLVED")
    setResolutionNotes(d.resolutionNotes ?? "")
    setRefundAmount(d.refundAmount !== null ? String(d.refundAmount) : "")
    setError("")
  }

  const handleUpdateDispute = async (disputeId: string) => {
    setError("")
    setSubmitting(true)
    try {
      const parsedRefund =
        refundAmount.trim() === "" ? null : Number(refundAmount.trim())
      if (parsedRefund !== null && (!Number.isFinite(parsedRefund) || parsedRefund < 0)) {
        setError("Refund amount must be a valid non-negative number.")
        setSubmitting(false)
        return
      }

      const res = await fetch(`/api/admin/disputes/${disputeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus,
          resolutionNotes: resolutionNotes.trim() || null,
          refundAmount: parsedRefund,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Failed to update dispute")
        return
      }

      setDisputes((prev) =>
        prev.map((d) =>
          d.id === disputeId
            ? {
                ...d,
                status: nextStatus,
                resolutionNotes: resolutionNotes.trim() || null,
                refundAmount: parsedRefund,
              }
            : d
        )
      )
      setEditingId(null)
      router.refresh()
    } catch {
      setError("Network error while updating dispute")
    } finally {
      setSubmitting(false)
    }
  }

  const filteredDisputes =
    disputeFilter === "ALL"
      ? disputes
      : disputes.filter((d) => d.status === disputeFilter)

  const openCount = disputes.filter((d) => d.status !== "RESOLVED").length

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text)] font-heading">
            Quality Radar &amp; Disputes
          </h1>
          <p className="text-[var(--text-secondary)] mt-1 text-sm">
            Monitor operator quality risks, resolve traveler disputes, and review audit history.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <div className="px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            <span className="text-[var(--text-muted)]">Flagged Operators: </span>
            <strong className="text-[var(--danger)]">{flaggedProviders.length}</strong>
          </div>
          <div className="px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            <span className="text-[var(--text-muted)]">Active Disputes: </span>
            <strong className="text-[var(--warning)]">{openCount}</strong>
          </div>
        </div>
      </div>

      {/* 1. Quality Radar */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-[var(--danger)]" />
          <h2 className="text-lg font-bold text-[var(--text)] font-heading">
            Operator Quality Radar
          </h2>
        </div>

        {flaggedProviders.length === 0 ? (
          <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] flex items-center gap-3 text-sm text-[var(--text-secondary)]">
            <CheckCircle2 className="w-5 h-5 text-[var(--success)] shrink-0" />
            <span>All active operators are within healthy rating, cancellation, and dispute thresholds.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {flaggedProviders.map((prov) => (
              <div
                key={prov.id}
                className="p-5 rounded-2xl border border-[color:var(--danger-border)] bg-[var(--surface)] space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[var(--text)] font-semibold font-heading">
                      {prov.businessName}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Status: {prov.status} · {prov.totalBookings} total bookings
                    </p>
                  </div>
                  <Link
                    href={`/admin/providers/${prov.id}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold hover:underline shrink-0"
                  >
                    Inspect <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {prov.flags.map((flag) => (
                    <span
                      key={flag}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--danger-soft)] border border-[color:var(--danger-border)] text-[var(--danger)] text-[11px] font-medium"
                    >
                      <AlertTriangle className="w-3 h-3" />
                      {flag}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border)] text-xs">
                  <div>
                    <p className="text-[var(--text-muted)]">Service Rating</p>
                    <p className="font-bold text-[var(--text)]">
                      {prov.totalReviews > 0 ? `${prov.avgRating.toFixed(1)} ★ (${prov.totalReviews})` : "No ratings"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Cancellation Rate</p>
                    <p className="font-bold text-[var(--text)]">
                      {prov.cancellationRate.toFixed(0)}% ({prov.cancelledBookings}/{prov.totalBookings})
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Open Disputes</p>
                    <p className="font-bold text-[var(--danger)]">{prov.openDisputesCount}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 2. Dispute Queue */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-[var(--warning)]" />
            <h2 className="text-lg font-bold text-[var(--text)] font-heading">
              Traveler Dispute Queue ({disputes.length})
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {["ALL", "OPEN", "UNDER_REVIEW", "ESCALATED", "RESOLVED"].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setDisputeFilter(tab)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                  disputeFilter === tab
                    ? "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]"
                    : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]"
                }`}
              >
                {tab.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        {filteredDisputes.length === 0 ? (
          <div className="p-8 text-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text-secondary)]">
            No disputes in this status.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredDisputes.map((d) => (
              <div
                key={d.id}
                className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-sans tabular-nums text-xs font-bold px-2 py-0.5 rounded bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)]">
                        {d.referenceCode}
                      </span>
                      <span className="text-xs font-semibold text-[var(--accent)]">
                        {d.category}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        · {new Date(d.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[var(--text)] mt-1.5">
                      {d.booking.packageTitle}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Traveler: {d.user.name || "Traveler"} ({d.user.email}) · Operator:{" "}
                      <Link
                        href={`/admin/providers/${d.provider.id}`}
                        className="text-[var(--accent)] hover:underline font-medium"
                      >
                        {d.provider.businessName}
                      </Link>
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full border text-xs font-medium ${
                        disputeStatusStyles[d.status] ?? disputeStatusStyles.OPEN
                      }`}
                    >
                      {d.status.replace("_", " ")}
                    </span>
                    <button
                      type="button"
                      onClick={() => (editingId === d.id ? setEditingId(null) : openEditor(d))}
                      className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                    >
                      {editingId === d.id ? "Close" : "Manage"}
                    </button>
                  </div>
                </div>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed bg-[var(--surface-2)] p-3 rounded-xl border border-[var(--border)]">
                  {d.description}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                  <span>Booking ID: {d.bookingId.slice(0, 12)}...</span>
                  <span>Booking Paid: ₹{d.booking.paidAmount.toLocaleString("en-IN")}</span>
                  <span>Total: ₹{d.booking.totalAmount.toLocaleString("en-IN")}</span>
                  {d.refundAmount !== null && d.refundAmount > 0 && (
                    <span className="inline-flex items-center gap-1 text-[var(--success)] font-semibold">
                      <Wallet className="w-3.5 h-3.5" />
                      Wallet Refunded: ₹{d.refundAmount.toLocaleString("en-IN")}
                    </span>
                  )}
                </div>

                {d.resolutionNotes && editingId !== d.id && (
                  <p className="text-xs text-[var(--text-secondary)]">
                    <strong className="text-[var(--text)]">Resolution Notes:</strong>{" "}
                    {d.resolutionNotes}
                  </p>
                )}

                {editingId === d.id && (
                  <div className="pt-3 border-t border-[var(--border)] space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                          Update Status
                        </label>
                        <select
                          value={nextStatus}
                          onChange={(e) => setNextStatus(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                        >
                          <option value="OPEN">OPEN</option>
                          <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                          <option value="ESCALATED">ESCALATED</option>
                          <option value="RESOLVED">RESOLVED</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                          Optional Wallet Refund (₹ INR)
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={refundAmount}
                          onChange={(e) => setRefundAmount(e.target.value)}
                          placeholder="0 (credits traveler wallet once)"
                          className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                        Resolution Notes
                      </label>
                      <textarea
                        value={resolutionNotes}
                        onChange={(e) => setResolutionNotes(e.target.value)}
                        rows={2}
                        placeholder="Summarize investigation findings and decision..."
                        className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none focus:border-[var(--accent)] resize-none"
                      />
                    </div>

                    {error && <p className="text-xs text-[var(--danger)]">{error}</p>}

                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--border)] text-xs text-[var(--text-secondary)] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleUpdateDispute(d.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[var(--accent)] text-[var(--on-accent)] text-xs font-semibold hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
                      >
                        {submitting && <Loader2 className="w-3 h-3 animate-spin" />}
                        Save Dispute Decision
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Recent Admin Audit Log */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <FileCheck className="w-5 h-5 text-[var(--accent)]" />
          <h2 className="text-lg font-bold text-[var(--text)] font-heading">
            Recent Admin Audit Log (Last 30)
          </h2>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          {auditLogs.length === 0 ? (
            <p className="p-6 text-sm text-[var(--text-muted)] text-center">
              No admin audit entries recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--surface-2)] border-b border-[var(--border)] text-[var(--text-muted)] uppercase">
                  <tr>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Target</th>
                    <th className="py-3 px-4">Reason / Details</th>
                    <th className="py-3 px-4">Admin</th>
                    <th className="py-3 px-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[var(--surface-2)]/50">
                      <td className="py-3 px-4 font-semibold text-[var(--text)] whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="py-3 px-4 font-sans tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                        {log.targetType} · {log.targetId.slice(0, 10)}...
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)] max-w-xs truncate">
                        {log.reason || "—"}
                      </td>
                      <td className="py-3 px-4 text-[var(--text-secondary)] whitespace-nowrap">
                        {log.adminName || log.adminEmail || "Admin"}
                      </td>
                      <td className="py-3 px-4 text-[var(--text-muted)] whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(log.createdAt).toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
