"use client"

import React, { useState, useEffect, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { signOut } from "next-auth/react"
import { isAdminRole, isProviderRole } from "@/lib/authRoles"
import {
  ChevronDown,
  ChevronRight,
  Compass,
  Building2,
  Shield,
  Check,
  BookOpen,
  Heart,
  Settings,
  LogOut,
  Sparkles,
  ArrowRight,
  type LucideIcon,
} from "lucide-react"

export interface AccountWorkspaceUser {
  id?: string | null
  name?: string | null
  email?: string | null
  image?: string | null
  role?: string | null
}

export interface AccountWorkspaceDropdownProps {
  user?: AccountWorkspaceUser
  onOpenWishlist?: () => void
  wishlistCount?: number
  className?: string
}

interface WorkspaceOption {
  id: string
  title: string
  subtitle: string
  href: string
  icon: LucideIcon
  iconBgClass: string
  iconColorClass: string
  isActive: boolean
}

export default function AccountWorkspaceDropdown({
  user,
  onOpenWishlist,
  wishlistCount,
  className = "",
}: AccountWorkspaceDropdownProps) {
  const pathname = usePathname() || "/"
  const [isOpen, setIsOpen] = useState(false)
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null)
  const [prevPathname, setPrevPathname] = useState(pathname)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Auto-close menu when route changes during render (React-friendly render-phase update)
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setIsOpen(false)
  }

  // Close menu on outside click
  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("touchstart", handleClickOutside)

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("touchstart", handleClickOutside)
    }
  }, [isOpen])

  // Close menu on Escape key press
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  const showAvatar = Boolean(user?.image && user.image !== failedAvatarUrl)

  // User initials generator
  const getUserInitials = (name?: string | null) => {
    if (!name) return "TR"
    const clean = name.trim()
    if (!clean || clean.includes("@") || /^\d+$/.test(clean)) return "TR"
    const parts = clean.split(/\s+/)
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    }
    return clean.slice(0, 2).toUpperCase()
  }

  // Normalized Role checks (strictly role-based; no hardcoded email/name backdoors)
  const isAdmin = isAdminRole(user?.role)
  const isProvider = isProviderRole(user?.role)

  // Active workspace detector
  const currentWorkspaceId = pathname.startsWith("/admin")
    ? "admin"
    : pathname.startsWith("/provider")
    ? "provider"
    : "traveler"

  // Workspaces list based on role
  const getWorkspaces = (): WorkspaceOption[] => {
    const list: WorkspaceOption[] = [
      {
        id: "traveler",
        title: "Traveler View",
        subtitle: "Browse & book trips",
        href: "/",
        icon: Compass,
        iconBgClass: "bg-blue-50 dark:bg-blue-950/60",
        iconColorClass: "text-blue-600 dark:text-blue-400",
        isActive: currentWorkspaceId === "traveler",
      },
    ]

    if (isAdmin) {
      list.push(
        {
          id: "provider",
          title: "Provider Hub",
          subtitle: "Manage packages, bookings & earnings",
          href: "/provider/dashboard",
          icon: Building2,
          iconBgClass: "bg-blue-50 dark:bg-blue-950/60",
          iconColorClass: "text-blue-600 dark:text-blue-400",
          isActive: currentWorkspaceId === "provider",
        },
        {
          id: "admin",
          title: "Admin Tower",
          subtitle: "Platform management, approvals & analytics",
          href: "/admin/overview",
          icon: Shield,
          iconBgClass: "bg-slate-900 dark:bg-slate-800",
          iconColorClass: "text-amber-400",
          isActive: currentWorkspaceId === "admin",
        }
      )
    } else if (isProvider) {
      list.push({
        id: "provider",
        title: "Provider Hub",
        subtitle: "Manage packages, bookings & earnings",
        href: "/provider/dashboard",
        icon: Building2,
        iconBgClass: "bg-blue-50 dark:bg-blue-950/60",
        iconColorClass: "text-blue-600 dark:text-blue-400",
        isActive: currentWorkspaceId === "provider",
      })
    }

    return list
  }

  const workspaces = getWorkspaces()

  // Sign out handler
  const handleSignOut = async () => {
    setIsOpen(false)
    try {
      if (typeof window !== "undefined") {
        sessionStorage.clear()
      }
      await signOut({ callbackUrl: "/login" })
    } catch (e) {
      console.error("Sign out error:", e)
      window.location.href = "/login"
    }
  }

  // Trigger Badge Pill
  const renderTriggerBadge = () => {
    if (isAdmin) {
      return (
        <span className="bg-slate-900 text-amber-400 dark:bg-slate-800 dark:border-slate-700 px-1.5 py-0.5 rounded text-[10px] font-bold border border-slate-800/80">
          Super Admin
        </span>
      )
    }
    if (isProvider) {
      return (
        <span className="bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 px-1.5 py-0.5 rounded text-[10px] font-bold border border-blue-200/60 dark:border-blue-900/40">
          Tour Operator
        </span>
      )
    }
    return (
      <span className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 px-1.5 py-0.5 rounded text-[10px] font-bold border border-emerald-200/60 dark:border-emerald-900/40">
        Traveler
      </span>
    )
  }

  // Header Badge Pill
  const renderHeaderBadge = () => {
    if (isAdmin) {
      return (
        <span className="inline-flex items-center gap-1.5 bg-slate-900 text-amber-400 dark:bg-slate-800 border border-slate-700 dark:border-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          <span>Super Admin</span>
        </span>
      )
    }
    if (isProvider) {
      return (
        <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800 px-2 py-0.5 rounded text-[10px] font-bold">
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
          <span>Tour Operator</span>
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 px-2 py-0.5 rounded text-[10px] font-bold">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        <span>Traveler</span>
      </span>
    )
  }

  const displayName =
    user?.name && user.name.trim()
      ? user.name.trim()
      : pathname.startsWith("/admin")
      ? "Admin"
      : "Traveler"
  const initials = getUserInitials(displayName)
  const displayEmail = user?.email || ""

  return (
    <div ref={dropdownRef} className={`relative inline-block ${className}`.trim()}>
      {/* ── 1. TRIGGER BUTTON ── */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label="User account and workspace menu"
        className="min-h-[44px] flex items-center justify-center gap-2 p-1 md:pl-1.5 md:pr-2.5 md:py-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/60 dark:border-slate-700/60 hover:border-slate-300 dark:hover:border-slate-600 transition cursor-pointer select-none"
      >
        {/* User Avatar with ring and fallback initials */}
        <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center ring-2 ring-blue-100 dark:ring-blue-900/60 overflow-hidden shrink-0 relative">
          {showAvatar && user?.image ? (
            <Image
              src={user.image}
              alt={displayName}
              width={32}
              height={32}
              unoptimized
              onError={() => setFailedAvatarUrl(user?.image ?? null)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span>{initials}</span>
          )}
        </div>

        {/* User Full Name */}
        <span className="hidden sm:inline-block text-xs md:text-sm font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[120px] xl:max-w-[140px] text-left">
          {displayName}
        </span>

        {/* Subtle role badge */}
        <span className="hidden sm:inline-flex">{renderTriggerBadge()}</span>

        {/* ChevronDown icon (rotates 180° when open) */}
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 shrink-0 ${
            isOpen ? "rotate-180 text-blue-600" : ""
          }`}
        />
      </button>

      {/* ── 2. POLISHED DROPDOWN MENU ── */}
      {isOpen && (
        <div
          role="menu"
          aria-label="Account workspace dropdown"
          className="absolute right-0 top-full mt-2 w-72 sm:w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        >
          {/* SECTION 1: Profile Header */}
          <div className="p-4 bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              {/* User Avatar (40x40px, rounded-full, blue ring) */}
              <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center ring-2 ring-blue-100 dark:ring-blue-900/60 overflow-hidden shrink-0 relative">
                {showAvatar && user?.image ? (
                  <Image
                    src={user.image}
                    alt={displayName}
                    width={40}
                    height={40}
                    unoptimized
                    onError={() => setFailedAvatarUrl(user?.image ?? null)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>

              {/* Name, Email & Role Pill */}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {displayName}
                </p>
                {displayEmail && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {displayEmail}
                  </p>
                )}
                <div className="mt-1.5">{renderHeaderBadge()}</div>
              </div>
            </div>
          </div>

          {/* SECTION 2: Switch Workspace Section */}
          <div className="p-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/40">
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 pt-3 pb-1.5">
              {isAdmin || isProvider ? "SWITCH WORKSPACE" : "WORKSPACE"}
            </h4>

            <div className="space-y-1">
              {workspaces.map((ws) => {
                const Icon = ws.icon
                return (
                  <Link
                    key={ws.id}
                    href={ws.href}
                    onClick={() => setIsOpen(false)}
                    className={`group w-full flex items-center justify-between gap-3 p-2.5 rounded-xl transition text-left cursor-pointer ${
                      ws.isActive
                        ? "bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-900/60"
                        : "border border-transparent hover:bg-slate-50 dark:hover:bg-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${ws.iconBgClass} ${ws.iconColorClass}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-bold leading-tight truncate ${
                            ws.isActive
                              ? "text-blue-900 dark:text-blue-200"
                              : "text-slate-800 dark:text-slate-100"
                          }`}
                        >
                          {ws.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug truncate">
                          {ws.subtitle}
                        </p>
                      </div>
                    </div>

                    {ws.isActive ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] font-bold text-blue-700 dark:text-blue-300 bg-blue-100 dark:bg-blue-900/60 px-1.5 py-0.5 rounded">
                          Active
                        </span>
                        <Check className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      </div>
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition shrink-0" />
                    )}
                  </Link>
                )
              })}
            </div>

            {/* CTA for normal travelers */}
            {!isAdmin && !isProvider && (
              <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                <Link
                  href="/become-provider"
                  onClick={() => setIsOpen(false)}
                  className="group relative flex items-center justify-between gap-2.5 p-2.5 rounded-xl bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-purple-500/10 hover:from-blue-500/15 hover:via-indigo-500/15 hover:to-purple-500/15 border border-blue-200/80 dark:border-blue-800/60 transition-all duration-200 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Sparkles className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <p className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                          Become a Partner
                        </p>
                        <ArrowRight className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 opacity-75 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug truncate">
                        List your tours &amp; earn on Travelytrip
                      </p>
                    </div>
                  </div>
                </Link>
              </div>
            )}
          </div>

          {/* SECTION 3: Standard Account Links */}
          <div className="p-2 space-y-0.5">
            {/* My Bookings */}
            <Link
              href="/bookings"
              onClick={() => setIsOpen(false)}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition"
            >
              <BookOpen className="w-4 h-4 text-slate-400" />
              <span>My Bookings</span>
            </Link>

            {/* Saved Trips */}
            {onOpenWishlist ? (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  onOpenWishlist()
                }}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition cursor-pointer text-left"
              >
                <div className="flex items-center gap-2.5">
                  <Heart className="w-4 h-4 text-slate-400" />
                  <span>Saved Trips</span>
                </div>
                {typeof wishlistCount === "number" && wishlistCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                    {wishlistCount}
                  </span>
                )}
              </button>
            ) : (
              <Link
                href="/wishlist"
                onClick={() => setIsOpen(false)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition"
              >
                <div className="flex items-center gap-2.5">
                  <Heart className="w-4 h-4 text-slate-400" />
                  <span>Saved Trips</span>
                </div>
                {typeof wishlistCount === "number" && wishlistCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                    {wishlistCount}
                  </span>
                )}
              </Link>
            )}

            {/* Account Settings */}
            <Link
              href="/account?tab=profile"
              onClick={() => setIsOpen(false)}
              className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition"
            >
              <Settings className="w-4 h-4 text-slate-400" />
              <span>Account Settings</span>
            </Link>
          </div>

          {/* SECTION 4: Sign Out */}
          <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
