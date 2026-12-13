"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Check, X, Ban, Loader2, AlertTriangle, CheckCircle2, MessageSquareWarning } from "lucide-react"

type Props = {
  providerId: string
  currentStatus: string
  userId?: string
}

export default function ProviderActions({ providerId, currentStatus }: Props) {
  const router = useRouter()
  const [status, setStatus] = useState(currentStatus)
  const [loading, setLoading] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<"REJECTED" | "SUSPENDED" | null>(null)
  const [actionLabel, setActionLabel] = useState<"Reject" | "Request Changes" | "Suspend">("Reject")
  const [reason, setReason] = useState("")
  const [error, setError] = useState("")
  const [feedback, setFeedback] = useState<{
    message: string
    affectedActiveBookingsCount?: number
  } | null>(null)

  const updateStatus = async (newStatus: string, reasonText?: string) => {
    setError("")
    setFeedback(null)

    if ((newStatus === "REJECTED" || newStatus === "SUSPENDED") && (!reasonText || reasonText.trim().length < 10)) {
      setError("Please enter a reason of at least 10 characters.")
      return
    }

    setLoading(newStatus)
    try {
      const res = await fetch(`/api/admin/providers/${providerId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: newStatus,
          ...(reasonText ? { reason: reasonText.trim() } : {}),
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Failed to update provider status")
        return
      }

      setStatus(newStatus)
      setPendingAction(null)
      setReason("")
      const affected =
        typeof data.affectedActiveBookingsCount === "number"
          ? data.affectedActiveBookingsCount
          : undefined
      setFeedback({
        message:
          newStatus === "VERIFIED"
            ? "Provider verified & packages enabled."
            : actionLabel === "Request Changes"
              ? "Changes requested from operator. Application marked for revision."
              : `Provider ${newStatus.toLowerCase()}. All provider packages deactivated.`,
        affectedActiveBookingsCount: affected,
      })
      router.refresh()
    } catch {
      setError("Network error while updating provider.")
    } finally {
      setLoading(null)
    }
  }

  return (
    <div className="space-y-2.5 flex flex-col items-end font-sans">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {status === "PENDING" && (
          <>
            <button
              type="button"
              onClick={() => updateStatus("VERIFIED")}
              disabled={!!loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--success-soft)] text-[var(--success)] border border-[color:var(--success-border)] hover:bg-[var(--success-soft-hover)] text-xs font-medium font-sans transition-colors disabled:opacity-50 cursor-pointer"
            >
              {loading === "VERIFIED" ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
              Verify
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendingAction === "REJECTED" && actionLabel === "Request Changes") {
                  setPendingAction(null)
                } else {
                  setPendingAction("REJECTED")
                  setActionLabel("Request Changes")
                }
                setError("")
              }}
              disabled={!!loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 hover:bg-amber-500/20 text-xs font-medium font-sans transition-colors disabled:opacity-50 cursor-pointer"
            >
              <MessageSquareWarning className="w-3 h-3" />
              Request Changes
            </button>
            <button
              type="button"
              onClick={() => {
                if (pendingAction === "REJECTED" && actionLabel === "Reject") {
                  setPendingAction(null)
                } else {
                  setPendingAction("REJECTED")
                  setActionLabel("Reject")
                }
                setError("")
              }}
              disabled={!!loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--danger-soft)] text-[var(--danger)] border border-[color:var(--danger-border)] hover:bg-[var(--danger-soft-hover)] text-xs font-medium font-sans transition-colors disabled:opacity-50 cursor-pointer"
            >
              <X className="w-3 h-3" />
              Reject
            </button>
          </>
        )}

        {status === "VERIFIED" && (
          <button
            type="button"
            onClick={() => {
              setPendingAction(pendingAction === "SUSPENDED" ? null : "SUSPENDED")
              setActionLabel("Suspend")
              setError("")
            }}
            disabled={!!loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/25 hover:bg-amber-500/20 text-xs font-medium font-sans transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Ban className="w-3 h-3" />
            Suspend
          </button>
        )}

        {(status === "SUSPENDED" || status === "REJECTED") && (
          <button
            type="button"
            onClick={() => updateStatus("VERIFIED")}
            disabled={!!loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--success-soft)] text-[var(--success)] border border-[color:var(--success-border)] hover:bg-[var(--success-soft-hover)] text-xs font-medium font-sans transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading === "VERIFIED" ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
            Reinstate
          </button>
        )}
      </div>

      {pendingAction && (
        <div className="w-full max-w-md p-3.5 rounded-xl border border-[color:var(--danger-border)] bg-[var(--surface-2)] space-y-2.5 text-left font-sans">
          <div className="flex items-start gap-2 text-xs text-[var(--warning)]">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-snug">
              <strong>{actionLabel === "Request Changes" ? "Change Request Note:" : "Cascade Warning:"}</strong>{" "}
              {actionLabel === "Request Changes"
                ? "Provide feedback so the operator can update their KYC, bank, or business profile and resubmit."
                : pendingAction === "SUSPENDED"
                ? "Suspending this provider will automatically deactivate all of their packages and flag active bookings for review."
                : "Rejecting this provider will prevent them from listing packages until resubmitted."}
            </p>
          </div>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={
              actionLabel === "Request Changes"
                ? "Describe what documents or details need correction (min 10 characters)..."
                : `Enter ${pendingAction.toLowerCase()} reason (min 10 characters)...`
            }
            rows={2}
            className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none font-sans"
          />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[var(--text-muted)]">
              {reason.trim().length}/10 min chars
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingAction(null)
                  setReason("")
                  setError("")
                }}
                className="px-2.5 py-1 rounded-lg border border-[var(--border)] text-xs text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer font-sans"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!!loading || reason.trim().length < 10}
                onClick={() => updateStatus(pendingAction, reason)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer font-sans ${
                  actionLabel === "Request Changes" ? "bg-amber-600" : "bg-[var(--danger)]"
                }`}
              >
                {loading === pendingAction && <Loader2 className="w-3 h-3 animate-spin" />}
                Confirm {actionLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs text-[var(--danger)] font-medium text-right font-sans">{error}</p>
      )}

      {feedback && (
        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--success-soft)] border border-[color:var(--success-border)] text-[var(--success)] text-xs font-medium font-sans">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>
            {feedback.message}
            {typeof feedback.affectedActiveBookingsCount === "number" && (
              <> ({feedback.affectedActiveBookingsCount} active booking{feedback.affectedActiveBookingsCount === 1 ? "" : "s"} affected)</>
            )}
          </span>
        </div>
      )}
    </div>
  )
}
