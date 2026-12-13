"use client"

import React, { Suspense } from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import {
  LayoutDashboard,
  CalendarCheck,
  BarChart3,
  Package,
  Building2,
  Users,
  BookOpen,
  Sparkles,
  Tag,
  Compass,
  Wallet,
  AlertTriangle,
  ArrowLeft,
  type LucideIcon,
} from "lucide-react"

interface AdminSidebarCounts {
  bookings?: number
  packages?: number
  providers?: number
  users?: number
  stories?: number
  coupons?: number
  payoutsLabel?: string
  disputes?: number
}

interface NavItem {
  label: string
  href: string
  icon: LucideIcon
  pillKey?: keyof AdminSidebarCounts
  pillVariant?: "default" | "emerald" | "danger"
  exactTab?: string | null
}

interface NavGroup {
  title: string
  items: NavItem[]
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "COMMAND",
    items: [
      {
        label: "Overview",
        href: "/admin/overview",
        icon: LayoutDashboard,
        exactTab: null,
      },
      {
        label: "Bookings & Trips",
        href: "/admin/overview?tab=bookings",
        icon: CalendarCheck,
        pillKey: "bookings",
        exactTab: "bookings",
      },
      {
        label: "Live Analytics",
        href: "/admin/overview?tab=analytics",
        icon: BarChart3,
        exactTab: "analytics",
      },
    ],
  },
  {
    title: "MARKETPLACE",
    items: [
      {
        label: "Packages",
        href: "/admin/packages",
        icon: Package,
        pillKey: "packages",
      },
      {
        label: "Providers",
        href: "/admin/providers",
        icon: Building2,
        pillKey: "providers",
      },
      {
        label: "Users",
        href: "/admin/users",
        icon: Users,
        pillKey: "users",
      },
      {
        label: "Community Stories",
        href: "/admin/overview?tab=stories",
        icon: BookOpen,
        pillKey: "stories",
        exactTab: "stories",
      },
    ],
  },
  {
    title: "GROWTH & MARKETING",
    items: [
      {
        label: "Campaigns & Banners",
        href: "/admin/overview?tab=campaigns",
        icon: Sparkles,
        exactTab: "campaigns",
      },
      {
        label: "Coupons & Promo",
        href: "/admin/coupons",
        icon: Tag,
        pillKey: "coupons",
      },
      {
        label: "SEO Collections",
        href: "/admin/overview?tab=seo",
        icon: Compass,
        exactTab: "seo",
      },
    ],
  },
  {
    title: "FINANCE & TRUST",
    items: [
      {
        label: "Payouts & Ledger",
        href: "/admin/payouts",
        icon: Wallet,
        pillKey: "payoutsLabel",
        pillVariant: "emerald",
      },
      {
        label: "Quality & Disputes",
        href: "/admin/quality",
        icon: AlertTriangle,
        pillKey: "disputes",
        pillVariant: "danger",
      },
    ],
  },
]

function SidebarContent({ counts }: { counts?: AdminSidebarCounts }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const currentTab = searchParams.get("tab")

  const getPillValue = (item: NavItem): string | null => {
    if (!item.pillKey || !counts) return null
    const val = counts[item.pillKey]
    if (val === undefined || val === null || val === "") return null
    return String(val)
  }

  const isItemActive = (item: NavItem) => {
    if (item.exactTab !== undefined) {
      if (pathname === "/admin/overview") {
        if (item.exactTab === null) {
          return !currentTab || currentTab === "overview"
        }
        return currentTab === item.exactTab
      }
      return false
    }
    return pathname.startsWith(item.href)
  }

  return (
    <>
      {/* ── MOBILE HORIZONTAL SCROLL STRIP (< md) ── */}
      <nav
        aria-label="Admin mobile quick navigation"
        className="md:hidden sticky top-[60px] z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
      >
        {NAV_GROUPS.flatMap((g) => g.items).map((item) => {
          const active = isItemActive(item)
          const Icon = item.icon
          const pill = getPillValue(item)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors tabular-nums ${
                active
                  ? "bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 border border-blue-200/80 dark:border-blue-900/60"
                  : "bg-slate-100/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
              {pill && (
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full ${
                    item.pillVariant === "danger"
                      ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                      : item.pillVariant === "emerald"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200"
                  }`}
                >
                  {pill}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* ── FIXED LEFT SIDEBAR (240px) ── */}
      <aside
        aria-label="Admin desktop sidebar navigation"
        className="hidden md:flex flex-col w-[240px] fixed left-0 top-[60px] bottom-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 z-30 overflow-y-auto"
      >
        {/* Top: Clean travely. wordmark only (duplicate email card eliminated!) */}
        <div className="px-2.5 pt-1 pb-3 mb-1 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between shrink-0">
          <Link
            href="/admin/overview"
            className="flex items-center gap-2 group"
            aria-label="Travelytrip Admin Overview"
          >
            <span className="font-black text-lg tracking-tight text-slate-900 dark:text-white font-heading">
              travelytrip<span className="text-blue-600">.</span>
            </span>
            <span className="text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200/60 dark:border-blue-900/60">
              ADMIN
            </span>
          </Link>
          <span
            className="w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-emerald-100 dark:ring-emerald-950"
            title="System Operational"
          />
        </div>

        {/* Grouped Navigation */}
        <div className="space-y-4 py-1 flex-1">
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="space-y-0.5">
              <h3 className="px-2.5 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 select-none">
                {group.title}
              </h3>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = isItemActive(item)
                  const Icon = item.icon
                  const pill = getPillValue(item)
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`group flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition-all ${
                        active
                          ? "bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 font-bold shadow-2xs border border-blue-100/80 dark:border-blue-900/40"
                          : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60 font-medium"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            active
                              ? "text-blue-600 dark:text-blue-400"
                              : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200"
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </div>

                      {pill && (
                        <span
                          className={`tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 transition-colors ${
                            item.pillVariant === "danger"
                              ? "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/60"
                              : item.pillVariant === "emerald"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/60"
                              : active
                              ? "bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300"
                              : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 group-hover:bg-slate-200/70 dark:group-hover:bg-slate-700"
                          }`}
                        >
                          {pill}
                        </span>
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Footer: Back to Live Storefront with pb-14 */}
        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 pb-14 shrink-0">
          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50/70 dark:hover:bg-blue-950/40 transition group"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 group-hover:-translate-x-0.5 transition-transform" />
            <span>← Back to Live Storefront</span>
          </Link>
        </div>
      </aside>
    </>
  )
}

export default function AdminSidebar({ counts }: { counts?: AdminSidebarCounts }) {
  return (
    <Suspense
      fallback={
        <aside
          aria-hidden="true"
          className="hidden md:flex flex-col w-[240px] fixed left-0 top-[60px] bottom-0 border-r border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 z-30"
        >
          <div className="px-2.5 pt-1 pb-3 mb-1 border-b border-slate-100 dark:border-slate-800/80">
            <span className="font-black text-lg tracking-tight text-slate-900 dark:text-white font-heading">
              travelytrip<span className="text-blue-600">.</span>
            </span>
          </div>
        </aside>
      }
    >
      <SidebarContent counts={counts} />
    </Suspense>
  )
}
