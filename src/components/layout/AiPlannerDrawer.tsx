"use client"

import React, { useState, useEffect, useRef, useCallback } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import {
  X,
  Send,
  Loader2,
  RotateCcw,
  Lock,
  CheckCircle2,
  ShieldCheck,
  PhoneCall,
} from "lucide-react"
import {
  type ConciergeContext,
  type ConciergeMessage,
  type ConciergePackageRecommendation,
  type ConciergeStructuredPlan,
  createConciergeMessageId,
  formatInr,
  generateConciergeResponse,
  PREFETCH_PACKAGE_URLS,
  refineConciergePlan,
} from "@/lib/aiConciergeEngine"
import { AiConciergeWelcome } from "@/components/layout/ai-drawer/AiConciergeWelcome"
import { AiConciergeMessageList } from "@/components/layout/ai-drawer/AiConciergeMessageList"

export interface AiPlannerDrawerEventDetail {
  message?: string
  prompt?: string
  destination?: string
  duration?: string
  travelStyle?: string
  budget?: string
  autoSubmit?: boolean
}

const EXCLUDED_ROUTES = [
  "/login",
  "/signup",
  "/phone-login",
  "/forgot-password",
  "/reset-password",
  "/admin",
  "/provider",
]

const INITIAL_QUERY_TYPING_MS = 60
const MODIFIER_REFINEMENT_TYPING_MS = 500
const DRAWER_CLOSE_MS = 180

export function buildConciergePromptFromDetail(
  detail?: AiPlannerDrawerEventDetail
): string {
  if (!detail) return ""
  if (detail.message?.trim()) return detail.message.trim()
  if (detail.prompt?.trim()) return detail.prompt.trim()

  if (detail.destination?.trim()) {
    const parts = [`Plan a trip to ${detail.destination.trim()}`]
    if (detail.duration?.trim()) parts.push(`for ${detail.duration.trim()}`)
    if (detail.travelStyle?.trim()) parts.push(`(${detail.travelStyle.trim()})`)
    if (detail.budget?.trim()) parts.push(`under ${detail.budget.trim()}`)
    return parts.join(" ")
  }

  return ""
}

function getLatestPlan(
  list: ConciergeMessage[]
): ConciergeStructuredPlan | undefined {
  for (let i = list.length - 1; i >= 0; i -= 1) {
    if (list[i].role === "assistant" && list[i].plan) {
      return list[i].plan
    }
  }
  return undefined
}

function isStandaloneChipSwitch(chip: string): boolean {
  const q = chip.toLowerCase()
  return (
    q.includes("talk to support") ||
    q.includes("3 days in goa") ||
    q.includes("rishikesh rafting")
  )
}

export interface UseTravelyConciergeOptions {
  isOpen: boolean
  userDefaultName?: string | null
  userDefaultEmail?: string | null
  onClose: () => void
}

export function useTravelyConcierge({
  isOpen,
  userDefaultName,
  userDefaultEmail,
  onClose,
}: UseTravelyConciergeOptions) {
  const router = useRouter()

  const [messages, setMessages] = useState<ConciergeMessage[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [typingLabel, setTypingLabel] = useState<string | undefined>(undefined)

  // Inline "Lock Custom Trip @ ₹999" reservation panel state
  const [customReservePkg, setCustomReservePkg] =
    useState<ConciergePackageRecommendation | null>(null)
  const [reserveName, setReserveName] = useState("")
  const [reservePhone, setReservePhone] = useState("")
  const [reserveSubmitting, setReserveSubmitting] = useState(false)
  const [reserveError, setReserveError] = useState<string | null>(null)
  const [reserveRef, setReserveRef] = useState<string | null>(null)

  const messagesRef = useRef<ConciergeMessage[]>([])
  const loadingRef = useRef(false)
  const responseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const prefetchedUrlsRef = useRef<Set<string>>(new Set())
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const reservePanelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    loadingRef.current = loading
  }, [loading])

  const prefetchPackageUrl = useCallback(
    (pkg?: ConciergePackageRecommendation) => {
      if (!pkg || pkg.isCustomPlan) return
      const targetUrl = pkg.url || (pkg.slug ? `/packages/${pkg.slug}` : "")
      if (!targetUrl || prefetchedUrlsRef.current.has(targetUrl)) return
      prefetchedUrlsRef.current.add(targetUrl)
      router.prefetch(targetUrl)
    },
    [router]
  )

  const clearResponseTimer = useCallback(() => {
    if (responseTimerRef.current) {
      clearTimeout(responseTimerRef.current)
      responseTimerRef.current = null
    }
  }, [])

  const resetReservationState = useCallback(() => {
    setCustomReservePkg(null)
    setReserveSubmitting(false)
    setReserveError(null)
    setReserveRef(null)
  }, [])

  const runConciergeTurn = useCallback(
    (
      rawText: string,
      mode: "query" | "chip",
      options?: { force?: boolean }
    ) => {
      const text = rawText.trim()
      if (!text) return
      if (loadingRef.current && !options?.force) return

      clearResponseTimer()
      resetReservationState()

      const currentMessages = messagesRef.current
      const previousPlan = getLatestPlan(currentMessages)
      const context: ConciergeContext | undefined = previousPlan
        ? {
            destinationKey: previousPlan.destinationKey,
            currentPlan: previousPlan,
            modifiersApplied: previousPlan.appliedModifiers,
          }
        : undefined

      const response =
        mode === "chip" && previousPlan && !isStandaloneChipSwitch(text)
          ? refineConciergePlan(previousPlan, text)
          : generateConciergeResponse(text, context)

      prefetchPackageUrl(response.plan.packageCard)

      const userMessage: ConciergeMessage = {
        id: createConciergeMessageId("user"),
        role: "user",
        content: text,
      }

      const nextMessages = [...currentMessages, userMessage]
      messagesRef.current = nextMessages
      setMessages(nextMessages)
      if (mode === "query") {
        setInput("")
      }

      const typingDelayMs =
        mode === "chip"
          ? MODIFIER_REFINEMENT_TYPING_MS
          : INITIAL_QUERY_TYPING_MS

      loadingRef.current = true
      setLoading(true)
      setTypingLabel(response.typingLabel)

      responseTimerRef.current = setTimeout(() => {
        responseTimerRef.current = null
        const assistantMessage: ConciergeMessage = {
          id: createConciergeMessageId("ai"),
          role: "assistant",
          content: response.plan.intro,
          plan: response.plan,
          typingLabel: response.typingLabel,
        }

        const completedMessages = [...messagesRef.current, assistantMessage]
        messagesRef.current = completedMessages
        setMessages(completedMessages)
        loadingRef.current = false
        setLoading(false)
        setTypingLabel(undefined)
      }, typingDelayMs)
    },
    [clearResponseTimer, prefetchPackageUrl, resetReservationState]
  )

  const activePlan = getLatestPlan(messages)
  const activeChips =
    !loading && messages.length > 0 && activePlan?.modifierChips?.length
      ? activePlan.modifierChips
      : []

  // Warm-prefetch top starter package routes on first open + active plan route
  useEffect(() => {
    if (!isOpen) return
    for (const url of PREFETCH_PACKAGE_URLS.slice(0, 3)) {
      if (!prefetchedUrlsRef.current.has(url)) {
        prefetchedUrlsRef.current.add(url)
        router.prefetch(url)
      }
    }
    if (activePlan?.packageCard) {
      prefetchPackageUrl(activePlan.packageCard)
    }
  }, [isOpen, activePlan, prefetchPackageUrl, router])

  // Auto-scroll to latest message or typing indicator
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
    }
  }, [messages, loading, isOpen])

  // Auto-scroll inline custom lock panel into view when opened or confirmed
  useEffect(() => {
    if (isOpen && (customReservePkg || reserveRef)) {
      reservePanelRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      })
    }
  }, [customReservePkg, reserveRef, isOpen])

  // Clean up pending response timer on unmount
  useEffect(() => {
    return () => {
      clearResponseTimer()
    }
  }, [clearResponseTimer])

  const handleReset = useCallback(() => {
    clearResponseTimer()
    loadingRef.current = false
    setLoading(false)
    setTypingLabel(undefined)
    messagesRef.current = []
    setMessages([])
    setInput("")
    resetReservationState()
  }, [clearResponseTimer, resetReservationState])

  const handleSubmit = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault()
      if (!input.trim() || loading) return
      runConciergeTurn(input, "query")
    },
    [input, loading, runConciergeTurn]
  )

  const handlePromptSelect = useCallback(
    (prompt: string) => {
      runConciergeTurn(prompt, "query")
    },
    [runConciergeTurn]
  )

  const handleModifierChipClick = useCallback(
    (chip: string) => {
      runConciergeTurn(chip, "chip")
    },
    [runConciergeTurn]
  )

  const handleBookPackage = useCallback(
    (pkg: ConciergePackageRecommendation) => {
      if (!pkg.isCustomPlan) {
        onClose()
        router.push(pkg.url || `/packages/${pkg.slug}`)
        return
      }

      setReserveName((prev) => prev || userDefaultName || "")
      setReserveError(null)
      setReserveRef(null)
      setCustomReservePkg(pkg)
    },
    [onClose, router, userDefaultName]
  )

  const handleReserveSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      if (!customReservePkg || reserveSubmitting) return

      const trimmedName = reserveName.trim()
      const trimmedPhone = reservePhone.trim()
      const phoneDigits = trimmedPhone.replace(/\D/g, "")

      if (trimmedName.length < 2 || phoneDigits.length < 10) {
        setReserveError(
          "Please enter your full name and a valid 10-digit phone number."
        )
        return
      }

      setReserveError(null)
      setReserveSubmitting(true)

      try {
        const modifierSummary = activePlan?.appliedModifiers?.length
          ? `Modifiers: ${activePlan.appliedModifiers.join(", ")}`
          : ""
        const res = await fetch("/api/inquiries", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "AI_CONSULTATION",
            packageId: customReservePkg.id,
            packageSlug: customReservePkg.slug,
            packageTitle: customReservePkg.title,
            destination: customReservePkg.compactLocation,
            name: trimmedName,
            phone: trimmedPhone,
            email: userDefaultEmail || undefined,
            preferredMonth: activePlan?.selectedDateWindow || undefined,
            message: [
              `Custom lock @ ₹${customReservePkg.lockPrice || 999}`,
              `Quoted ₹${customReservePkg.pricePerPerson}/person`,
              modifierSummary,
            ]
              .filter(Boolean)
              .join(" | "),
            paymentPlan: "lock999",
            source: "ai-concierge-drawer",
          }),
        })

        const data = (await res.json().catch(() => null)) as {
          id?: string
          referenceCode?: string
          error?: string
        } | null

        if (res.ok && data?.referenceCode) {
          setReserveRef(data.referenceCode)
        } else {
          setReserveError(
            data?.error ||
              "Unable to reserve your custom slot right now. Please try again."
          )
        }
      } catch {
        setReserveError(
          "Network error while submitting your request. Please check your connection and try again."
        )
      } finally {
        setReserveSubmitting(false)
      }
    },
    [
      activePlan,
      customReservePkg,
      reserveName,
      reservePhone,
      reserveSubmitting,
      userDefaultEmail,
    ]
  )

  return {
    messages,
    input,
    setInput,
    loading,
    typingLabel,
    activePlan,
    activeChips,
    customReservePkg,
    reserveName,
    setReserveName,
    reservePhone,
    setReservePhone,
    reserveSubmitting,
    reserveError,
    reserveRef,
    messagesEndRef,
    reservePanelRef,
    inputRef,
    runConciergeTurn,
    resetReservationState,
    handleReset,
    handleSubmit,
    handlePromptSelect,
    handleModifierChipClick,
    handleBookPackage,
    handleReserveSubmit,
  }
}

export function ConciergeModifierChipsStrip({
  chips,
  onSelectChip,
}: {
  chips: string[]
  onSelectChip: (chip: string) => void
}) {
  if (chips.length === 0) return null

  return (
    <div
      aria-label="Trip refinement suggestions"
      className="flex items-center gap-2 overflow-x-auto no-scrollbar px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0"
    >
      {chips.map((chip) => {
        const lower = chip.toLowerCase()
        const isPhoneChip =
          chip.includes("+91") || lower.includes("call support")
        const isWhatsappChip = lower.includes("whatsapp")

        if (isPhoneChip) {
          return (
            <a
              key={chip}
              href="tel:+919876543210"
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 active:scale-95 transition"
            >
              <PhoneCall className="w-3 h-3 shrink-0" />
              <span>{chip}</span>
            </a>
          )
        }

        if (isWhatsappChip) {
          return (
            <a
              key={chip}
              href="https://wa.me/919876543210"
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 active:scale-95 transition"
            >
              <span>{chip}</span>
            </a>
          )
        }

        return (
          <button
            key={chip}
            type="button"
            onClick={() => onSelectChip(chip)}
            className="shrink-0 whitespace-nowrap px-3 py-1.5 rounded-full bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-950/50 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-500 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-300 active:scale-95 transition cursor-pointer"
          >
            {chip}
          </button>
        )
      })}
    </div>
  )
}

export function ConciergeCustomReservePanel({
  pkg,
  selectedDateWindow,
  reservePanelRef,
  reserveName,
  onChangeReserveName,
  reservePhone,
  onChangeReservePhone,
  reserveSubmitting,
  reserveError,
  reserveRef,
  onSubmit,
  onDismiss,
  onDone,
}: {
  pkg: ConciergePackageRecommendation
  selectedDateWindow?: string
  reservePanelRef: React.RefObject<HTMLDivElement | null>
  reserveName: string
  onChangeReserveName: (val: string) => void
  reservePhone: string
  onChangeReservePhone: (val: string) => void
  reserveSubmitting: boolean
  reserveError: string | null
  reserveRef: string | null
  onSubmit: (e: React.FormEvent) => void
  onDismiss: () => void
  onDone: () => void
}) {
  return (
    <div
      ref={reservePanelRef}
      className="rounded-2xl bg-slate-50 dark:bg-slate-900 border border-blue-200 dark:border-blue-800/80 p-3.5 shadow-sm space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Lock Custom Trip @ ₹{pkg.lockPrice}</span>
          </div>
          <h3 className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 truncate">
            {pkg.title}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            {pkg.durationLabel} •{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {formatInr(pkg.pricePerPerson)}
            </span>{" "}
            / person
            {selectedDateWindow ? ` • ${selectedDateWindow}` : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close custom trip reservation panel"
          className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {reserveRef ? (
        <div className="bg-white dark:bg-slate-950 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3 text-center space-y-2">
          <div className="w-9 h-9 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
              Ref #{reserveRef}
            </span>
            <p className="text-xs font-bold text-slate-900 dark:text-white">
              Custom Slot Lock Requested!
            </p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              Our {pkg.compactLocation} specialist will reach out on{" "}
              <span className="font-semibold text-slate-800 dark:text-slate-100">
                {reservePhone}
              </span>{" "}
              within 15 mins to confirm your ₹{pkg.lockPrice} lock.
            </p>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onDismiss}
              className="flex-1 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              Keep Planning
            </button>
            <button
              type="button"
              onClick={onDone}
              className="flex-1 min-h-[38px] rounded-xl bg-blue-600 hover:bg-blue-700 text-[11px] font-bold text-white transition cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-2.5">
          {reserveError && (
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-[11px] font-medium text-amber-800 dark:text-amber-300">
              {reserveError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-2">
            <input
              type="text"
              required
              value={reserveName}
              onChange={(e) => onChangeReserveName(e.target.value)}
              placeholder="Your full name"
              aria-label="Full name for custom trip lock"
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition"
            />
            <input
              type="tel"
              required
              value={reservePhone}
              onChange={(e) => onChangeReservePhone(e.target.value)}
              placeholder="Phone / WhatsApp (e.g. +91 98765 43210)"
              aria-label="Phone or WhatsApp number for custom trip lock"
              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition"
            />
          </div>

          <button
            type="submit"
            disabled={reserveSubmitting}
            className="w-full min-h-[42px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-blue-600/20 active:scale-[0.99] transition cursor-pointer"
          >
            {reserveSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Locking your slot...</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Confirm Lock @ ₹{pkg.lockPrice}</span>
              </>
            )}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>100% refundable ₹999 lock • Zero Hidden Charges</span>
          </p>
        </form>
      )}
    </div>
  )
}

export default function AiPlannerDrawer() {
  const pathname = usePathname()
  const { data: session } = useSession()

  const [isRendered, setIsRendered] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const [dragOffset, setDragOffset] = useState(0)

  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const openRafRef = useRef<number | null>(null)
  const touchStartYRef = useRef<number | null>(null)

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const clearOpenRaf = useCallback(() => {
    if (openRafRef.current !== null) {
      cancelAnimationFrame(openRafRef.current)
      openRafRef.current = null
    }
  }, [])

  const openDrawer = useCallback(() => {
    clearCloseTimer()
    clearOpenRaf()
    setDragOffset(0)
    setIsRendered(true)
    openRafRef.current = requestAnimationFrame(() => {
      openRafRef.current = null
      setIsVisible(true)
    })
  }, [clearCloseTimer, clearOpenRaf])

  const closeDrawer = useCallback(() => {
    clearOpenRaf()
    setIsVisible(false)
    setDragOffset(0)
    clearCloseTimer()
    closeTimerRef.current = setTimeout(() => {
      setIsRendered(false)
    }, DRAWER_CLOSE_MS)
  }, [clearCloseTimer, clearOpenRaf])

  const concierge = useTravelyConcierge({
    isOpen: isVisible,
    userDefaultName: session?.user?.name,
    userDefaultEmail: session?.user?.email,
    onClose: closeDrawer,
  })

  const {
    messages,
    input,
    setInput,
    loading,
    typingLabel,
    activePlan,
    activeChips,
    customReservePkg,
    reserveName,
    setReserveName,
    reservePhone,
    setReservePhone,
    reserveSubmitting,
    reserveError,
    reserveRef,
    messagesEndRef,
    reservePanelRef,
    inputRef,
    runConciergeTurn,
    resetReservationState,
    handleReset,
    handleSubmit,
    handlePromptSelect,
    handleModifierChipClick,
    handleBookPackage,
    handleReserveSubmit,
  } = concierge

  // Listen to global AI drawer events
  useEffect(() => {
    const handleDrawerTrigger = (event: Event) => {
      const customEvent = event as CustomEvent<AiPlannerDrawerEventDetail>
      if (
        event.type === "open-travely-ai" &&
        typeof window !== "undefined" &&
        window.innerWidth >= 768
      ) {
        return
      }

      openDrawer()

      const detail = customEvent.detail
      const promptText = buildConciergePromptFromDetail(detail)
      if (!promptText) return

      if (detail?.autoSubmit === false) {
        setInput(promptText)
        requestAnimationFrame(() => {
          inputRef.current?.focus()
        })
      } else {
        runConciergeTurn(promptText, "query", { force: true })
      }
    }

    window.addEventListener("open-ai-planner-drawer", handleDrawerTrigger)
    window.addEventListener("open-travely-ai", handleDrawerTrigger)

    return () => {
      window.removeEventListener("open-ai-planner-drawer", handleDrawerTrigger)
      window.removeEventListener("open-travely-ai", handleDrawerTrigger)
    }
  }, [inputRef, openDrawer, runConciergeTurn, setInput])

  // Close drawer on browser history navigation (back/forward)
  useEffect(() => {
    window.addEventListener("popstate", closeDrawer)
    return () => {
      window.removeEventListener("popstate", closeDrawer)
    }
  }, [closeDrawer])

  // Body scroll lock & Escape handler while drawer is visible
  useEffect(() => {
    if (!isVisible) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer()
    }
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [isVisible, closeDrawer])

  // Clean up animation timers on unmount
  useEffect(() => {
    return () => {
      clearCloseTimer()
      clearOpenRaf()
    }
  }, [clearCloseTimer, clearOpenRaf])

  const isExcludedPage = EXCLUDED_ROUTES.some((route) =>
    pathname?.startsWith(route)
  )
  if (isExcludedPage || !isRendered) return null

  const firstName = session?.user?.name?.split(" ")[0] || "Explorer"

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0].clientY
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return
    const delta = e.touches[0].clientY - touchStartYRef.current
    if (delta > 0) {
      setDragOffset(Math.min(delta, 220))
    }
  }

  const handleTouchEnd = () => {
    if (dragOffset > 80) {
      closeDrawer()
    } else {
      setDragOffset(0)
    }
    touchStartYRef.current = null
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-planner-drawer-title"
    >
      {/* Backdrop */}
      <div
        onClick={closeDrawer}
        aria-hidden="true"
        className={`fixed inset-0 bg-slate-950/55 backdrop-blur-xs transition-opacity duration-200 ${
          isVisible ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Mobile Bottom Sheet (max-w-[430px]) */}
      <div
        style={
          dragOffset > 0
            ? { transform: `translateY(${dragOffset}px)`, transition: "none" }
            : undefined
        }
        className={`relative z-10 w-full max-w-[430px] mx-auto rounded-t-3xl bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-[0_-16px_48px_rgba(15,23,42,0.22)] max-h-[88vh] flex flex-col overflow-hidden transition-transform duration-200 ease-out ${
          isVisible ? "translate-y-0" : "translate-y-full"
        }`}
      >
        {/* Drag Handle + Drawer Header */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="shrink-0 bg-white dark:bg-slate-900 rounded-t-3xl select-none"
        >
          <div className="pt-2 flex justify-center">
            <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>

          <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-white dark:bg-slate-900 rounded-t-3xl gap-2">
            <div className="min-w-0">
              <h2
                id="ai-planner-drawer-title"
                className="text-sm font-bold text-slate-900 dark:text-white tracking-tight truncate"
              >
                ✨ Travelytrip AI Trip Assistant
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                Tell me your vibe, dates &amp; budget
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset AI conversation"
                title="Start fresh"
                className={`min-w-[44px] min-h-[44px] w-10 h-10 rounded-full flex items-center justify-center active:scale-95 transition cursor-pointer ${
                  messages.length > 0 || customReservePkg
                    ? "text-slate-600 hover:text-blue-600 hover:bg-blue-50 dark:text-slate-300 dark:hover:text-blue-400 dark:hover:bg-slate-800"
                    : "text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close AI Trip Assistant"
                className="min-w-[44px] min-h-[44px] w-10 h-10 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 active:scale-95 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-4 bg-white dark:bg-slate-950/40">
          {messages.length === 0 ? (
            <AiConciergeWelcome
              firstName={firstName}
              onSelectPrompt={handlePromptSelect}
              disabled={loading}
            />
          ) : (
            <AiConciergeMessageList
              messages={messages}
              loading={loading}
              typingLabel={typingLabel}
              onBookPackage={handleBookPackage}
              onCloseDrawer={closeDrawer}
              messagesEndRef={messagesEndRef}
            />
          )}

          {customReservePkg && (
            <ConciergeCustomReservePanel
              pkg={customReservePkg}
              selectedDateWindow={activePlan?.selectedDateWindow}
              reservePanelRef={reservePanelRef}
              reserveName={reserveName}
              onChangeReserveName={setReserveName}
              reservePhone={reservePhone}
              onChangeReservePhone={setReservePhone}
              reserveSubmitting={reserveSubmitting}
              reserveError={reserveError}
              reserveRef={reserveRef}
              onSubmit={handleReserveSubmit}
              onDismiss={resetReservationState}
              onDone={closeDrawer}
            />
          )}
        </div>

        {/* Single-Row Context-Aware Modifier Chips Strip */}
        <ConciergeModifierChipsStrip
          chips={activeChips}
          onSelectChip={handleModifierChipClick}
        />

        {/* Elevated Bottom Input Dock */}
        <form
          onSubmit={handleSubmit}
          className="px-3 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 z-50 pb-safe shrink-0"
        >
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask anything (e.g. 5D Kashmir with family)..."
            aria-label="Ask Travelytrip AI Trip Assistant"
            className="flex-1 min-w-0 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-800/90 focus:bg-white dark:focus:bg-slate-900 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 border border-transparent rounded-full pl-4 pr-3 py-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none transition"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message to Travelytrip AI"
            className="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 text-white flex items-center justify-center shadow-md shadow-blue-600/25 shrink-0 active:scale-95 transition cursor-pointer disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
