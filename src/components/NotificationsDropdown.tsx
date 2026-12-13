"use client"

import React, { useState, useEffect, useRef, useSyncExternalStore, useCallback } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { useSession } from "next-auth/react"
import { Bell, CheckCheck, Tag, TrendingDown, CalendarCheck, X, Sparkles, ChevronRight, Star, MessageSquare, ShieldAlert } from "lucide-react"
import { sanitizeCallbackUrl } from "@/lib/urlSecurity"
import {
  NotificationItem,
  NotificationCategory,
  getStoredNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "@/lib/notifications"

type DbNotificationRow = {
  id: string
  category: string
  title: string
  body: string
  href: string | null
  isRead: boolean
  createdAt: string
}

function mapDbCategory(raw: string): NotificationCategory {
  const upper = raw.toUpperCase()
  if (upper.includes("OFFER") || upper.includes("COUPON") || upper.includes("PROMO")) {
    return "Offers"
  }
  if (upper.includes("PRICE") || upper.includes("DROP") || upper.includes("DEAL")) {
    return "Price drops"
  }
  if (upper.includes("REVIEW")) {
    return "Reviews"
  }
  if (upper.includes("FAQ") || upper.includes("INQUIRY") || upper.includes("QUESTION")) {
    return "Q&A"
  }
  if (upper.includes("DISPUTE")) {
    return "Disputes"
  }
  return "Booking updates"
}

function formatTimeAgo(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime()
  const mins = Math.max(1, Math.floor(diffMs / 60000))
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  return `${days}d ago`
}

const emptySubscribe = () => () => {}

const subscribeMobileViewport = (callback: () => void) => {
  const mq = window.matchMedia("(max-width: 767px)")
  mq.addEventListener("change", callback)
  return () => mq.removeEventListener("change", callback)
}

const getMobileViewportSnapshot = () => window.matchMedia("(max-width: 767px)").matches
const getMobileViewportServerSnapshot = () => false

export default function NotificationsDropdown() {
  const { status } = useSession()
  const isAuthenticated = status === "authenticated"

  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [activeTab, setActiveTab] = useState<"All" | NotificationCategory>("All")

  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const isMobile = useSyncExternalStore(
    subscribeMobileViewport,
    getMobileViewportSnapshot,
    getMobileViewportServerSnapshot
  )

  const triggerRef = useRef<HTMLButtonElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const fetchDbNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" })
      if (!res.ok) return
      const data = await res.json()
      const rows = (data.notifications || []) as DbNotificationRow[]
      setNotifications(
        rows.map((n) => ({
          id: n.id,
          category: mapDbCategory(n.category),
          title: n.title,
          message: n.body,
          timeAgo: formatTimeAgo(n.createdAt),
          read: n.isRead,
          link: sanitizeCallbackUrl(n.href, "/bookings"),
        }))
      )
    } catch {
      // Keep current notifications on transient failure
    }
  }, [])

  // Sync notifications from DB (when authenticated) or localStorage (guest)
  useEffect(() => {
    if (status === "loading") return

    if (isAuthenticated) {
      let cancelled = false
      fetch("/api/notifications", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (cancelled || !data) return
          const rows = (data.notifications || []) as DbNotificationRow[]
          setNotifications(
            rows.map((n) => ({
              id: n.id,
              category: mapDbCategory(n.category),
              title: n.title,
              message: n.body,
              timeAgo: formatTimeAgo(n.createdAt),
              read: n.isRead,
              link: sanitizeCallbackUrl(n.href, "/bookings"),
            }))
          )
        })
        .catch(() => null)
      return () => {
        cancelled = true
      }
    }

    let active = true
    Promise.resolve().then(() => {
      if (active) {
        setNotifications(getStoredNotifications())
      }
    })

    const handleUpdate = () => setNotifications(getStoredNotifications())
    window.addEventListener("travely-notifications-updated", handleUpdate)
    window.addEventListener("storage", handleUpdate)

    return () => {
      active = false
      window.removeEventListener("travely-notifications-updated", handleUpdate)
      window.removeEventListener("storage", handleUpdate)
    }
  }, [status, isAuthenticated])

  // Close on Outside Click or Esc
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node
      const clickedInsideTrigger = containerRef.current?.contains(target)
      const clickedInsidePanel = panelRef.current?.contains(target)
      if (!clickedInsideTrigger && !clickedInsidePanel) {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  const unreadCount = notifications.filter((n) => !n.read).length

  const filteredNotifications = notifications.filter((n) => {
    if (activeTab === "All") return true
    return n.category === activeTab
  })

  const handleMarkAllRead = async () => {
    if (isAuthenticated) {
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      }).catch(() => null)
      return
    }
    const updated = markAllNotificationsAsRead()
    setNotifications(updated)
  }

  const handleItemClick = (id: string) => {
    if (isAuthenticated) {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      )
      fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: id }),
      }).catch(() => null)
      setIsOpen(false)
      return
    }
    const updated = markNotificationAsRead(id)
    setNotifications(updated)
    setIsOpen(false)
  }

  const getCategoryIcon = (category: NotificationCategory) => {
    switch (category) {
      case "Offers":
        return <Tag className="w-4 h-4 text-orange-600 dark:text-orange-400" />
      case "Price drops":
        return <TrendingDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
      case "Booking updates":
        return <CalendarCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
      case "Reviews":
        return <Star className="w-4 h-4 text-amber-600 dark:text-amber-400" />
      case "Q&A":
        return <MessageSquare className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
      case "Disputes":
        return <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
      default:
        return <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
    }
  }

  const getCategoryBg = (category: NotificationCategory) => {
    switch (category) {
      case "Offers":
        return "bg-orange-50 dark:bg-orange-950/60 border-orange-200 dark:border-orange-900/50"
      case "Price drops":
        return "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-900/50"
      case "Booking updates":
        return "bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-900/50"
      case "Reviews":
        return "bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-900/50"
      case "Q&A":
        return "bg-cyan-50 dark:bg-cyan-950/60 border-cyan-200 dark:border-cyan-900/50"
      case "Disputes":
        return "bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-900/50"
      default:
        return "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700"
    }
  }

  const dropdownLayer = isOpen ? (
    <>
      {/* Backdrop for Mobile Bottom Sheet */}
      {isMobile && (
        <div
          className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs z-[65] md:hidden animate-backdrop-fade"
          onClick={() => {
            setIsOpen(false)
            triggerRef.current?.focus()
          }}
          aria-hidden="true"
        />
      )}

      {/* Container: Portaled Bottom Sheet on Mobile, Floating Dropdown on Desktop */}
      <div
        ref={panelRef}
        role="dialog"
        aria-label="Notifications panel"
        className={
          isMobile
            ? "fixed inset-x-0 bottom-0 z-[66] w-full max-h-[85vh] bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 rounded-t-3xl shadow-2xl overflow-hidden flex flex-col animate-sheet-up"
            : "absolute top-full right-0 z-50 mt-2.5 w-[420px] max-h-[540px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col animate-pill-down"
        }
      >
        {/* Mobile Sheet Handle */}
        <div className="w-12 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-3 mb-1 md:hidden" />

        {/* Header */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white leading-none">Notifications</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                {unreadCount} unread update{unreadCount === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="min-h-[44px] px-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsOpen(false)
                triggerRef.current?.focus()
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer -mr-1.5"
              aria-label="Close notifications"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar scrollbar-hide text-xs">
          {(
            (isAuthenticated
              ? ["All", "Booking updates", "Reviews", "Q&A", "Disputes", "Offers", "Price drops"]
              : ["All", "Offers", "Price drops"]) as Array<"All" | NotificationCategory>
          ).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-full font-medium whitespace-nowrap transition-all cursor-pointer ${
                activeTab === tab
                  ? "bg-blue-600 text-white font-bold shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Notification Items List */}
        <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 flex-1 md:max-h-[400px]">
          {filteredNotifications.length === 0 ? (
            <div className="py-12 px-6 text-center text-slate-500 dark:text-slate-400 space-y-2">
              <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 mx-auto flex items-center justify-center text-slate-400">
                <Bell className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">No notifications here</p>
              <p className="text-[11px] text-slate-400">You&apos;re all caught up with travel deals &amp; updates!</p>
            </div>
          ) : (
            filteredNotifications.map((item) => (
              <Link
                key={item.id}
                href={sanitizeCallbackUrl(item.link, "/packages")}
                onClick={() => handleItemClick(item.id)}
                className={`block p-4 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50 group ${
                  !item.read ? "bg-blue-50/40 dark:bg-blue-950/20" : ""
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Category Icon Badge */}
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${getCategoryBg(
                      item.category
                    )}`}
                  >
                    {getCategoryIcon(item.category)}
                  </div>

                  {/* Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-600 transition-colors">
                        {item.title}
                      </p>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap">
                        {item.timeAgo}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2 leading-relaxed">
                      {item.message}
                    </p>
                  </div>

                  {/* Unread Blue Dot Indicator */}
                  {!item.read && (
                    <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0 mt-1.5 ring-2 ring-blue-100 dark:ring-blue-950" />
                  )}
                </div>
              </Link>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="p-3 pb-safe md:pb-3 bg-slate-50/80 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Exclusive alerts for flights, stays &amp; packages
          </span>
          <Link
            href="/packages"
            onClick={() => setIsOpen(false)}
            className="font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5 shrink-0"
          >
            <span>Browse Deals</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </>
  ) : null

  return (
    <div className="relative" ref={containerRef}>
      {/* Bell Trigger Button (min 44x44px touch target) */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          const nextOpen = !isOpen
          setIsOpen(nextOpen)
          if (nextOpen && isAuthenticated) {
            void fetchDbNotifications()
          }
        }}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
        className="relative min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
      >
        <span className="relative inline-flex items-center justify-center">
          <Bell className="w-[18px] h-[18px]" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 flex items-center justify-center rounded-full bg-blue-600 text-white text-[10px] font-bold leading-none shadow-xs ring-2 ring-white dark:ring-slate-900">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </span>
      </button>

      {isOpen && (isMobile && mounted ? createPortal(dropdownLayer, document.body) : dropdownLayer)}
    </div>
  )
}
