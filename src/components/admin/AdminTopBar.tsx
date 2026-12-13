"use client"

import React, { Suspense, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  Search,
  X,
  Bell,
  Clock,
  ShieldAlert,
  Wallet,
  Check,
  type LucideIcon,
} from "lucide-react"
import AccountWorkspaceDropdown, {
  AccountWorkspaceUser,
} from "@/components/layout/AccountWorkspaceDropdown"

interface Props {
  user?: AccountWorkspaceUser
}

const SEARCHABLE_ADMIN_ROUTES = new Set([
  "/admin/overview",
  "/admin/users",
  "/admin/packages",
  "/admin/providers",
  "/admin/coupons",
  "/admin/payouts",
  "/admin/quality",
])

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return "Just now"
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

interface NotificationItem {
  id: string
  title: string
  description: string
  badgeText: string
  badgeType: "warning" | "danger" | "emerald"
  href: string
  icon: LucideIcon
  timeAgo: string
  read: boolean
}

function AdminSearchBar() {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const inputRef = useRef<HTMLInputElement>(null)

  const urlQuery = searchParams.get("q") ?? ""
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery)
  const [query, setQuery] = useState(urlQuery)

  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery)
    setQuery(urlQuery)
  }

  // Global ⌘K / Ctrl+K keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  const applySearch = (nextValue: string) => {
    const targetPath = SEARCHABLE_ADMIN_ROUTES.has(pathname)
      ? pathname
      : "/admin/overview"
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
    <form
      onSubmit={handleSubmit}
      className="relative flex items-center w-full max-w-[200px] sm:max-w-[280px] md:max-w-[340px] lg:max-w-[420px]"
    >
      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
      <input
        ref={inputRef}
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search packages, bookings, providers, or ₹ payouts..."
        aria-label="Search packages, bookings, providers, or ₹ payouts"
        className="w-full pl-8 pr-12 py-1.5 rounded-xl text-xs bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-900 dark:text-white placeholder-slate-400 transition-all font-medium"
      />

      {query ? (
        <button
          type="button"
          onClick={() => {
            setQuery("")
            applySearch("")
            inputRef.current?.focus()
          }}
          aria-label="Clear admin search"
          className="absolute right-2.5 p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      ) : (
        <div className="absolute right-2.5 pointer-events-none hidden sm:flex items-center">
          <kbd className="px-1.5 py-0.5 text-[10px] font-sans tabular-nums font-bold bg-slate-200/70 dark:bg-slate-700/70 text-slate-500 dark:text-slate-300 rounded border border-slate-300/60 dark:border-slate-600 shadow-2xs">
            ⌘K
          </kbd>
        </div>
      )}
    </form>
  )
}

function AdminBreadcrumb() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const tab = searchParams.get("tab")

  const getSection = () => {
    if (pathname.includes("/packages")) return "Packages"
    if (pathname.includes("/providers")) return "Providers"
    if (pathname.includes("/users")) return "Users"
    if (pathname.includes("/coupons")) return "Coupons & Promo"
    if (pathname.includes("/payouts")) return "Payouts & Ledger"
    if (pathname.includes("/quality")) return "Quality & Disputes"

    if (pathname.includes("/overview")) {
      if (tab === "bookings") return "Bookings & Trips"
      if (tab === "analytics") return "Live Analytics"
      if (tab === "stories") return "Community Stories"
      if (tab === "campaigns") return "Campaigns"
      if (tab === "seo") return "SEO Collections"
      return "Overview"
    }

    return "Overview"
  }

  return (
    <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 text-xs">
      <span className="text-slate-400 dark:text-slate-500 font-medium">Travelytrip Admin</span>
      <span className="text-slate-300 dark:text-slate-600 font-bold">/</span>
      <span className="text-slate-800 dark:text-slate-200 font-bold tracking-tight">
        {getSection()}
      </span>
    </div>
  )
}

function AdminDateFilter() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const currentRange = searchParams.get("range") || "30D"
  const [selectedRange, setSelectedRange] = useState(currentRange)

  const handleSelect = (range: "Today" | "7D" | "30D" | "90D") => {
    setSelectedRange(range)
    const params = new URLSearchParams(searchParams.toString())
    params.set("range", range)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <div className="hidden xl:inline-flex items-center p-0.5 rounded-lg bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80 text-xs font-semibold tabular-nums">
      {(["Today", "7D", "30D", "90D"] as const).map((range) => {
        const isActive = selectedRange === range
        return (
          <button
            key={range}
            type="button"
            onClick={() => handleSelect(range)}
            className={`px-2.5 py-1 rounded-md text-xs font-bold transition-all tabular-nums cursor-pointer ${
              isActive
                ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs"
                : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            }`}
          >
            {range}
          </button>
        )
      })}
    </div>
  )
}

function AdminNotifications() {
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const containerRef = useRef<HTMLDivElement>(null)

  const unreadCount = notifications.filter((n) => !n.read).length

  useEffect(() => {
    let isMounted = true
    const fetchNotifications = async () => {
      try {
        const res = await fetch("/api/notifications")
        if (!res.ok) return
        const data = await res.json()
        if (data.notifications && Array.isArray(data.notifications) && isMounted) {
          const mapped: NotificationItem[] = data.notifications.map(
            (n: {
              id: string
              title: string
              body: string
              createdAt: string
              href?: string | null
              category?: string
              isRead: boolean
            }) => {
              const cat = (n.category || "").toUpperCase()
              const badgeType: NotificationItem["badgeType"] =
                cat === "DISPUTE"
                  ? "danger"
                  : cat === "PAYOUT"
                  ? "emerald"
                  : "warning"
              const icon: LucideIcon =
                cat === "DISPUTE"
                  ? ShieldAlert
                  : cat === "PAYOUT"
                  ? Wallet
                  : Clock

              return {
                id: n.id,
                title: n.title,
                description: n.body,
                badgeText: n.category || "Alert",
                badgeType,
                href: n.href || "/admin/overview",
                icon,
                timeAgo: formatTimeAgo(n.createdAt),
                read: n.isRead,
              }
            }
          )
          setNotifications(mapped)
        }
      } catch (err) {
        console.error("Failed to load admin notifications:", err)
      }
    }
    fetchNotifications()
    return () => {
      isMounted = false
    }
  }, [])

  // Outside click and Escape key listeners
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false)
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
  }, [isOpen])

  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })))
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      })
    } catch {}
  }

  const markSingleAsRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    )
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: id }),
      })
    } catch {}
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="View urgent approvals and operational notifications"
        className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer border border-slate-200/60 dark:border-slate-700/60"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-rose-500 text-white text-[10px] font-bold tabular-nums ring-2 ring-white dark:ring-slate-900 animate-in zoom-in-75">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          role="region"
          aria-label="Operational Notifications"
          className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-800 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          {/* Header */}
          <div className="p-3.5 bg-slate-50/80 dark:bg-slate-850/80 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                Operational Alerts
              </span>
              <span className="tabular-nums text-[10px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 px-2 py-0.5 rounded-full border border-rose-200/80 dark:border-rose-900/60">
                {unreadCount} Pending
              </span>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 cursor-pointer transition"
              >
                <Check className="w-3 h-3" />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          {/* Notifications List */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-10 px-4 text-center text-xs text-slate-400 space-y-2">
                <Bell className="w-6 h-6 mx-auto text-slate-300 dark:text-slate-600 opacity-60" />
                <p className="font-semibold text-slate-700 dark:text-slate-300">
                  All caught up
                </p>
                <p className="text-[11px] text-slate-400">
                  No urgent approvals or operational alerts right now.
                </p>
              </div>
            ) : (
              notifications.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => {
                    markSingleAsRead(item.id)
                    setIsOpen(false)
                  }}
                  className={`flex items-start gap-3 p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition group ${
                    !item.read ? "bg-blue-50/20 dark:bg-blue-950/20" : ""
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      item.badgeType === "warning"
                        ? "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200/80 dark:border-amber-800/80"
                        : item.badgeType === "danger"
                        ? "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/80"
                        : "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/80"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {item.title}
                      </p>
                      <span
                        className={`tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 border ${
                          item.badgeType === "warning"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border-amber-200 dark:border-amber-800"
                            : item.badgeType === "danger"
                            ? "bg-rose-50 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border-rose-200 dark:border-rose-800"
                            : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                        }`}
                      >
                        {item.badgeText}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-0.5 leading-snug">
                      {item.description}
                    </p>

                    <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400 dark:text-slate-500 font-medium tabular-nums">
                      <span>{item.timeAgo}</span>
                      <span>•</span>
                      <span className="text-blue-600 dark:text-blue-400 font-semibold group-hover:underline">
                        Take action →
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })
            )}
          </div>

          {/* Footer */}
          <div className="p-2.5 bg-slate-50/60 dark:bg-slate-800/30 border-t border-slate-100 dark:border-slate-800 text-center">
            <Link
              href="/admin/quality"
              onClick={() => setIsOpen(false)}
              className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition"
            >
              View all in Quality & Disputes →
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

export default function AdminTopBar({ user }: Props) {
  return (
    <header className="sticky top-0 z-40 h-[60px] w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-3 sm:px-6 flex items-center justify-between gap-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      {/* ── Left: Brand Logo, Breadcrumb & Live Environment Pill ── */}
      <div className="flex items-center gap-3 lg:gap-4 shrink-0">
        <Link
          href="/admin/overview"
          className="flex items-center gap-2 group shrink-0"
          aria-label="Travelytrip Admin Dashboard"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-icon.png"
            alt="Travelytrip Logo"
            className="h-6 w-auto object-contain group-hover:scale-105 transition-transform"
          />
          <span className="font-black text-base tracking-tight text-slate-900 dark:text-white font-heading">
            travelytrip<span className="text-blue-600">.</span>
          </span>
        </Link>

        {/* Clean Breadcrumb Pill */}
        <Suspense
          fallback={
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-slate-700/60 text-xs">
              <span className="text-slate-400 font-medium">Travelytrip Admin</span>
              <span className="text-slate-300 font-bold">/</span>
              <span className="text-slate-800 font-bold">Overview</span>
            </div>
          }
        >
          <AdminBreadcrumb />
        </Suspense>

        {/* Live Environment Pill */}
        <div className="hidden xl:flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-400 text-xs font-semibold select-none tabular-nums">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span>Production • All Systems Operational</span>
        </div>
      </div>

      {/* ── Center: Interactive ⌘K Command Search ── */}
      <div className="flex-1 flex justify-center max-w-xl mx-auto px-2">
        <Suspense
          fallback={
            <div className="relative flex items-center w-full max-w-[200px] sm:max-w-[280px] md:max-w-[340px] lg:max-w-[420px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                type="search"
                disabled
                placeholder="Search packages, bookings, providers, or ₹ payouts..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl text-xs bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-white placeholder-slate-400 font-medium"
              />
            </div>
          }
        >
          <AdminSearchBar />
        </Suspense>
      </div>

      {/* ── Right: Date Filter, Notification Bell & Super Admin Avatar Dropdown ── */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global Date Filter Pill */}
        <Suspense fallback={null}>
          <AdminDateFilter />
        </Suspense>

        {/* Notification Bell with Unread Badge & Interactive Popover */}
        <AdminNotifications />

        {/* Compact Super Admin Avatar Dropdown (Aryan Raj) */}
        <div className="pl-1 sm:pl-2 border-l border-slate-200 dark:border-slate-800">
          <AccountWorkspaceDropdown
            user={{
              ...user,
              name: user?.name || "Admin",
              role: user?.role || "ADMIN",
            }}
          />
        </div>
      </div>
    </header>
  )
}
