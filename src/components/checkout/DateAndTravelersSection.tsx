"use client"

import { Calendar, Check, Users, Minus, Plus } from "lucide-react"
import { AvailableDate, formatCheckoutDate } from "./types"

interface DateAndTravelersSectionProps {
  availableDates: AvailableDate[]
  selectedDate: AvailableDate | null
  isCustomDate: boolean
  customDate: string
  travelers: number
  maxTravelers: number
  onSelectDate: (date: AvailableDate) => void
  onSelectCustomDateMode: () => void
  onChangeCustomDate: (value: string) => void
  onChangeTravelers: (count: number) => void
}

export default function DateAndTravelersSection({
  availableDates,
  selectedDate,
  isCustomDate,
  customDate,
  travelers,
  maxTravelers,
  onSelectDate,
  onSelectCustomDateMode,
  onChangeCustomDate,
  onChangeTravelers,
}: DateAndTravelersSectionProps) {
  const effectiveMax = Math.max(
    1,
    !isCustomDate && selectedDate ? selectedDate.spotsLeft : maxTravelers || 12
  )
  const minDateStr = new Date().toISOString().slice(0, 10)

  return (
    <div className="space-y-5">
      {/* Travel Date Selection */}
      <section className="p-5 sm:p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base sm:text-lg font-bold text-[var(--text)] font-heading flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[var(--accent)]" />
            <span>Select Travel Date</span>
          </h3>
          <span className="text-xs text-[var(--text-muted)]">
            {availableDates.length > 0
              ? `${availableDates.length} batch${availableDates.length > 1 ? "es" : ""} available`
              : "Flexible schedule"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {availableDates.map((date) => {
            const active = !isCustomDate && selectedDate?.id === date.id
            return (
              <button
                key={date.id}
                type="button"
                onClick={() => onSelectDate(date)}
                className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                  active
                    ? "border-[var(--accent)] ring-1 ring-[var(--accent)] bg-[var(--accent-soft)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text)]">
                      {formatCheckoutDate(date.startDate)}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      Return: {formatCheckoutDate(date.endDate)}
                    </p>
                  </div>
                  {active && (
                    <span className="w-5 h-5 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>
                <p className="text-xs font-semibold text-[var(--accent)] mt-2.5">
                  {date.spotsLeft} {date.spotsLeft === 1 ? "spot" : "spots"} available
                </p>
              </button>
            )
          })}

          {/* Flexible / Custom Date Option */}
          <button
            type="button"
            onClick={onSelectCustomDateMode}
            className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
              isCustomDate
                ? "border-[var(--accent)] ring-1 ring-[var(--accent)] bg-[var(--accent-soft)]"
                : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-strong)]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[var(--text)]">
                  Flexible / Custom Date
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Pick your preferred departure
                </p>
              </div>
              {isCustomDate && (
                <span className="w-5 h-5 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3" />
                </span>
              )}
            </div>
            <p className="text-xs font-semibold text-[var(--accent)] mt-2.5">
              Custom schedule
            </p>
          </button>
        </div>

        {isCustomDate && (
          <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
            <label
              htmlFor="checkout-custom-date"
              className="block text-xs font-semibold text-[var(--text)]"
            >
              Preferred Departure Date <span className="text-[var(--danger)]">*</span>
            </label>
            <input
              id="checkout-custom-date"
              type="date"
              value={customDate}
              min={minDateStr}
              onChange={(e) => onChangeCustomDate(e.target.value)}
              className="w-full sm:max-w-xs px-3.5 py-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>
        )}
      </section>

      {/* Number of Travelers */}
      <section className="p-5 sm:p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-[var(--text)] font-heading flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--accent)]" />
              <span>Number of Travelers</span>
            </h3>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Maximum {effectiveMax} {effectiveMax === 1 ? "traveler" : "travelers"} for this selection
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <button
              type="button"
              aria-label="Decrease travelers"
              disabled={travelers <= 1}
              onClick={() => onChangeTravelers(Math.max(1, travelers - 1))}
              className="w-11 h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>

            <span
              aria-live="polite"
              className="w-10 text-center text-xl font-bold text-[var(--text)] tabular-nums"
            >
              {travelers}
            </span>

            <button
              type="button"
              aria-label="Increase travelers"
              disabled={travelers >= effectiveMax}
              onClick={() => onChangeTravelers(Math.min(effectiveMax, travelers + 1))}
              className="w-11 h-11 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--border-strong)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center justify-center cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
