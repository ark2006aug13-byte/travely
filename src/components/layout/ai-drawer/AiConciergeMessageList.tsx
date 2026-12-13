"use client"

import React, { memo, useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Loader2, Star } from "lucide-react"
import {
  ConciergeMessage,
  ConciergePackageRecommendation,
  FALLBACK_CONCIERGE_IMAGE,
  POSITIVE_TRUST_LINE,
} from "@/lib/aiConciergeEngine"

export interface AiConciergeMessageListProps {
  messages: ConciergeMessage[]
  loading: boolean
  typingLabel?: string
  onBookPackage: (pkg: ConciergePackageRecommendation) => void
  onCloseDrawer: () => void
  messagesEndRef: React.RefObject<HTMLDivElement | null>
}

function renderDayBullet(bullet: string) {
  const colonIndex = bullet.indexOf(":")
  const hasDayPrefix = colonIndex > 0 && colonIndex <= 14

  if (!hasDayPrefix) {
    return <span>{bullet}</span>
  }

  const prefix = bullet.slice(0, colonIndex + 1)
  const detail = bullet.slice(colonIndex + 1).trimStart()

  return (
    <>
      <strong className="font-semibold text-slate-900 dark:text-white">
        {prefix}
      </strong>{" "}
      <span>{detail}</span>
    </>
  )
}

function RecommendedPackageThumbnail({
  src,
  alt,
}: {
  src: string
  alt: string
}) {
  const [useFallback, setUseFallback] = useState(false)
  const [isLoaded, setIsLoaded] = useState(false)

  const activeSrc = useFallback
    ? FALLBACK_CONCIERGE_IMAGE
    : src || FALLBACK_CONCIERGE_IMAGE

  const handleImgRef = useCallback((node: HTMLImageElement | null) => {
    if (node && node.complete && node.naturalWidth > 0) {
      setIsLoaded(true)
    }
  }, [])

  return (
    <div
      className={`relative w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 ${
        isLoaded ? "" : "animate-pulse"
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- Package URLs from concierge engine / DB may resolve from external hosts */}
      <img
        ref={handleImgRef}
        src={activeSrc}
        alt={alt}
        width={64}
        height={64}
        decoding="async"
        loading="eager"
        onLoad={() => setIsLoaded(true)}
        onError={() => {
          if (!useFallback && activeSrc !== FALLBACK_CONCIERGE_IMAGE) {
            setUseFallback(true)
          } else {
            setIsLoaded(true)
          }
        }}
        className={`w-16 h-16 rounded-lg object-cover transition-opacity duration-150 ${
          isLoaded ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  )
}

const RecommendedPackageCard = memo(function RecommendedPackageCard({
  pkg,
  onBookPackage,
  onCloseDrawer,
}: {
  pkg: ConciergePackageRecommendation
  onBookPackage: (pkg: ConciergePackageRecommendation) => void
  onCloseDrawer: () => void
}) {
  const displayLocation = pkg.compactLocation || pkg.location
  const ratingText = Number(pkg.avgRating || 4.8).toFixed(1)
  const targetUrl = pkg.url || `/packages/${pkg.slug}`
  const ctaClassName =
    "bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg shrink-0 active:scale-95 transition duration-150 whitespace-nowrap inline-flex items-center justify-center"

  return (
    <div className="space-y-1.5 pt-0.5">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
        RECOMMENDED PACKAGE
      </p>
      <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 flex items-center gap-3 shadow-xs">
        <RecommendedPackageThumbnail
          key={pkg.imageUrl || FALLBACK_CONCIERGE_IMAGE}
          src={pkg.imageUrl}
          alt={pkg.title}
        />

        <div className="min-w-0 flex-1">
          <h3 className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
            {pkg.title}
          </h3>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1 min-w-0">
            <span className="truncate">
              📍 {displayLocation} • {pkg.durationLabel}
            </span>
            <span aria-hidden="true" className="shrink-0">
              •
            </span>
            <span className="inline-flex items-center gap-0.5 shrink-0 font-semibold text-slate-700 dark:text-slate-200">
              <Star
                className="w-2.5 h-2.5 fill-amber-400 text-amber-400"
                aria-hidden="true"
              />
              <span>{ratingText}</span>
            </span>
          </p>
          <div className="mt-1 flex flex-wrap items-baseline">
            <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
              ₹{pkg.pricePerPerson.toLocaleString("en-IN")}
            </span>
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 ml-1.5 whitespace-nowrap">
              Lock @ ₹{pkg.lockPrice.toLocaleString("en-IN")}
            </span>
          </div>
        </div>

        {pkg.isCustomPlan ? (
          <button
            type="button"
            onClick={() => onBookPackage(pkg)}
            className={`${ctaClassName} cursor-pointer`}
          >
            Book →
          </button>
        ) : (
          <Link
            href={targetUrl}
            onClick={onCloseDrawer}
            className={ctaClassName}
          >
            Book →
          </Link>
        )}
      </div>
    </div>
  )
})

const MessageItem = memo(function MessageItem({
  msg,
  onBookPackage,
  onCloseDrawer,
}: {
  msg: ConciergeMessage
  onBookPackage: (pkg: ConciergePackageRecommendation) => void
  onCloseDrawer: () => void
}) {
  if (msg.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="bg-blue-600 text-white text-xs px-3.5 py-2.5 rounded-2xl rounded-br-sm max-w-[82%] ml-auto shadow-xs leading-relaxed break-words">
          {msg.content}
        </div>
      </div>
    )
  }

  const plan = msg.plan
  const showPriceDeltaPill = Boolean(
    plan?.priceDeltaText && (plan.appliedModifiers?.length ?? 0) > 1
  )
  const hasDiffRow = Boolean(plan?.diffPills?.length) || showPriceDeltaPill

  return (
    <div>
      <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 tracking-wider mb-1">
        ✨ TRAVELY AI
      </div>

      {plan ? (
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3 text-xs text-slate-800 dark:text-slate-100 space-y-2.5">
          {/* 1-Line Intro + Budget Confirmation Pill */}
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-slate-800 dark:text-slate-100 leading-relaxed">
              {plan.intro}
            </p>
            {plan.budgetBadge && (
              <span className="inline-block bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                {plan.budgetBadge}
              </span>
            )}
            {hasDiffRow && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {plan.diffPills?.map((pill) => (
                  <span
                    key={pill}
                    className="inline-flex items-center bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 text-[10px] font-semibold px-2 py-0.5 rounded-full"
                  >
                    {pill}
                  </span>
                ))}
                {showPriceDeltaPill && (
                  <span className="inline-flex items-center bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 text-[10px] font-semibold px-2 py-0.5 rounded-full">
                    {plan.priceDeltaText}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Scannable 3-Bullet Day Plan */}
          {plan.bullets.length > 0 && (
            <ul className="space-y-1.5 leading-relaxed text-slate-700 dark:text-slate-200">
              {plan.bullets.map((bullet, bulletIdx) => (
                <li
                  key={bulletIdx}
                  className="flex items-start gap-2 leading-relaxed"
                >
                  <span
                    aria-hidden="true"
                    className="mt-1.5 w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 shrink-0"
                  />
                  <span className="min-w-0">{renderDayBullet(bullet)}</span>
                </li>
              ))}
            </ul>
          )}

          {/* Positive Conversion Trust Line */}
          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 leading-snug">
            {plan.trustNote || POSITIVE_TRUST_LINE}
          </p>

          {/* Recommended Package Card */}
          {plan.packageCard && (
            <RecommendedPackageCard
              pkg={plan.packageCard}
              onBookPackage={onBookPackage}
              onCloseDrawer={onCloseDrawer}
            />
          )}
        </div>
      ) : (
        <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3 text-xs text-slate-800 dark:text-slate-100 space-y-2.5 leading-relaxed">
          <p>{msg.content}</p>
        </div>
      )}
    </div>
  )
})

const prefetchedPackageRoutes = new Set<string>()

function AiConciergeMessageListComponent({
  messages,
  loading,
  typingLabel,
  onBookPackage,
  onCloseDrawer,
  messagesEndRef,
}: AiConciergeMessageListProps) {
  const router = useRouter()

  // Auto-prefetch catalog DB package routes on render so clicking "Book →" transitions near-instantly
  useEffect(() => {
    if (typeof router.prefetch !== "function") return
    for (const msg of messages) {
      const pkg = msg.plan?.packageCard
      if (!pkg || pkg.isCustomPlan) continue
      const targetUrl = pkg.url || (pkg.slug ? `/packages/${pkg.slug}` : "")
      if (!targetUrl || !targetUrl.startsWith("/")) continue
      if (prefetchedPackageRoutes.has(targetUrl)) continue
      prefetchedPackageRoutes.add(targetUrl)
      router.prefetch(targetUrl)
    }
  }, [messages, router])

  return (
    <div className="w-full space-y-4">
      {messages.map((msg) => (
        <MessageItem
          key={msg.id}
          msg={msg}
          onBookPackage={onBookPackage}
          onCloseDrawer={onCloseDrawer}
        />
      ))}

      {/* Animated Loading / Typing Indicator */}
      {loading && (
        <div>
          <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 tracking-wider mb-1">
            ✨ TRAVELY AI
          </div>
          <div
            role="status"
            aria-live="polite"
            className="bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3 text-xs text-slate-800 dark:text-slate-100 space-y-2"
          >
            <div className="flex items-center gap-2 font-semibold text-blue-600 dark:text-blue-400">
              <Loader2
                className="w-3.5 h-3.5 animate-spin shrink-0 text-blue-600 dark:text-blue-400"
                aria-hidden="true"
              />
              <span>{typingLabel || "✨ Crafting your personalized plan..."}</span>
              <span
                className="inline-flex items-center gap-0.5 ml-0.5"
                aria-hidden="true"
              >
                <span className="w-1 h-1 rounded-full bg-blue-600 dark:bg-blue-400 animate-bounce [animation-delay:-0.24s]" />
                <span className="w-1 h-1 rounded-full bg-blue-600 dark:bg-blue-400 animate-bounce [animation-delay:-0.12s]" />
                <span className="w-1 h-1 rounded-full bg-blue-600 dark:bg-blue-400 animate-bounce" />
              </span>
            </div>
            <div className="space-y-1.5 animate-pulse">
              <div className="h-2.5 bg-slate-200/80 dark:bg-slate-800 rounded-full w-4/5" />
              <div className="h-2.5 bg-slate-200/80 dark:bg-slate-800 rounded-full w-3/5" />
            </div>
          </div>
        </div>
      )}

      <div ref={messagesEndRef} className="h-px" />
    </div>
  )
}

export const AiConciergeMessageList = memo(AiConciergeMessageListComponent)
export default AiConciergeMessageList
