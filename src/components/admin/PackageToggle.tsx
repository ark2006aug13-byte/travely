"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, CheckCircle2, MessageSquareWarning, Ban } from "lucide-react"

type Props = {
  packageId: string
  isActive: boolean
  moderationStatus?: string
  moderationNotes?: string | null
}

export default function PackageToggle({
  packageId,
  isActive,
  moderationStatus = "APPROVED",
  moderationNotes = null,
}: Props) {
  const router = useRouter()
  const [active, setActive] = useState(isActive)
  const [modStatus, setModStatus] = useState(moderationStatus)
  const [loadingAction, setLoadingAction] = useState<string | null>(null)
  const [noteMode, setNoteMode] = useState<"CHANGES_REQUESTED" | "SUSPENDED" | null>(null)
  const [note, setNote] = useState(moderationNotes ?? "")
  const [error, setError] = useState("")

  const patchPackage = async (
    actionKey: string,
    payload: {
      isActive?: boolean
      moderationStatus?: string
      moderationNotes?: string | null
    }
  ) => {
    setError("")
    setLoadingAction(actionKey)
    try {
      const res = await fetch(`/api/admin/packages/${packageId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Update failed")
        return
      }
      if (typeof payload.isActive === "boolean") setActive(payload.isActive)
      if (payload.moderationStatus) setModStatus(payload.moderationStatus)
      setNoteMode(null)
      router.refresh()
    } catch {
      setError("Network error while updating package")
    } finally {
      setLoadingAction(null)
    }
  }

  return (
    <div className="flex flex-col gap-2 w-full font-sans">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => patchPackage("TOGGLE", { isActive: !active })}
          disabled={!!loadingAction}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium font-sans transition-colors disabled:opacity-50 cursor-pointer ${
            active
              ? "bg-[var(--danger-soft)] text-[var(--danger)] border border-[color:var(--danger-border)] hover:bg-[var(--danger-soft-hover)]"
              : "bg-[var(--success-soft)] text-[var(--success)] border border-[color:var(--success-border)] hover:bg-[var(--success-soft-hover)]"
          }`}
        >
          {loadingAction === "TOGGLE" && <Loader2 className="w-3 h-3 animate-spin" />}
          {active ? "Deactivate" : "Activate"}
        </button>

        {modStatus !== "APPROVED" && (
          <button
            type="button"
            disabled={!!loadingAction}
            onClick={() =>
              patchPackage("APPROVE", {
                moderationStatus: "APPROVED",
                isActive: true,
                moderationNotes: null,
              })
            }
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium font-sans bg-[var(--success-soft)] text-[var(--success)] border border-[color:var(--success-border)] hover:bg-[var(--success-soft-hover)] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loadingAction === "APPROVE" ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3 h-3" />
            )}
            Approve &amp; Publish
          </button>
        )}

        <button
          type="button"
          disabled={!!loadingAction}
          onClick={() => {
            setNoteMode(noteMode === "CHANGES_REQUESTED" ? null : "CHANGES_REQUESTED")
            setError("")
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium font-sans bg-[var(--warning-soft)] text-[var(--warning)] border border-[color:var(--warning-border)] hover:opacity-90 transition-colors disabled:opacity-50 cursor-pointer"
        >
          <MessageSquareWarning className="w-3 h-3" />
          Request Changes
        </button>

        {modStatus !== "SUSPENDED" && (
          <button
            type="button"
            disabled={!!loadingAction}
            onClick={() => {
              setNoteMode(noteMode === "SUSPENDED" ? null : "SUSPENDED")
              setError("")
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium font-sans bg-[var(--surface-2)] text-[var(--text-secondary)] border border-[var(--border)] hover:text-[var(--danger)] hover:border-[color:var(--danger-border)] transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Ban className="w-3 h-3" />
            Suspend
          </button>
        )}
      </div>

      {noteMode && (
        <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] space-y-2 max-w-xl font-sans">
          <p className="text-xs font-medium text-[var(--text)] font-sans">
            {noteMode === "CHANGES_REQUESTED"
              ? "Request Changes (feedback sent to operator):"
              : "Suspend Package (reason/notes):"}
          </p>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Describe required edits or policy reason..."
            className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none font-sans"
          />
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoteMode(null)}
              className="px-2.5 py-1 rounded-lg border border-[var(--border)] text-xs text-[var(--text-secondary)] cursor-pointer font-sans"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!!loadingAction || (noteMode === "CHANGES_REQUESTED" && note.trim().length < 5)}
              onClick={() =>
                patchPackage(noteMode, {
                  moderationStatus: noteMode,
                  isActive: false,
                  moderationNotes: note.trim() || null,
                })
              }
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--accent)] text-[var(--on-accent)] text-xs font-semibold hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer font-sans"
            >
              {loadingAction === noteMode && <Loader2 className="w-3 h-3 animate-spin" />}
              Submit {noteMode === "CHANGES_REQUESTED" ? "Feedback" : "Suspension"}
            </button>
          </div>
        </div>
      )}

      {error && <p className="text-xs text-[var(--danger)] font-medium font-sans">{error}</p>}
    </div>
  )
}
