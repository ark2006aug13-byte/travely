"use client"

import Link from "next/link"
import { ArrowLeft, Check } from "lucide-react"

interface CheckoutHeaderProgressProps {
  packageSlug: string
  currentStep?: 1 | 2 | 3
}

const STEPS = [
  { id: 1, label: "Package" },
  { id: 2, label: "Details" },
  { id: 3, label: "Payment" },
] as const

export default function CheckoutHeaderProgress({
  packageSlug,
  currentStep = 2,
}: CheckoutHeaderProgressProps) {
  return (
    <div className="space-y-5 mb-6 sm:mb-8">
      {/* Top Bar: Back Link + 3-Step Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Link
          href={`/packages/${packageSlug}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors w-fit"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to package</span>
        </Link>

        {/* 3-Step Booking Progress */}
        <nav aria-label="Booking progress" className="flex items-center gap-2 sm:gap-3">
          {STEPS.map((step, index) => {
            const isCompleted = step.id < currentStep
            const isCurrent = step.id === currentStep

            return (
              <div key={step.id} className="flex items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center transition-colors ${
                      isCompleted
                        ? "bg-[var(--success)] text-white"
                        : isCurrent
                          ? "bg-[var(--accent)] text-[var(--on-accent)]"
                          : "bg-[var(--surface-2)] text-[var(--text-muted)] border border-[var(--border)]"
                    }`}
                  >
                    {isCompleted ? <Check className="w-3.5 h-3.5" /> : step.id}
                  </span>
                  <span
                    className={`text-xs sm:text-sm font-semibold ${
                      isCurrent
                        ? "text-[var(--text)]"
                        : isCompleted
                          ? "text-[var(--text-secondary)]"
                          : "text-[var(--text-muted)]"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                {index < STEPS.length - 1 && (
                  <div
                    className={`w-5 sm:w-8 h-[1px] ${
                      isCompleted ? "bg-[var(--success)]" : "bg-[var(--border-strong)]"
                    }`}
                  />
                )}
              </div>
            )
          })}
        </nav>
      </div>

      {/* Page Introduction */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text)] font-heading tracking-tight">
          Complete your booking
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Your next adventure is just a few steps away.
        </p>
      </div>
    </div>
  )
}
