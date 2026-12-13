"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Star, Loader2, Check, Building2, Sparkles, ChevronDown } from "lucide-react"

type Props = {
  packageId: string
  bookingId: string
  packageTitle: string
  providerName?: string
  hasPlatformReview?: boolean
  platformOnlyMode?: boolean
  onSuccess?: () => void
}

const PLATFORM_TAGS = [
  "Easy Booking",
  "Transparent Pricing",
  "Verified Operators",
  "Great Support",
  "Smooth Checkout",
] as const

const SUB_RATING_FIELDS = [
  { key: "communicationRating", label: "Communication" },
  { key: "guideRating", label: "Guide & Captain" },
  { key: "safetyRating", label: "Safety & Comfort" },
  { key: "valueRating", label: "Value for Money" },
] as const

type SubRatingKey = (typeof SUB_RATING_FIELDS)[number]["key"]

function StarRow({
  value,
  onChange,
  size = "md",
}: {
  value: number
  onChange: (n: number) => void
  size?: "sm" | "md"
}) {
  const [hovered, setHovered] = useState(0)
  const iconCls = size === "sm" ? "w-5 h-5" : "w-7 h-7"

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          onMouseEnter={() => setHovered(star)}
          onMouseLeave={() => setHovered(0)}
          className="transition-transform hover:scale-110 cursor-pointer"
          aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
        >
          <Star
            className={`${iconCls} transition-colors ${
              star <= (hovered || value)
                ? "text-[var(--warning)] fill-[var(--warning)]"
                : "text-[var(--text-muted)]"
            }`}
          />
        </button>
      ))}
    </div>
  )
}

export default function ReviewForm({
  packageId,
  bookingId,
  packageTitle,
  providerName,
  hasPlatformReview = false,
  platformOnlyMode = false,
  onSuccess,
}: Props) {
  const router = useRouter()

  // 1. Package Review State
  const [rating, setRating] = useState(0)
  const [title, setTitle] = useState("")
  const [body, setBody] = useState("")

  // 2. Provider Service Rating State
  const [providerRating, setProviderRating] = useState(0)
  const [subRatings, setSubRatings] = useState<Partial<Record<SubRatingKey, number>>>({})

  // 3. Optional Platform Review State
  const [showPlatformSection, setShowPlatformSection] = useState(platformOnlyMode)
  const [platformRating, setPlatformRating] = useState(0)
  const [npsScore, setNpsScore] = useState<number | null>(null)
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [platformComment, setPlatformComment] = useState("")

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
  }

  const onSubmit = async () => {
    setError("")

    if (platformOnlyMode) {
      if (platformRating === 0) {
        setError("Please select a star rating for Travelytrip.")
        return
      }
      setLoading(true)
      try {
        const res = await fetch("/api/platform-reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookingId,
            rating: platformRating,
            ...(npsScore !== null ? { npsScore } : {}),
            tags: selectedTags,
            ...(platformComment.trim() ? { comment: platformComment.trim() } : {}),
          }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) {
          setError(data.error || "Failed to submit Travelytrip feedback")
          return
        }
        setSuccess(true)
        router.refresh()
        onSuccess?.()
      } catch {
        setError("Something went wrong. Please try again.")
      } finally {
        setLoading(false)
      }
      return
    }

    if (rating === 0) {
      setError("Please select a Trip & Package rating")
      return
    }
    if (body.trim().length < 20) {
      setError("Review must be at least 20 characters")
      return
    }

    setLoading(true)
    try {
      const reviewPayload: Record<string, unknown> = {
        packageId,
        bookingId,
        rating,
        title: title.trim() || undefined,
        body: body.trim(),
      }
      if (providerRating > 0) reviewPayload.providerRating = providerRating
      for (const field of SUB_RATING_FIELDS) {
        const val = subRatings[field.key]
        if (val && val > 0) reviewPayload[field.key] = val
      }

      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reviewPayload),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Failed to submit review")
        return
      }

      // Optional Platform Review submission if user filled it out
      if (!hasPlatformReview && showPlatformSection && platformRating > 0) {
        await fetch("/api/platform-reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookingId,
            rating: platformRating,
            ...(npsScore !== null ? { npsScore } : {}),
            tags: selectedTags,
            ...(platformComment.trim() ? { comment: platformComment.trim() } : {}),
          }),
        }).catch(() => null)
      }

      setSuccess(true)
      router.refresh()
      onSuccess?.()
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div className="p-6 rounded-2xl border border-[color:var(--success-border)] bg-[var(--success-soft)] text-center space-y-2">
        <div className="w-10 h-10 rounded-full bg-[var(--success-soft)] flex items-center justify-center mx-auto">
          <Check className="w-5 h-5 text-[var(--success)]" />
        </div>
        <p className="text-[var(--text)] font-medium">
          {platformOnlyMode ? "Travelytrip feedback submitted!" : "Review submitted!"}
        </p>
        <p className="text-[var(--text-secondary)] text-sm">
          Thank you for helping fellow travelers make confident choices.
        </p>
      </div>
    )
  }

  return (
    <div className="p-5 sm:p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-5">
      {!platformOnlyMode && (
        <>
          <div>
            <h3 className="text-[var(--text)] font-semibold font-heading">
              Rate Your Trip &amp; Operator
            </h3>
            <p className="text-[var(--text-secondary)] text-sm mt-0.5">{packageTitle}</p>
          </div>

          {/* 1. Trip & Package Rating */}
          <div className="space-y-2">
            <label className="text-[var(--text-secondary)] text-xs font-semibold uppercase tracking-wider block">
              Trip &amp; Package Rating *
            </label>
            <div className="flex items-center gap-3 flex-wrap">
              <StarRow value={rating} onChange={setRating} />
              {rating > 0 && (
                <span className="text-[var(--text-secondary)] text-xs font-medium">
                  {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][rating]}
                </span>
              )}
            </div>
          </div>

          {/* 2. Provider Service Rating + Sub-ratings */}
          <div className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[var(--accent)]" />
                <span className="text-xs font-bold text-[var(--text)]">
                  Operator Service Rating{providerName ? ` (${providerName})` : ""}
                </span>
              </div>
              <StarRow
                value={providerRating}
                onChange={setProviderRating}
                size="sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-[var(--border)]">
              {SUB_RATING_FIELDS.map((field) => {
                const current = subRatings[field.key] ?? 0
                return (
                  <div
                    key={field.key}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-[var(--text-secondary)]">{field.label}</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() =>
                            setSubRatings((prev) => ({ ...prev, [field.key]: n }))
                          }
                          className={`w-6 h-6 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                            current === n
                              ? "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]"
                              : current > n
                                ? "bg-[var(--accent-soft)] text-[var(--accent)] border-[color:var(--accent-border)]"
                                : "bg-[var(--surface)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]"
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1">
            <label className="text-[var(--text-secondary)] text-xs font-medium">
              Review Title (optional)
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarize your experience"
              maxLength={100}
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm"
            />
          </div>

          {/* Body */}
          <div className="space-y-1">
            <label className="text-[var(--text-secondary)] text-xs font-medium">
              Your Review *
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Tell other travelers about the itinerary, stays, driver/guide, and highlights..."
              rows={3}
              className="w-full px-4 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm resize-none"
            />
            <p className="text-[var(--text-muted)] text-xs text-right">
              {body.trim().length} / 1000 (min 20)
            </p>
          </div>
        </>
      )}

      {/* 3. Optional Rate Travelytrip Website (PlatformReview) */}
      {!hasPlatformReview && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] overflow-hidden">
          {!platformOnlyMode && (
            <button
              type="button"
              onClick={() => setShowPlatformSection((prev) => !prev)}
              className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface)]/50 transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                <span>Optional: Rate Travelytrip Website Experience</span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[var(--text-muted)] transition-transform ${
                  showPlatformSection ? "rotate-180" : ""
                }`}
              />
            </button>
          )}

          {showPlatformSection && (
            <div className="p-4 space-y-3 border-t border-[var(--border)]">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-bold text-[var(--text)]">
                  How was booking on Travelytrip? {platformOnlyMode ? "*" : ""}
                </span>
                <StarRow
                  value={platformRating}
                  onChange={setPlatformRating}
                  size="sm"
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] text-[var(--text-muted)]">
                  What stood out? (quick tags)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PLATFORM_TAGS.map((tag) => {
                    const active = selectedTags.includes(tag)
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleTag(tag)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer ${
                          active
                            ? "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]"
                            : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]"
                        }`}
                      >
                        {tag}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] text-[var(--text-muted)]">
                  How likely are you to recommend Travelytrip? (0–10, optional)
                </p>
                <div className="flex flex-wrap gap-1">
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => (
                    <button
                      key={score}
                      type="button"
                      onClick={() =>
                        setNpsScore(npsScore === score ? null : score)
                      }
                      className={`w-7 h-7 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        npsScore === score
                          ? "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]"
                          : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)]"
                      }`}
                    >
                      {score}
                    </button>
                  ))}
                </div>
              </div>

              <input
                value={platformComment}
                onChange={(e) => setPlatformComment(e.target.value)}
                placeholder="Any quick feedback on the Travelytrip website? (optional)"
                maxLength={500}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          )}
        </div>
      )}

      {error && <p className="text-[var(--danger)] text-sm">{error}</p>}

      <button
        type="button"
        onClick={onSubmit}
        disabled={loading}
        className="w-full py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] font-medium transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Submitting...
          </>
        ) : platformOnlyMode ? (
          "Submit Travelytrip Feedback"
        ) : (
          "Submit Review"
        )}
      </button>
    </div>
  )
}
