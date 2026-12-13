"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Package,
  CalendarCheck,
  MessageSquare,
  BarChart3,
  BookText,
  Tag,
  Settings,
  Building2,
  ArrowLeft,
  type LucideIcon,
} from "lucide-react"

export interface ProviderSidebarProps {
  provider: {
    id: string
    businessName: string
    avgRating?: number | null
    status?: string | null
  }
  counts?: {
    packages?: number
    bookings?: number
    inquiries?: number
  }
}

interface NavItemConfig {
  key: string
  href: string
  label: string
  icon: LucideIcon
  exact?: boolean
  badgeKey?: "packages" | "bookings" | "inquiries"
  badgeVariant?: "slate" | "blue" | "amber"
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    key: "overview",
    href: "/provider/dashboard",
    label: "Overview",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    key: "packages",
    href: "/provider/packages",
    label: "Packages",
    icon: Package,
    badgeKey: "packages",
    badgeVariant: "slate",
  },
  {
    key: "bookings",
    href: "/provider/bookings",
    label: "Bookings",
    icon: CalendarCheck,
    badgeKey: "bookings",
    badgeVariant: "blue",
  },
  {
    key: "inquiries",
    href: "/provider/inquiries",
    label: "Inquiries",
    icon: MessageSquare,
    badgeKey: "inquiries",
    badgeVariant: "amber",
  },
  {
    key: "earnings",
    href: "/provider/earnings",
    label: "Earnings",
    icon: BarChart3,
  },
  {
    key: "stories",
    href: "/provider/stories",
    label: "Stories",
    icon: BookText,
  },
  {
    key: "coupons",
    href: "/provider/coupons",
    label: "Coupons",
    icon: Tag,
  },
  {
    key: "settings",
    href: "/provider/settings",
    label: "Settings & KYC",
    icon: Settings,
  },
]

export default function ProviderSidebar({
  provider,
  counts,
}: ProviderSidebarProps) {
  const pathname = usePathname() || "/provider/dashboard"

  const ratingFormatted =
    provider.avgRating && Number(provider.avgRating) > 0
      ? Number(provider.avgRating).toFixed(1)
      : "5.0"

  const isItemActive = (item: NavItemConfig) => {
    if (item.exact || item.href === "/provider/dashboard") {
      return pathname === "/provider/dashboard" || pathname === "/provider"
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`)
  }

  const renderBadge = (item: NavItemConfig, isMobile = false) => {
    if (!item.badgeKey) return null
    const countValue = counts?.[item.badgeKey] ?? 0

    if (item.badgeVariant === "blue") {
      // Bookings in blue pill
      return (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-tight border ${
            isMobile
              ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-200/80 dark:border-blue-900/60"
              : "ml-auto bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-900/60"
          }`}
        >
          {countValue}
        </span>
      )
    }

    if (item.badgeVariant === "amber") {
      // Inquiries in amber pill
      return (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-tight border ${
            isMobile
              ? "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 border-amber-200/80 dark:border-amber-900/60"
              : "ml-auto bg-amber-50 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-900/60"
          }`}
        >
          {countValue}
        </span>
      )
    }

    // Default: Packages in slate pill
    return (
      <span
        className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-tight border ${
          isMobile
            ? "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-300/80 dark:border-slate-600"
            : "ml-auto bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700"
        }`}
      >
        {countValue}
      </span>
    )
  }

  return (
    <>
      {/* ── MOBILE SCROLLABLE NAV STRIP (md:hidden) ── */}
      <nav
        aria-label="Provider mobile navigation"
        className="md:hidden sticky top-16 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const active = isItemActive(item)
          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors ${
                active
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50"
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? "text-white" : "text-slate-400"}`} />
              <span>{item.label}</span>
              {renderBadge(item, true)}
            </Link>
          )
        })}
        <Link
          href="/"
          className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 hover:text-blue-600 transition-colors whitespace-nowrap"
        >
          <ArrowLeft className="w-3 h-3" />
          <span>Traveler</span>
        </Link>
      </nav>

      {/* ── DESKTOP FIXED SIDEBAR ── */}
      <aside className="hidden md:flex flex-col w-64 fixed left-0 top-16 bottom-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 z-30 overflow-y-auto">
        {/* Agency Header Card */}
        <div className="mb-5 p-3.5 rounded-2xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600/10 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 border border-blue-200/60 dark:border-blue-800/60">
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p
                className="text-xs font-bold text-slate-900 dark:text-white truncate leading-snug"
                title={provider.businessName}
              >
                {provider.businessName}
              </p>
              <div className="flex items-center gap-1.5 mt-1">
                {/* Emerald pulse dot */}
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Verified
                </span>
                <span className="text-[10px] text-slate-400">•</span>
                {/* Rating with amber star */}
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-0.5">
                  {ratingFormatted} <span className="text-amber-400 text-xs">★</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="space-y-1 flex-1" aria-label="Provider sidebar navigation">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Operations &amp; Growth
          </p>
          {NAV_ITEMS.map((item) => {
            const active = isItemActive(item)
            const Icon = item.icon

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-900/60 shadow-xs"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60 border border-transparent"
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    active
                      ? "text-blue-600 dark:text-blue-400"
                      : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                  }`}
                />
                <span className="truncate">{item.label}</span>
                {renderBadge(item, false)}
              </Link>
            )
          })}
        </nav>

        {/* Sidebar Footer with clean pb-16 bottom spacing */}
        <div className="mt-auto pt-4 pb-16 border-t border-slate-200/80 dark:border-slate-800">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 rounded-xl hover:bg-slate-100/70 dark:hover:bg-slate-800/50 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Traveler Site</span>
          </Link>
        </div>
      </aside>
    </>
  )
}
