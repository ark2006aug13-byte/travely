"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useSession } from "next-auth/react"
import { usePathname } from "next/navigation"
import { MessageCircle, X, Send, Loader2, Bot, RotateCcw } from "lucide-react"
import {
  type AiPlannerDrawerEventDetail,
  buildConciergePromptFromDetail,
  ConciergeCustomReservePanel,
  ConciergeModifierChipsStrip,
  useTravelyConcierge,
} from "@/components/layout/AiPlannerDrawer"
import { AiConciergeWelcome } from "@/components/layout/ai-drawer/AiConciergeWelcome"
import { AiConciergeMessageList } from "@/components/layout/ai-drawer/AiConciergeMessageList"

const HIDE_ON_AUTH_OR_ADMIN_ROUTES = [
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/phone-login",
  "/admin",
  "/provider",
]

export default function ChatWidget() {
  const { data: session } = useSession()
  const pathname = usePathname()

  const [isOpen, setIsOpen] = useState(false)

  const closeWidget = useCallback(() => {
    setIsOpen(false)
  }, [])

  const concierge = useTravelyConcierge({
    isOpen,
    userDefaultName: session?.user?.name,
    userDefaultEmail: session?.user?.email,
    onClose: closeWidget,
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

  // Focus input cleanly when opened on desktop
  useEffect(() => {
    if (!isOpen) return
    const timer = setTimeout(() => inputRef.current?.focus(), 80)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeWidget()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [closeWidget, inputRef, isOpen])

  // Listen for global "open-travely-ai" event on desktop (>= 768px)
  useEffect(() => {
    const handleOpenEvent = (e: Event) => {
      // Mobile (< 768px) uses AiPlannerDrawer instead of desktop ChatWidget
      if (typeof window !== "undefined" && window.innerWidth < 768) {
        return
      }
      const customEvent = e as CustomEvent<AiPlannerDrawerEventDetail>
      setIsOpen(true)

      const detail = customEvent.detail
      const incomingMessage = buildConciergePromptFromDetail(detail)
      if (!incomingMessage) return

      if (detail?.autoSubmit === false) {
        setInput(incomingMessage)
        requestAnimationFrame(() => {
          inputRef.current?.focus()
        })
      } else {
        runConciergeTurn(incomingMessage, "query", { force: true })
      }
    }

    window.addEventListener("open-travely-ai", handleOpenEvent)
    return () => window.removeEventListener("open-travely-ai", handleOpenEvent)
  }, [inputRef, runConciergeTurn, setInput])

  const isCheckoutRoute = /^\/packages\/[^/]+\/book(\/|$)/.test(pathname ?? "")

  // Preserve auth/admin/checkout route exclusions
  if (isCheckoutRoute || HIDE_ON_AUTH_OR_ADMIN_ROUTES.some((p) => pathname?.startsWith(p))) {
    return null
  }

  const firstName = session?.user?.name?.split(" ")[0] || "Explorer"

  return (
    <>
      {/* Desktop Floating Launcher Button (>= 768px only) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close travel assistant" : "Open travel assistant"}
        className="max-md:hidden hidden md:flex fixed md:bottom-6 md:right-6 z-50 w-14 h-14 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-2xl shadow-blue-600/30 items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 group focus:outline-none focus:ring-4 focus:ring-blue-500/20 cursor-pointer pointer-events-auto select-none"
      >
        <span className="absolute top-0 right-0 flex h-3.5 w-3.5 pointer-events-none">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
        </span>

        {isOpen ? (
          <X className="w-6 h-6 transition-transform duration-150" />
        ) : (
          <MessageCircle className="w-6 h-6 transition-transform duration-150 group-hover:scale-110" />
        )}
      </button>

      {/* Desktop Floating AI Concierge Window (>= 768px only) */}
      {isOpen && (
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="desktop-ai-concierge-title"
          className="fixed bottom-20 right-3 left-3 sm:left-auto sm:right-6 md:bottom-24 md:right-6 w-auto sm:w-[380px] lg:w-[420px] h-[580px] max-h-[82vh] bg-white dark:bg-slate-900 rounded-3xl shadow-[0_20px_50px_rgba(15,23,42,0.22)] border border-slate-200/80 dark:border-slate-800 hidden md:flex flex-col z-[1000] overflow-hidden transition-all duration-200 ease-out origin-bottom-right pointer-events-auto animate-in fade-in zoom-in-95"
        >
          {/* Deep Slate Header Bar */}
          <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shrink-0">
                <Bot className="w-5 h-5" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-slate-900" />
              </div>
              <div className="min-w-0">
                <h2
                  id="desktop-ai-concierge-title"
                  className="text-sm font-bold text-white leading-tight truncate"
                >
                  ✨ Travelytrip AI Trip Assistant
                </h2>
                <p className="text-[11px] text-slate-300 flex items-center gap-1.5 mt-0.5 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span>Online • Tell me your vibe, dates &amp; budget</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset AI conversation"
                title="Start fresh"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={closeWidget}
                aria-label="Close travel assistant"
                title="Close travel assistant"
                className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-white/10 text-slate-300 hover:text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Scrollable Concierge Welcome / Structured Message Stream */}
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
                onCloseDrawer={closeWidget}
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
                onDone={closeWidget}
              />
            )}
          </div>

          {/* Single-Row Context-Aware Modifier Chips */}
          <ConciergeModifierChipsStrip
            chips={activeChips}
            onSelectChip={handleModifierChipClick}
          />

          {/* High-Contrast Input Dock */}
          <form
            onSubmit={handleSubmit}
            className="px-3 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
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
      )}
    </>
  )
}
