"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import {
  Calendar,
  CheckCircle2,
  Loader2,
  MessageSquareText,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import {
  getSpecialistInfo,
  normalizePackageTitle,
  type PackageDetailInput,
  type SpecialistInfo,
} from "@/lib/packageDetailData"
import type { BookingPaymentOption } from "./PackageCustomizerCard"

export interface PackageDetailModalsProps {
  pkg: PackageDetailInput
  quoteOpen: boolean
  onCloseQuote: () => void
  specialistOpen: boolean
  onCloseSpecialist: () => void
  onOpenQuote?: () => void
  selectedBatchLabel: string
  effectiveDate: string
  travelers: number
  paymentOption: BookingPaymentOption
  specialist?: SpecialistInfo
}

interface ChatMessage {
  id: string
  sender: "specialist" | "user"
  text: string
  suggestQuote?: boolean
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "TS"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

function buildSpecialistReply(
  question: string,
  promptId: string | undefined,
  specialist: SpecialistInfo,
  pkg: PackageDetailInput,
  batchLabel: string,
  travelers: number
): string {
  if (promptId && specialist.replies[promptId]) {
    return specialist.replies[promptId]
  }

  const q = question.toLowerCase()
  const dest = pkg.destination || "your destination"

  if (q.includes("permit") || q.includes("atal") || q.includes("tunnel") || q.includes("road")) {
    return (
      specialist.replies.permits ??
      `All required route permits, local entry taxes, and mountain-ready transfers for ${dest} are included. Our ground captain verifies live road & tunnel updates 48 hours before your ${batchLabel} departure.`
    )
  }

  if (q.includes("oxygen") || q.includes("ams") || q.includes("altitude") || q.includes("health")) {
    return (
      specialist.replies.altitude ??
      `Our ${dest} route follows a gradual acclimatization profile with experienced local captains, medical first-aid support, and 24/7 trip desk monitoring.`
    )
  }

  if (q.includes("camp") || q.includes("heat") || q.includes("warm") || q.includes("stay") || q.includes("hotel") || q.includes("room")) {
    return (
      specialist.replies.camps ??
      specialist.replies["meals-stays"] ??
      `All verified stays on this ${dest} itinerary include private attached washrooms, cozy thermal bedding, and vetted hospitality partners rated 4.7★+.`
    )
  }

  if (q.includes("suv") || q.includes("cab") || q.includes("private") || q.includes("upgrade") || q.includes("custom") || q.includes("date")) {
    return (
      specialist.replies["custom-date"] ??
      `We can customize a private SUV upgrade or tailored departure date for your group of ${travelers} ${travelers === 1 ? "adult" : "adults"}. Tap "Request Custom Quote" below and we'll send an itemized split within 15 minutes.`
    )
  }

  if (q.includes("veg") || q.includes("jain") || q.includes("food") || q.includes("meal") || q.includes("diet")) {
    return `100% vegetarian, Jain, and regional meal preferences are accommodated across every hotel & camp on our ${dest} circuit—just note it at checkout or in a custom quote request.`
  }

  if (q.includes("cancel") || q.includes("refund") || q.includes("lock") || q.includes("999")) {
    return (
      specialist.replies.cancellation ??
      `You can lock the ${batchLabel} price for just ₹999 today with 100% free cancellation up to 7 days prior to departure, and pay the remaining balance 7 days before travel.`
    )
  }

  return `${specialist.replies.default} (Selected batch: ${batchLabel} for ${travelers} ${travelers === 1 ? "adult" : "adults"}.)`
}

interface QuoteBottomSheetBodyProps {
  pkg: PackageDetailInput
  onClose: () => void
  selectedBatchLabel: string
  effectiveDate: string
  travelers: number
  paymentOption: BookingPaymentOption
}

function QuoteBottomSheetBody({
  pkg,
  onClose,
  selectedBatchLabel,
  effectiveDate,
  travelers,
  paymentOption,
}: QuoteBottomSheetBodyProps) {
  const [fullName, setFullName] = useState("")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState("")
  const [notes, setNotes] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [submittedRef, setSubmittedRef] = useState<string | null>(null)

  const displayTitle = normalizePackageTitle(pkg.title)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setValidationError(null)

    const trimmedName = fullName.trim()
    const trimmedPhone = phone.trim()
    const trimmedEmail = email.trim()

    if (!trimmedName || !trimmedPhone || !trimmedEmail) {
      setValidationError("Please enter your name, phone number, and email.")
      return
    }

    setIsSubmitting(true)

    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "CALLBACK",
          packageId: pkg.id,
          packageSlug: pkg.slug,
          packageTitle: displayTitle,
          name: trimmedName,
          phone: trimmedPhone,
          email: trimmedEmail,
          travelers,
          preferredMonth: selectedBatchLabel,
          travelDate: effectiveDate,
          batchLabel: selectedBatchLabel,
          paymentPlan: paymentOption === "lock" ? "lock999" : "full",
          message: notes.trim() || undefined,
        }),
      })

      const data = (await res.json().catch(() => null)) as {
        id?: string
        referenceCode?: string
        error?: string
      } | null

      if (res.ok && data?.referenceCode) {
        setSubmittedRef(data.referenceCode)
      } else {
        setValidationError(
          data?.error || "Unable to submit your inquiry right now. Please try again."
        )
      }
    } catch {
      setValidationError(
        "Network error while submitting your request. Please check your connection and try again."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-backdrop-fade"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quote-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 max-h-[90dvh] overflow-y-auto shadow-2xl space-y-4 animate-sheet-up"
      >
        {/* Mobile Drag Handle */}
        <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto sm:hidden" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              Free Custom Itinerary &amp; Callback
            </span>
            <h3
              id="quote-modal-title"
              className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5"
            >
              Get a Custom Quote
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {displayTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quote modal"
            className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-2 -mt-1 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pre-filled Trip Configuration Summary */}
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
            <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>{selectedBatchLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
              <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              {travelers} {travelers === 1 ? "Adult" : "Adults"}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
              {paymentOption === "lock" ? "Lock @ ₹999" : "Full Pay"}
            </span>
          </div>
        </div>

        {submittedRef ? (
          <div className="py-5 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">
                Ref #{submittedRef}
              </span>
              <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                Callback Request Confirmed!
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed max-w-xs mx-auto">
                Our {pkg.destination} specialist desk has your details for{" "}
                <strong className="text-slate-800 dark:text-slate-200">
                  {selectedBatchLabel} ({travelers}{" "}
                  {travelers === 1 ? "Adult" : "Adults"})
                </strong>{" "}
                and will share a tailored quote within 15 minutes.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[46px] py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            {validationError && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-medium">
                {validationError}
              </div>
            )}

            <div>
              <label
                htmlFor="quote-full-name"
                className="font-semibold text-slate-700 dark:text-slate-300 block mb-1"
              >
                Full Name
              </label>
              <input
                id="quote-full-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Aryan Raj"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="quote-phone"
                  className="font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Phone / WhatsApp
                </label>
                <input
                  id="quote-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="quote-email"
                  className="font-semibold text-slate-700 dark:text-slate-300 block mb-1"
                >
                  Email Address
                </label>
                <input
                  id="quote-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="quote-notes"
                className="font-semibold text-slate-700 dark:text-slate-300 block mb-1"
              >
                Customization Preferences{" "}
                <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <textarea
                id="quote-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Private SUV upgrade, flight add-ons, room preferences, dietary notes..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[48px] py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending Request...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Get My Custom Quote</span>
                </>
              )}
            </button>

            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-center gap-1.5 pt-0.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Zero spam • Instant specialist response</span>
            </p>
          </form>
        )}
      </div>
    </div>
  )
}

interface SpecialistChatDrawerProps {
  pkg: PackageDetailInput
  isOpen: boolean
  onClose: () => void
  onSwitchToQuote?: () => void
  selectedBatchLabel: string
  travelers: number
  specialist: SpecialistInfo
}

function SpecialistChatDrawer({
  pkg,
  isOpen,
  onClose,
  onSwitchToQuote,
  selectedBatchLabel,
  travelers,
  specialist,
}: SpecialistChatDrawerProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "greeting",
      sender: "specialist",
      text: specialist.greeting,
    },
  ])
  const [draft, setDraft] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const msgCounterRef = useRef(0)

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) {
        clearTimeout(replyTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [isOpen, messages.length, isTyping])

  if (!isOpen) return null

  const initials = getInitials(specialist.specialistName)
  const displayTitle = normalizePackageTitle(pkg.title)

  const dispatchQuestion = (questionText: string, promptId?: string) => {
    const cleanText = questionText.trim()
    if (!cleanText || isTyping) return

    msgCounterRef.current += 1
    const userMsgId = `user-${msgCounterRef.current}`
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, sender: "user", text: cleanText },
    ])
    setDraft("")
    setIsTyping(true)

    if (replyTimerRef.current) {
      clearTimeout(replyTimerRef.current)
    }

    replyTimerRef.current = setTimeout(() => {
      const replyText = buildSpecialistReply(
        cleanText,
        promptId,
        specialist,
        pkg,
        selectedBatchLabel,
        travelers
      )
      msgCounterRef.current += 1
      const specMsgId = `spec-${msgCounterRef.current}`
      setMessages((prev) => [
        ...prev,
        {
          id: specMsgId,
          sender: "specialist",
          text: replyText,
          suggestQuote: true,
        },
      ])
      setIsTyping(false)
    }, 360)
  }

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    dispatchQuestion(draft)
  }

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-backdrop-fade"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="specialist-chat-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[430px] mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[82dvh] max-h-[680px] animate-sheet-up"
      >
        {/* Drawer Header */}
        <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative w-10 h-10 rounded-full bg-blue-600 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
              {initials}
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-900" />
            </div>
            <div className="min-w-0">
              <h3
                id="specialist-chat-title"
                className="text-sm font-extrabold truncate"
              >
                Chat with a {specialist.label}
              </h3>
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-semibold mt-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="truncate">
                  Online • Replies in &lt; 2 mins
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close specialist chat"
            className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Active Trip Context Strip */}
        <div className="px-4 py-2 bg-slate-100/90 dark:bg-slate-800/90 border-b border-slate-200/80 dark:border-slate-700 text-[11px] font-medium text-slate-600 dark:text-slate-300 flex items-center justify-between gap-2 shrink-0">
          <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
            {displayTitle}
          </span>
          <span className="shrink-0 text-slate-500 dark:text-slate-400 tabular-nums">
            {selectedBatchLabel} • {travelers}{" "}
            {travelers === 1 ? "Adult" : "Adults"}
          </span>
        </div>

        {/* Chat Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-slate-950/60">
          {messages.map((msg) => {
            const isUser = msg.sender === "user"
            return (
              <div
                key={msg.id}
                className={cn(
                  "flex flex-col gap-1.5",
                  isUser ? "items-end" : "items-start"
                )}
              >
                {!isUser && (
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 px-1">
                    {specialist.specialistName} • {specialist.label}
                  </span>
                )}
                <div
                  className={cn(
                    "max-w-[85%] px-3.5 py-2.5 text-xs leading-relaxed",
                    isUser
                      ? "bg-blue-600 text-white rounded-2xl rounded-tr-sm shadow-xs"
                      : "bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl rounded-tl-sm shadow-2xs"
                  )}
                >
                  {msg.text}
                </div>

                {!isUser && msg.suggestQuote && onSwitchToQuote && (
                  <button
                    type="button"
                    onClick={onSwitchToQuote}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition cursor-pointer"
                  >
                    <MessageSquareText className="w-3.5 h-3.5" />
                    <span>Request Custom Quote</span>
                  </button>
                )}
              </div>
            )
          })}

          {isTyping && (
            <div className="flex items-start gap-2">
              <div className="px-3.5 py-2.5 rounded-2xl rounded-tl-sm bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:120ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:240ms]" />
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Quick-Tap Prompt Chips */}
        <div className="px-3 py-2 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {specialist.quickPrompts.map((chip) => (
            <button
              key={chip.id}
              type="button"
              disabled={isTyping}
              onClick={() => dispatchQuestion(chip.prompt, chip.id)}
              className="shrink-0 min-h-[36px] px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap transition cursor-pointer disabled:opacity-50"
            >
              {chip.label}
            </button>
          ))}
        </div>

        {/* Live Composer */}
        <form
          onSubmit={handleFormSubmit}
          className="px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] sm:pb-2.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ask about permits, weather, stays..."
            aria-label="Message specialist"
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          />
          <button
            type="submit"
            disabled={!draft.trim() || isTyping}
            aria-label="Send message"
            className="min-w-[44px] min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white flex items-center justify-center transition cursor-pointer active:scale-95 shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  )
}

export function PackageDetailModals({
  pkg,
  quoteOpen,
  onCloseQuote,
  specialistOpen,
  onCloseSpecialist,
  onOpenQuote,
  selectedBatchLabel,
  effectiveDate,
  travelers,
  paymentOption,
  specialist: specialistProp,
}: PackageDetailModalsProps) {
  const specialist = useMemo(
    () => specialistProp ?? getSpecialistInfo(pkg),
    [specialistProp, pkg]
  )

  const anyOpen = quoteOpen || specialistOpen

  useEffect(() => {
    if (!anyOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (specialistOpen) onCloseSpecialist()
        else if (quoteOpen) onCloseQuote()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [anyOpen, quoteOpen, specialistOpen, onCloseQuote, onCloseSpecialist])

  const handleSwitchToQuote = onOpenQuote
    ? () => {
        onCloseSpecialist()
        onOpenQuote()
      }
    : undefined

  return (
    <>
      {quoteOpen && (
        <QuoteBottomSheetBody
          pkg={pkg}
          onClose={onCloseQuote}
          selectedBatchLabel={selectedBatchLabel}
          effectiveDate={effectiveDate}
          travelers={travelers}
          paymentOption={paymentOption}
        />
      )}

      <SpecialistChatDrawer
        key={pkg.id}
        pkg={pkg}
        isOpen={specialistOpen}
        onClose={onCloseSpecialist}
        onSwitchToQuote={handleSwitchToQuote}
        selectedBatchLabel={selectedBatchLabel}
        travelers={travelers}
        specialist={specialist}
      />
    </>
  )
}

export default PackageDetailModals
