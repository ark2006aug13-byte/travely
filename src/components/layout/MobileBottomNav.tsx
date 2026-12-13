"use client"

import React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import { Home, Compass, Sparkles, Users, User } from "lucide-react"

export default function MobileBottomNav() {
  const pathname = usePathname()
  const { data: session } = useSession()

  // Hide on auth pages, admin/provider backoffice, or package detail routes (/packages/[slug])
  const isPackageDetailPage = /^\/packages\/[^/]+(\/.*)?$/.test(pathname ?? "")

  const isExcludedPage =
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/signup") ||
    pathname?.startsWith("/phone-login") ||
    pathname?.startsWith("/forgot-password") ||
    pathname?.startsWith("/reset-password") ||
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/provider") ||
    isPackageDetailPage

  if (isExcludedPage) return null

  const handleOpenAiPlanner = () => {
    window.dispatchEvent(new CustomEvent("open-ai-planner-drawer"))
  }

  const isHomeActive = pathname === "/"
  const isPackagesActive =
    pathname?.startsWith("/packages") || pathname?.startsWith("/destinations")
  const isCommunityActive =
    pathname?.startsWith("/stories") || pathname?.startsWith("/community")
  const isAccountActive =
    pathname?.startsWith("/account") ||
    pathname?.startsWith("/dashboard") ||
    pathname?.startsWith("/profile") ||
    pathname?.startsWith("/bookings")

  const navItems = [
    {
      key: "home",
      href: "/",
      label: "Home",
      ariaLabel: "Home",
      icon: Home,
      isActive: isHomeActive,
    },
    {
      key: "packages",
      href: "/packages",
      label: "Packages",
      ariaLabel: "Packages",
      icon: Compass,
      isActive: isPackagesActive,
    },
  ]

  const trailingItems = [
    {
      key: "community",
      href: "/stories",
      label: "Community",
      ariaLabel: "Community",
      icon: Users,
      isActive: isCommunityActive,
    },
    {
      key: "account",
      href: session?.user ? "/dashboard" : "/login",
      label: "Account",
      ariaLabel: "Account",
      icon: User,
      isActive: isAccountActive,
    },
  ]

  const renderTab = (item: (typeof navItems)[number]) => {
    const Icon = item.icon
    return (
      <Link
        key={item.key}
        href={item.href}
        aria-label={item.ariaLabel}
        aria-current={item.isActive ? "page" : undefined}
        className={`flex-1 min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 px-1 transition-colors cursor-pointer relative active:scale-95 ${
          item.isActive
            ? "text-blue-600 dark:text-blue-400 font-semibold"
            : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 font-medium"
        }`}
      >
        {item.isActive && (
          <span className="absolute top-0.5 w-5 h-0.5 rounded-full bg-blue-600 dark:bg-blue-400" />
        )}
        <Icon className="w-5 h-5 stroke-[2]" />
        <span className="text-[11px] leading-tight">{item.label}</span>
      </Link>
    )
  }

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 inset-x-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800 z-50 px-4 py-2 flex justify-around items-center pb-safe md:hidden shadow-[0_-4px_24px_rgba(15,23,42,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.3)]"
    >
      {navItems.map(renderTab)}

      {/* Center AI Planner Floating Action Pill */}
      <button
        type="button"
        onClick={handleOpenAiPlanner}
        aria-label="Open Travelytrip AI Trip Assistant"
        className="flex-1 min-h-[44px] min-w-[44px] h-11 flex flex-col items-center justify-end relative cursor-pointer focus:outline-none group"
      >
        <span className="bg-gradient-to-tr from-blue-600 to-indigo-500 text-white rounded-full p-3.5 shadow-lg shadow-blue-500/30 -translate-y-4 border-4 border-white dark:border-slate-900 active:scale-95 transition flex items-center justify-center group-hover:brightness-110">
          <Sparkles className="w-5 h-5" />
        </span>
        <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400 leading-none -mt-3 whitespace-nowrap">
          AI Planner
        </span>
      </button>

      {trailingItems.map(renderTab)}
    </nav>
  )
}
