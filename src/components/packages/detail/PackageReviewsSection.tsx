"use client"

import React, { useState } from "react"
import Link from "next/link"
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  HelpCircle,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  Star,
} from "lucide-react"
import {
  SECTION_IDS,
  type PackageDetailInput,
  type VerifiedReviewItem,
  getPackageReviewsData,
} from "@/lib/packageDetailData"
import { cn } from "@/lib/utils"
import type { ProviderTrustSummary } from "./PackageCustomizerCard"

export interface PackageFaqItem {
  id: string
  question: string
  answer: string | null
  createdAt: string
  user?: { name: string | null } | null
}

export interface ReviewExtraMeta {
  providerRating: number | null
  providerReply: string | null
  providerRepliedAt: string | null
}

export interface PackageReviewsSectionProps {
  pkg: PackageDetailInput
  providerTrust?: ProviderTrustSummary
  faqs?: PackageFaqItem[]
  reviewMetaById?: Record<string, ReviewExtraMeta>
  className?: string
}

function ReviewAvatar({ review }: { review: VerifiedReviewItem }) {
  const [imgFailed, setImgFailed] = useState(false)

  if (review.authorImage && !imgFailed) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- User avatar URLs may be third-party OAuth links with initials fallback */
      <img
        src={review.authorImage}
        alt={review.authorName}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className="w-9 h-9 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-100 dark:border-blue-800/60 font-bold text-xs flex items-center justify-center shrink-0"
    >
      {review.authorInitials}
    </div>
  )
}

/**
 * Mobile-first Verified Traveler Reviews, Provider Service Score, and Traveler Q&A section (#reviews).
 */
export function PackageReviewsSection({
  pkg,
  providerTrust,
  faqs = [],
  reviewMetaById,
  className,
}: PackageReviewsSectionProps) {
  const reviewsData = getPackageReviewsData(pkg)
  const [showAllReviews, setShowAllReviews] = useState(false)
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id ?? null)
  const [questionText, setQuestionText] = useState("")
  const [asking, setAsking] = useState(false)
  const [askError, setAskError] = useState("")
  const [needsLogin, setNeedsLogin] = useState(false)
  const [askSuccess, setAskSuccess] = useState(false)

  const visibleBreakdown = reviewsData.breakdown.filter(
    (item) => item.stars >= 3 || item.percentage > 0
  )

  const displayedReviews = showAllReviews
    ? reviewsData.reviews
    : reviewsData.reviews.slice(0, 3)

  const hasMoreReviews = reviewsData.reviews.length > 3

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault()
    setAskError("")
    setNeedsLogin(false)
    setAskSuccess(false)

    const trimmed = questionText.trim()
    if (trimmed.length < 5) {
      setAskError("Please enter at least 5 characters for your question.")
      return
    }

    setAsking(true)
    try {
      const res = await fetch(`/api/packages/${pkg.slug}/faqs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      })

      if (res.status === 401) {
        setNeedsLogin(true)
        return
      }

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setAskError(data.error || "Could not submit your question.")
        return
      }

      setQuestionText("")
      setAskSuccess(true)
    } catch {
      setAskError("Network error. Please try again.")
    } finally {
      setAsking(false)
    }
  }

  return (
    <section
      id={SECTION_IDS.reviews}
      className={cn(
        "px-4 lg:px-0 scroll-mt-32 pt-6 border-t border-slate-200/80 dark:border-slate-800 space-y-6",
        className
      )}
    >
      <div className="space-y-4">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Verified Traveler Reviews
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Feedback collected only from confirmed Travelytrip bookings
          </p>
        </div>

        {/* Overall Rating Summary & Breakdown Bars */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 shadow-xs grid grid-cols-1 min-[360px]:grid-cols-[auto_1fr] gap-4 items-center">
          {/* Left Score Block */}
          <div className="flex flex-col items-start min-[360px]:pr-4 min-[360px]:border-r border-slate-100 dark:border-slate-800">
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {reviewsData.avgRating.toFixed(1)}
              </span>
              <span className="text-xs font-medium text-slate-400 dark:text-slate-500">
                / 5.0
              </span>
            </div>

            <div
              className="flex items-center gap-0.5 mt-1"
              aria-label={`${reviewsData.avgRating.toFixed(1)} out of 5 stars`}
            >
              {Array.from({ length: 5 }).map((_, idx) => (
                <Star
                  key={idx}
                  className="w-3.5 h-3.5 text-amber-400 fill-amber-400"
                  aria-hidden="true"
                />
              ))}
            </div>

            <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
              <ShieldCheck
                className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                aria-hidden="true"
              />
              <span>{reviewsData.totalReviews} Verified Reviews</span>
            </p>
          </div>

          {/* Right Distribution Bars */}
          <div className="space-y-1.5 w-full min-w-0">
            {visibleBreakdown.map((row) => (
              <div key={row.stars} className="flex items-center gap-2 text-[11px]">
                <span className="w-7 font-semibold text-slate-700 dark:text-slate-300 shrink-0 tabular-nums">
                  {row.stars}★
                </span>
                <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, row.percentage))}%` }}
                  />
                </div>
                <span className="w-8 text-right font-medium text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                  {row.percentage}%
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Provider Service Score Summary */}
        {providerTrust && (
          <div className="bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-800/60 flex items-center justify-center shrink-0">
                <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                    {providerTrust.businessName} Service Score
                  </h3>
                  {providerTrust.status === "VERIFIED" && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                      <ShieldCheck className="w-3 h-3" />
                      Verified
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-x-2">
                  {providerTrust.baseCity && <span>Based in {providerTrust.baseCity}</span>}
                  {providerTrust.yearsInBusiness && (
                    <span>• {providerTrust.yearsInBusiness}+ yrs operating</span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                    {providerTrust.avgResponseMinutes
                      ? `~${providerTrust.avgResponseMinutes} min response`
                      : "Fast operator SLA"}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-200/80 dark:border-slate-800">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              <div className="text-right">
                <p className="text-xs font-extrabold text-slate-900 dark:text-white leading-none tabular-nums">
                  {providerTrust.totalReviews > 0
                    ? `${providerTrust.avgRating.toFixed(1)} / 5.0`
                    : "Verified Partner"}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {providerTrust.totalReviews > 0
                    ? `${providerTrust.totalReviews} operator ratings`
                    : "Quality monitored"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Individual Verified Review Cards */}
        <div className="space-y-3">
          {displayedReviews.map((review) => {
            const extra = reviewMetaById?.[review.id]
            return (
              <article
                key={review.id}
                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-2.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ReviewAvatar review={review} />
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {review.authorName}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        Traveled {review.travelDateLabel} • {review.travelerType}
                      </p>
                    </div>
                  </div>

                  {review.verifiedBooking && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 text-[10px] font-semibold shrink-0">
                      <ShieldCheck
                        className="w-3 h-3 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                      <span>Verified</span>
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div
                    className="flex items-center gap-0.5"
                    aria-label={`Rated ${review.rating} out of 5 stars`}
                  >
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={cn(
                          "w-3.5 h-3.5",
                          idx < review.rating
                            ? "text-amber-400 fill-amber-400"
                            : "text-slate-200 dark:text-slate-700"
                        )}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  {extra?.providerRating ? (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      Operator Service: {extra.providerRating}★
                    </span>
                  ) : null}
                </div>

                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                  {review.title}
                </h4>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {review.body}
                </p>

                {extra?.providerReply && (
                  <div className="mt-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1">
                    <p className="text-[11px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                      <MessageSquare className="w-3 h-3" />
                      Response from {providerTrust?.businessName || pkg.provider?.businessName || "Operator"}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {extra.providerReply}
                    </p>
                  </div>
                )}
              </article>
            )
          })}
        </div>

        {hasMoreReviews && (
          <button
            type="button"
            onClick={() => setShowAllReviews((prev) => !prev)}
            aria-expanded={showAllReviews}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>
              {showAllReviews
                ? "Show fewer reviews"
                : `Show all ${reviewsData.reviews.length} reviews`}
            </span>
            <ChevronDown
              className={cn(
                "w-4 h-4 transition-transform duration-200",
                showAllReviews && "rotate-180"
              )}
              aria-hidden="true"
            />
          </button>
        )}
      </div>

      {/* Traveler Q&A & FAQs */}
      <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <HelpCircle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>Traveler Q&amp;A &amp; FAQs</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Answers directly from the verified trip operator
            </p>
          </div>
        </div>

        {faqs.length > 0 ? (
          <div className="space-y-2">
            {faqs.map((faq) => {
              const isOpen = openFaqId === faq.id
              return (
                <div
                  key={faq.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                    className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={cn(
                        "w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                  {isOpen && faq.answer && (
                    <div className="px-4 pb-3.5 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            No published FAQs yet. Ask the operator a question below!
          </div>
        )}

        {/* Ask the Operator Form */}
        <form
          onSubmit={handleAskQuestion}
          className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-4 space-y-3 shadow-xs"
        >
          <label
            htmlFor={`ask-operator-${pkg.slug}`}
            className="block text-xs font-bold text-slate-900 dark:text-white"
          >
            Ask the Operator a Question
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id={`ask-operator-${pkg.slug}`}
              type="text"
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder="e.g. Is single-room upgrade or vegetarian Jain food available?"
              maxLength={500}
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={asking}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50 shrink-0"
            >
              {asking ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Ask Operator</span>
            </button>
          </div>

          {askError && (
            <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">{askError}</p>
          )}

          {needsLogin && (
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Please{" "}
              <Link
                href={`/login?callbackUrl=${encodeURIComponent(`/packages/${pkg.slug}`)}`}
                className="text-blue-600 dark:text-blue-400 font-bold underline"
              >
                sign in
              </Link>{" "}
              to ask the operator a question.
            </p>
          )}

          {askSuccess && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>
                Question sent to {providerTrust?.businessName || "the operator"}! Once answered, it will appear here.
              </span>
            </p>
          )}
        </form>
      </div>
    </section>
  )
}

export default PackageReviewsSection
