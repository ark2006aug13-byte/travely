"use client"

import React, { Suspense, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  Search,
  X,
  Bell,
  Zap,
  MessageSquare,
  CheckCheck,
  ChevronRight,
  Clock,
  Sparkles,
} from "lucide-react"
import AccountWorkspaceDropdown, {
  type AccountWorkspaceUser,
} from "@/components/layout/AccountWorkspaceDropdown"

export interface PartnerTopBarProps {
  user?: AccountWorkspaceUser
}

interface PartnerAlert {
  id: string
  title: string
  message: string
  meta?: string
  timeAgo: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  iconColor: string
  iconBg: string
  badgeLabel: string
  badgeClass: string
  isRead: boolean
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

const SEARCHABLE_PROVIDER_ROUTES = new Set([
  "/provider/dashboard",
  "/provider/packages",
  "/provider/bookings",
  "/provider/inquiries",
])

function PartnerSearchBar() {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const urlQuery = searchParams.get("q") ?? ""
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery)
  const [query, setQuery] = useState(urlQuery)

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery)
    setQuery(urlQuery)
  }

  const applySearch = (nextValue: string) => {
    const isSearchable = SEARCHABLE_PROVIDER_ROUTES.has(pathname)
    const targetPath = isSearchable ? pathname : "/provider/bookings"
    const params = new URLSearchParams(
      targetPath === pathname ? searchParams.toString() : ""
    )
    const trimmed = nextValue.trim()
    if (trimmed) {
      params.set("q", trimmed)
    } else {
      params.delete("q")
    }
    const qs = params.toString()
    router.replace(qs ? `${targetPath}?${qs}` : targetPath, { scroll: false })
  }

  useEffect(() => {
    if (query === urlQuery) return
    const timer = window.setTimeout(() => {
      applySearch(query)
    }, 250)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    applySearch(query)
  }

  return (
    <form onSubmit={handleSubmit} className="relative hidden md:flex items-center">
      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search booking ID, traveler name, or package..."
        aria-label="Search booking ID, traveler name, or package"
        className="w-60 lg:w-80 pl-8 pr-7 py-1.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white placeholder-slate-400 transition-colors"
      />
      {query && (
        <button
          type="button"
          onClick={() => {
            setQuery("")
            applySearch("")
          }}
          aria-label="Clear search"
          className="absolute right-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </form>
  )
}

export default function PartnerTopBar({ user }: PartnerTopBarProps) {
  const [alerts, setAlerts] = useState<PartnerAlert[]>([])
  const [isNotifOpen, setIsNotifOpen] = useState(false)
  const notifRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let isMounted = true
    const fetchNotifications = async () => {
      try {
        const res = await fetch("/api/notifications")
        if (!res.ok) return
        const data = await res.json()
        if (data.notifications && Array.isArray(data.notifications) && isMounted) {
          const mapped: PartnerAlert[] = data.notifications.map((n: {
            id: string
            title: string
            body: string
            createdAt: string
            href?: string | null
            category?: string
            isRead: boolean
          }) => ({
            id: n.id,
            title: n.title,
            message: n.body,
            timeAgo: timeAgo(n.createdAt),
            href: n.href || "/provider/dashboard",
            icon: n.category === "PROVIDER" ? Zap : MessageSquare,
            iconColor: n.category === "PROVIDER" ? "text-amber-500" : "text-blue-500",
            iconBg:
              n.category === "PROVIDER"
                ? "bg-amber-500/10 dark:bg-amber-500/20 border-amber-500/20"
                : "bg-blue-500/10 dark:bg-blue-500/20 border-blue-500/20",
            badgeLabel: n.category || "Alert",
            badgeClass:
              n.category === "PROVIDER"
                ? "bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-900/60"
                : "bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-900/60",
            isRead: n.isRead,
          }))
          setAlerts(mapped)
        }
      } catch (e) {
        console.error("Failed to load notifications:", e)
      }
    }
    fetchNotifications()
    return () => {
      isMounted = false
    }
  }, [])

  const unreadCount = alerts.filter((a) => !a.isRead).length

  // Close notifications on outside click
  useEffect(() => {
    if (!isNotifOpen) return

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsNotifOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("touchstart", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("touchstart", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isNotifOpen])

  const handleMarkAllRead = async () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, isRead: true })))
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      })
    } catch {}
  }

  const handleAlertClick = async (alertId: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === alertId ? { ...a, isRead: true } : a))
    )
    setIsNotifOpen(false)
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: alertId }),
      })
    } catch {}
  }

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 h-16 px-4 sm:px-6 flex items-center justify-between gap-3 sm:gap-4 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
      {/* ── Left: Brand Logo & Partner Search Bar ── */}
      <div className="flex items-center gap-3 sm:gap-4 lg:gap-6 shrink-0">
        <Link
          href="/provider/dashboard"
          className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white font-heading group"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-icon.png"
            alt="Travelytrip"
            className="h-7 w-auto object-contain group-hover:scale-105 transition-transform"
          />
          <span>
            travelytrip<span className="text-blue-600">.</span>
          </span>
          <span className="ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wider uppercase bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-900/60">
            Partner
          </span>
        </Link>

        {/* Global Partner Search Bar */}
        <Suspense
          fallback={
            <div className="relative hidden md:flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="search"
                disabled
                placeholder="Search booking ID, traveler name, or package..."
                className="w-60 lg:w-80 pl-8 pr-3 py-1.5 rounded-full text-xs bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400"
              />
            </div>
          }
        >
          <PartnerSearchBar />
        </Suspense>
      </div>

      {/* ── Right: Notification Bell & Account Profile ── */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Partner Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setIsNotifOpen((prev) => !prev)}
            aria-label="Partner Notifications"
            aria-expanded={isNotifOpen}
            className="relative p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white shadow-xs">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notifications Dropdown Panel */}
          {isNotifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
              {/* Dropdown Header */}
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-800/40">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                    Partner Alerts
                  </span>
                  {unreadCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-900/60">
                      {unreadCount} new alerts
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    <CheckCheck className="w-3 h-3" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              {/* Alerts List */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-96 overflow-y-auto">
                {alerts.length === 0 ? (
                  <div className="py-10 px-4 text-center text-xs text-slate-400 space-y-2">
                    <Bell className="w-6 h-6 mx-auto text-slate-300 dark:text-slate-600 opacity-60" />
                    <p className="font-semibold text-slate-700 dark:text-slate-300">
                      All caught up!
                    </p>
                    <p className="text-[11px] text-slate-400">
                      No new booking or customer inquiries right now.
                    </p>
                  </div>
                ) : (
                  alerts.map((alert) => {
                    const Icon = alert.icon
                    return (
                      <Link
                        key={alert.id}
                        href={alert.href}
                        onClick={() => handleAlertClick(alert.id)}
                        className={`block px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors ${
                          !alert.isRead ? "bg-blue-50/30 dark:bg-blue-950/20" : ""
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border mt-0.5 ${alert.iconBg}`}
                          >
                            <Icon className={`w-4 h-4 ${alert.iconColor}`} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1 mb-1">
                              <span
                                className={`px-1.5 py-0.2 rounded-full text-[9px] font-bold border ${alert.badgeClass}`}
                              >
                                {alert.badgeLabel}
                              </span>
                              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                                <Clock className="w-2.5 h-2.5" />
                                {alert.timeAgo}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                              {alert.message}
                            </p>
                            {alert.meta && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-1">
                                {alert.meta}
                              </p>
                            )}
                          </div>
                        </div>
                      </Link>
                    )
                  })
                )}
              </div>

              {/* Dropdown Footer */}
              <div className="px-4 py-2.5 bg-slate-50/80 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                <Link
                  href="/provider/dashboard"
                  onClick={() => setIsNotifOpen(false)}
                  className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 flex items-center gap-1"
                >
                  <span>View Partner Dashboard</span>
                  <ChevronRight className="w-3 h-3" />
                </Link>
                <span className="text-[10px] text-slate-400 flex items-center gap-1">
                  <Sparkles className="w-2.5 h-2.5 text-amber-500" />
                  Live Sync
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Account Profile Dropdown (Ensures seamless switching between Traveler, Provider Hub, and Admin) */}
        <div className="pl-1 sm:pl-2 border-l border-slate-200/80 dark:border-slate-800">
          <AccountWorkspaceDropdown user={user} />
        </div>
      </div>
    </header>
  )
}
