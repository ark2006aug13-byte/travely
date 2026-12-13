"use client"

import { UserCheck, MessageSquare } from "lucide-react"
import type { TravelerManifestEntry } from "./types"

interface TravelerManifestSectionProps {
  travelers: number
  travelersManifest: TravelerManifestEntry[]
  fieldErrors: Record<number, { fullName?: string; age?: string }>
  notes: string
  onUpdateField: (
    index: number,
    field: keyof TravelerManifestEntry,
    value: string
  ) => void
  onChangeNotes: (value: string) => void
}

export default function TravelerManifestSection({
  travelers,
  travelersManifest,
  fieldErrors,
  notes,
  onUpdateField,
  onChangeNotes,
}: TravelerManifestSectionProps) {
  return (
    <div className="space-y-5">
      {/* Traveler Details */}
      <section className="p-5 sm:p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
          <h3 className="text-base sm:text-lg font-bold text-[var(--text)] font-heading flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-[var(--accent)]" />
            <span>Traveler Details</span>
          </h3>
          <span className="text-xs text-[var(--text-muted)]">
            <span className="text-[var(--danger)]">*</span> Required for reservations &amp; permits
          </span>
        </div>

        <div className="space-y-4">
          {travelersManifest.slice(0, travelers).map((traveler, index) => {
            const errs = fieldErrors[index] || {}
            const prefix = `traveler-${index}`

            return (
              <div
                key={index}
                className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] space-y-3.5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--text)]">
                    {index === 0 ? "Lead Traveler" : `Traveler ${index + 1}`}
                  </p>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {index === 0 ? "Primary contact" : "Co-traveler"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2 space-y-1">
                    <label
                      htmlFor={`${prefix}-name`}
                      className="block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      Full Name <span className="text-[var(--danger)]">*</span>
                    </label>
                    <input
                      id={`${prefix}-name`}
                      type="text"
                      required
                      placeholder="As printed on Government ID"
                      value={traveler.fullName}
                      onChange={(e) => onUpdateField(index, "fullName", e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border text-sm text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none ${
                        errs.fullName
                          ? "border-[var(--danger)]"
                          : "border-[var(--border)] focus:border-[var(--accent)]"
                      }`}
                    />
                    {errs.fullName && (
                      <p className="text-[11px] text-[var(--danger)] font-medium">
                        {errs.fullName}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`${prefix}-age`}
                      className="block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      Age <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
                    </label>
                    <input
                      id={`${prefix}-age`}
                      type="number"
                      min={1}
                      max={120}
                      placeholder="e.g. 28"
                      value={traveler.age}
                      onChange={(e) => onUpdateField(index, "age", e.target.value)}
                      className={`w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border text-sm text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none ${
                        errs.age
                          ? "border-[var(--danger)]"
                          : "border-[var(--border)] focus:border-[var(--accent)]"
                      }`}
                    />
                    {errs.age && (
                      <p className="text-[11px] text-[var(--danger)] font-medium">
                        {errs.age}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor={`${prefix}-gender`}
                      className="block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      Gender <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
                    </label>
                    <select
                      id={`${prefix}-gender`}
                      value={traveler.gender}
                      onChange={(e) => onUpdateField(index, "gender", e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                    >
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`${prefix}-idtype`}
                      className="block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      ID Type <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
                    </label>
                    <select
                      id={`${prefix}-idtype`}
                      value={traveler.idType}
                      onChange={(e) => onUpdateField(index, "idType", e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
                    >
                      <option value="">Select</option>
                      <option value="Aadhaar">Aadhaar</option>
                      <option value="Passport">Passport</option>
                      <option value="PAN">PAN</option>
                      <option value="Driving License">Driving License</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`${prefix}-idnum`}
                      className="block text-xs font-semibold text-[var(--text-secondary)]"
                    >
                      ID Number <span className="text-[var(--text-muted)] font-normal">(Optional)</span>
                    </label>
                    <input
                      id={`${prefix}-idnum`}
                      type="text"
                      placeholder="Document number"
                      value={traveler.idNumber}
                      onChange={(e) => onUpdateField(index, "idNumber", e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Special Requests */}
      <section className="p-5 sm:p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs space-y-2.5">
        <label
          htmlFor="checkout-special-requests"
          className="text-base sm:text-lg font-bold text-[var(--text)] font-heading flex items-center gap-2"
        >
          <MessageSquare className="w-4 h-4 text-[var(--accent)]" />
          <span>Special Requests</span>
          <span className="text-xs font-sans font-normal text-[var(--text-muted)]">
            (Optional)
          </span>
        </label>
        <textarea
          id="checkout-special-requests"
          value={notes}
          onChange={(e) => onChangeNotes(e.target.value)}
          placeholder="Dietary requirements, anniversary/birthday celebrations, wheelchair assistance, or pickup preferences..."
          rows={3}
          className="w-full px-3.5 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-sm text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] resize-none"
        />
      </section>
    </div>
  )
}
