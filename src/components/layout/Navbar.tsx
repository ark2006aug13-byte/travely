"use client"

import React, { useState, useEffect, useRef, useId } from "react"
import {
  Menu,
  X,
  Search,
  Loader2,
  MapPin,
  Compass,
  ArrowRight,
  User,
  LayoutDashboard,
  BookOpen,
  Heart,
  Gift,
  LogOut,
  ChevronRight,
  Zap,
  RefreshCw,
  Shield,
} from "lucide-react"
import Link from "next/link"
import Image from "next/image"
import { useSession, signOut } from "next-auth/react"
import { usePathname, useRouter } from "next/navigation"
import NotificationsDropdown from "@/components/NotificationsDropdown"
import AccountWorkspaceDropdown from "@/components/layout/AccountWorkspaceDropdown"
import { useWishlist } from "@/context/CartWishlistContext"
import WishlistDrawer from "@/components/WishlistDrawer"

type SearchResultItem = {
  type: "destination" | "package"
  id: string
  title: string
  subtitle: string
  image: string
  href: string
}

type SearchResults = {
  destinations: Array<{
    name: string
    country: string
    image: string
    packageCount: number
  }>
  packages: Array<{
    id: string
    title: string
    slug: string
    destination: string
    country: string
    category: string
    durationDays: number
    pricePerPerson: number
    images: string[]
    avgRating: number
  }>
}

export default function Navbar() {
  const { data: session, status, update } = useSession()
  const { wishlistItems, setIsWishlistOpen } = useWishlist()
  const pathname = usePathname()
  const router = useRouter()

  const [mounted, setMounted] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null)
  const [isSwitchingRole, setIsSwitchingRole] = useState(false)

  const showSessionAvatar = Boolean(
    session?.user?.image && failedAvatarUrl !== session.user.image
  )

  // ── Smart Search States ──
  const [searchQuery, setSearchQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const [isSearching, setIsSearching] = useState(false)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState<number>(-1)
  const [searchResults, setSearchResults] = useState<SearchResults>({
    destinations: [],
    packages: [],
  })

  const searchContainerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const mobileInputRef = useRef<HTMLInputElement>(null)
  const listboxId = useId()

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  const getUserInitials = (name?: string | null) => {
    if (!name) return "AR"
    const clean = name.trim()
    if (!clean || clean.includes("@") || /^\d+$/.test(clean)) return "AR"
    const parts = clean.split(/\s+/)
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    }
    return clean.slice(0, 2).toUpperCase()
  }

  const [prevPathname, setPrevPathname] = useState(pathname)

  // Auto-close open menus on route change
  if (pathname !== prevPathname) {
    setPrevPathname(pathname)
    setIsMobileMenuOpen(false)
    setIsSearchOpen(false)
    setIsMobileSearchOpen(false)
    setSelectedIndex(-1)
  }

  // Autofocus mobile search input when overlay opens
  useEffect(() => {
    if (isMobileSearchOpen) {
      setTimeout(() => mobileInputRef.current?.focus(), 50)
    }
  }, [isMobileSearchOpen])

  // 300ms Debounce on search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  // Fetch autosuggest after 2+ characters
  useEffect(() => {
    let isCurrent = true
    if (debouncedQuery.length < 2) {
      Promise.resolve().then(() => {
        if (isCurrent) {
          setSearchResults({ destinations: [], packages: [] })
          setIsSearching(false)
          setIsSearchOpen(false)
          setSelectedIndex(-1)
        }
      })
      return () => {
        isCurrent = false
      }
    }

    Promise.resolve().then(() => {
      if (isCurrent) setIsSearching(true)
    })

    fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}`)
      .then((res) => res.json())
      .then((data: SearchResults) => {
        if (isCurrent) {
          setSearchResults(data)
          setIsSearching(false)
          setIsSearchOpen(true)
          setSelectedIndex(-1)
        }
      })
      .catch((err) => {
        if (isCurrent) {
          console.error("Search fetch error:", err)
          setIsSearching(false)
        }
      })

    return () => {
      isCurrent = false
    }
  }, [debouncedQuery])

  // Close search on outside click or Esc
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsSearchOpen(false)
        setIsMobileSearchOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [])

  // Flatten top 6 results grouped into destinations and packages
  const flatResults: SearchResultItem[] = [
    ...searchResults.destinations.slice(0, 3).map((d) => ({
      type: "destination" as const,
      id: `dest-${d.name}`,
      title: d.name,
      subtitle: `${d.country} • ${d.packageCount} ${d.packageCount === 1 ? "package" : "packages"}`,
      image: d.image,
      href: `/packages?destination=${encodeURIComponent(d.name)}`,
    })),
    ...searchResults.packages.slice(0, 3).map((p) => ({
      type: "package" as const,
      id: `pkg-${p.id}`,
      title: p.title,
      subtitle: `${p.destination} • ₹${Number(p.pricePerPerson).toLocaleString("en-IN")}`,
      image: p.images[0] || "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800",
      href: `/packages/${p.slug}`,
    })),
  ].slice(0, 6)

  // Submit search query
  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (selectedIndex >= 0 && flatResults[selectedIndex]) {
      router.push(flatResults[selectedIndex].href)
    } else if (searchQuery.trim()) {
      router.push(`/packages?search=${encodeURIComponent(searchQuery.trim())}`)
    }
    setIsSearchOpen(false)
    setIsMobileSearchOpen(false)
  }

  // Keyboard navigation for autosuggest listbox (↑ ↓ Enter Esc)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isSearchOpen || flatResults.length === 0) return

    if (e.key === "ArrowDown") {
      e.preventDefault()
      setSelectedIndex((prev) => (prev < flatResults.length - 1 ? prev + 1 : 0))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : flatResults.length - 1))
    } else if (e.key === "Enter") {
      if (selectedIndex >= 0 && flatResults[selectedIndex]) {
        e.preventDefault()
        router.push(flatResults[selectedIndex].href)
        setIsSearchOpen(false)
        setIsMobileSearchOpen(false)
      }
    }
  }

  // Text Match Highlighting Helper
  const renderHighlightedText = (text: string, query: string) => {
    const trimmed = query.trim()
    if (!trimmed) return text
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    const parts = text.split(new RegExp(`(${escaped})`, "gi"))
    return (
      <>
        {parts.map((part, index) =>
          part.toLowerCase() === trimmed.toLowerCase() ? (
            <span key={index} className="text-blue-600 dark:text-blue-400 font-extrabold bg-blue-50 dark:bg-blue-950/60 rounded px-0.5">
              {part}
            </span>
          ) : (
            <span key={index}>{part}</span>
          )
        )}
      </>
    )
  }

  const handleSignOut = async () => {
    setIsMobileMenuOpen(false)
    try {
      sessionStorage.clear()
      await signOut({ callbackUrl: "/login" })
    } catch (e) {
      console.error("Sign out error:", e)
      window.location.href = "/login"
    }
  }

  // Role Switch Handler
  const handleSwitchRole = async (targetRole: "USER" | "PROVIDER") => {
    if (isSwitchingRole) return
    setIsSwitchingRole(true)
    try {
      const res = await fetch("/api/user/switch-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: targetRole }),
      })

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        console.error("Failed to switch role:", errorData)
        if (errorData?.redirectUrl) {
          router.push(errorData.redirectUrl)
        }
        return
      }

      if (typeof update === "function") {
        await update()
      }

      setIsMobileMenuOpen(false)

      if (targetRole === "PROVIDER") {
        router.push("/provider/dashboard")
      } else {
        router.push("/account")
      }
      router.refresh()
    } catch (err) {
      console.error("Role switch error:", err)
    } finally {
      setIsSwitchingRole(false)
    }
  }

  // Dynamic Role Badge Helper
  const renderRoleBadge = (role?: string, compact = false) => {
    if (role === "PROVIDER") {
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-bold rounded-full border transition-colors ${
            compact
              ? "px-2 py-0.5 text-[10px] bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800"
              : "px-2.5 py-0.5 text-[11px] bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
          <span>Tour Operator</span>
        </span>
      )
    }

    if (role === "ADMIN" || role === "SUPER_ADMIN") {
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-bold rounded-full border transition-colors ${
            compact
              ? "px-2 py-0.5 text-[10px] bg-slate-900 text-amber-400 border-slate-700 dark:bg-slate-950 dark:text-amber-400 dark:border-slate-800"
              : "px-2.5 py-0.5 text-[11px] bg-slate-900 text-amber-400 border-slate-700 dark:bg-slate-950 dark:text-amber-400 dark:border-slate-800"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
          <span>Super Admin</span>
        </span>
      )
    }

    // Default: Traveler Account
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-bold rounded-full border transition-colors ${
          compact
            ? "px-2 py-0.5 text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
            : "px-2.5 py-0.5 text-[11px] bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
        }`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        <span>Traveler Account</span>
      </span>
    )
  }

  const navLinks: { href: string; label: string; status?: string }[] = [
    { href: "/", label: "Home" },
    { href: "/packages", label: "Packages" },
    { href: "/flights", label: "Flights" },
    { href: "/hotels", label: "Hotels" },
    { href: "/destinations", label: "Destinations" },
    { href: "/stories", label: "Stories" },
    { href: "/about", label: "About" },
  ]

  const isActive = (href: string) => pathname === href

  // Hide consumer Navbar completely on authentication, admin backoffice, and provider workspace pages
  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/signup") ||
    pathname.startsWith("/phone-login") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password")

  const isAdminPage = pathname.startsWith("/admin")
  const isProviderPage = pathname.startsWith("/provider")

  if (isAuthPage || isAdminPage || isProviderPage) {
    return null
  }

  return (
    <>
      <header className="w-full max-w-full overflow-visible bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 sticky top-0 z-40">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">

          {/* ── Left Section: Brand Logo & Quick Search ── */}
          <div className="flex items-center gap-1.5 sm:gap-3 lg:gap-4 shrink-0">
            {/* Mobile Hamburger Menu Button (lg:hidden, min 44x44px touch target) */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle navigation menu"
              aria-expanded={isMobileMenuOpen}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center lg:hidden text-slate-700 dark:text-slate-200 hover:text-blue-600 active:scale-95 transition-all cursor-pointer rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 -ml-1.5"
              type="button"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5 stroke-[2.2]" /> : <Menu className="w-5 h-5 stroke-[2.2]" />}
            </button>

            {/* Brand Logo: "travely." with signature blue location pin icon */}
            <Link href="/" className="min-h-[44px] flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white font-heading group shrink-0">
              <Image
                src="/logo-icon.png"
                alt="Travelytrip Logo"
                width={30}
                height={30}
                className="h-7 sm:h-7.5 w-auto object-contain group-hover:scale-105 transition-transform"
              />
              <span>
                travelytrip<span className="text-blue-600">.</span>
              </span>
            </Link>

            {/* Quick Search Input (Compact pill search bar, hidden md:flex) */}
            <div ref={searchContainerRef} className="relative hidden md:flex items-center">
              <form
                onSubmit={handleSearchSubmit}
                role="combobox"
                aria-expanded={isSearchOpen && flatResults.length > 0}
                aria-haspopup="listbox"
                aria-owns={listboxId}
                aria-controls={listboxId}
                className="relative flex items-center"
              >
                <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3.5 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => {
                    if (debouncedQuery.length >= 2 && flatResults.length > 0) setIsSearchOpen(true)
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder="Search destinations, packages..."
                  aria-autocomplete="list"
                  aria-controls={listboxId}
                  aria-activedescendant={selectedIndex >= 0 && flatResults[selectedIndex] ? flatResults[selectedIndex].id : undefined}
                  className="hidden md:flex items-center gap-2 bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 rounded-full pl-9 pr-8 py-1.5 text-xs text-slate-600 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 w-52 lg:w-60 xl:w-68 transition-all outline-none"
                />

                {isSearching ? (
                  <Loader2 className="w-3.5 h-3.5 text-blue-500 animate-spin absolute right-3 pointer-events-none" />
                ) : searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("")
                      setIsSearchOpen(false)
                      searchInputRef.current?.focus()
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                ) : null}
              </form>

              {/* Autosuggest Dropdown Popover */}
              {isSearchOpen && debouncedQuery.length >= 2 && (
                <div
                  id={listboxId}
                  role="listbox"
                  aria-label="Search suggestions"
                  className="absolute top-full left-0 mt-2 w-80 lg:w-[460px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl z-50 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in slide-in-from-top-2 duration-150"
                >
                  {flatResults.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                      No matching destinations or packages found for &ldquo;{debouncedQuery}&rdquo;
                    </div>
                  ) : (
                    <>
                      {/* Destinations Group */}
                      {searchResults.destinations.length > 0 && (
                        <div className="p-2.5">
                          <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                            <MapPin className="w-3 h-3 text-blue-500" />
                            <span>Destinations</span>
                          </div>
                          <div className="space-y-1 mt-0.5">
                            {searchResults.destinations.slice(0, 3).map((dest, idx) => {
                              const isSelected = selectedIndex === idx
                              return (
                                <Link
                                  key={`dest-${dest.name}`}
                                  id={`dest-${dest.name}`}
                                  role="option"
                                  aria-selected={isSelected}
                                  href={`/packages?destination=${encodeURIComponent(dest.name)}`}
                                  onClick={() => setIsSearchOpen(false)}
                                  className={`flex items-center gap-3 p-2 rounded-xl transition-colors cursor-pointer ${
                                    isSelected
                                      ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600"
                                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                                  }`}
                                >
                                  <Image src={dest.image} alt={dest.name} width={36} height={36} unoptimized className="w-9 h-9 rounded-lg object-cover shrink-0" />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                      {renderHighlightedText(dest.name, debouncedQuery)}
                                    </p>
                                    <p className="text-[11px] text-slate-400">
                                      {dest.country} • {dest.packageCount} {dest.packageCount === 1 ? "package" : "packages"}
                                    </p>
                                  </div>
                                </Link>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {/* Packages Group */}
                      {searchResults.packages.length > 0 && (
                        <div className="p-2.5">
                          <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                            <Compass className="w-3 h-3 text-blue-500" />
                            <span>Tour Packages</span>
                          </div>
                          <div className="space-y-1 mt-0.5">
                            {searchResults.packages.slice(0, 3).map((pkg, pIdx) => {
                              const globalIdx = (searchResults.destinations.slice(0, 3).length || 0) + pIdx
                              const isSelected = selectedIndex === globalIdx
                              return (
                                <Link
                                  key={`pkg-${pkg.id}`}
                                  id={`pkg-${pkg.id}`}
                                  role="option"
                                  aria-selected={isSelected}
                                  href={`/packages/${pkg.slug}`}
                                  onClick={() => setIsSearchOpen(false)}
                                  className={`flex items-center gap-3 p-2 rounded-xl transition-colors cursor-pointer ${
                                    isSelected
                                      ? "bg-blue-50 dark:bg-blue-950/60 text-blue-600"
                                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                                  }`}
                                >
                                  <Image src={pkg.images[0]} alt={pkg.title} width={36} height={36} unoptimized className="w-9 h-9 rounded-lg object-cover shrink-0" />
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                      {renderHighlightedText(pkg.title, debouncedQuery)}
                                    </p>
                                    <p className="text-[11px] text-blue-600 dark:text-blue-400 font-semibold">
                                      ₹{Number(pkg.pricePerPerson).toLocaleString("en-IN")} • {pkg.destination}
                                    </p>
                                  </div>
                                </Link>
                              )
                            })}
                          </div>
                        </div>
                      )}

                      {/* View All Search Results Footer */}
                      <div className="p-2 bg-slate-50 dark:bg-slate-800/40 text-center">
                        <button
                          type="button"
                          onClick={() => handleSearchSubmit()}
                          className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center justify-center gap-1 w-full py-1 cursor-pointer"
                        >
                          <span>See all results for &ldquo;{debouncedQuery}&rdquo;</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ── Center Section: Navigation Links ── */}
          <nav className="hidden lg:flex items-center gap-3.5 xl:gap-5 shrink-0 overflow-visible" aria-label="Main navigation">
            {navLinks.map((link) => {
              const active = isActive(link.href)
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm transition-colors py-2 ${
                    active
                      ? "text-blue-600 dark:text-blue-400 font-semibold relative after:absolute after:bottom-0 after:left-0 after:w-full after:h-0.5 after:bg-blue-600 after:rounded-full"
                      : "font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  }`}
                >
                  <span>{link.label}</span>
                </Link>
              )
            })}
          </nav>

          {/* ── Right Section: Actions & Profile ── */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Notifications Icon with blue notification count badge pill */}
            <NotificationsDropdown />

            {/* Wishlist / Saved Trips Icon (Desktop header only; zero rose/pink) */}
            <button
              type="button"
              onClick={() => setIsWishlistOpen(true)}
              aria-label={`Open Wishlist (${wishlistItems.length} saved)`}
              className="hidden md:inline-flex items-center justify-center relative min-w-[44px] min-h-[44px] text-slate-600 hover:text-blue-600 dark:text-slate-300 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition cursor-pointer"
            >
              <span className="relative inline-flex items-center justify-center">
                <Heart className="w-[18px] h-[18px]" />
                {wishlistItems.length > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 bg-blue-600 text-white text-[10px] font-bold leading-none rounded-full flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                    {wishlistItems.length}
                  </span>
                )}
              </span>
            </button>

            {/* User Profile Badge (Consolidated AccountWorkspaceDropdown) */}
            {!mounted || status === "loading" ? (
              <div className="min-w-[44px] min-h-[44px] flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse" />
              </div>
            ) : session?.user ? (
              <AccountWorkspaceDropdown
                user={session.user}
                onOpenWishlist={() => setIsWishlistOpen(true)}
                wishlistCount={wishlistItems.length}
              />
            ) : (
              /* Unauthenticated State: Direct Sign In & Sign Up buttons (min 44px touch targets) */
              <div className="flex items-center gap-1 sm:gap-2">
                <Link
                  href="/login"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center px-2.5 sm:px-3.5 rounded-full text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="min-h-[44px] inline-flex items-center justify-center cursor-pointer"
                >
                  <span className="px-3.5 py-2 sm:px-4 rounded-full text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm shadow-blue-500/20 active:scale-95 transition">
                    Sign Up
                  </span>
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── MOBILE FULL-WIDTH SEARCH OVERLAY (<768px) ── */}
      {isMobileSearchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search destination or package"
          className="fixed inset-0 z-[55] bg-white/98 dark:bg-slate-900/98 backdrop-blur-xl p-4 flex flex-col animate-in fade-in duration-150"
        >
          {/* Overlay Search Input Bar */}
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="relative flex-1 flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                ref={mobileInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSearchSubmit()
                  if (e.key === "Escape") setIsMobileSearchOpen(false)
                }}
                placeholder="Search destinations, packages, experiences..."
                className="w-full h-11 pl-10 pr-9 text-sm bg-slate-100 dark:bg-slate-800 rounded-full border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:outline-none text-slate-900 dark:text-white placeholder-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsMobileSearchOpen(false)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600 px-2.5 cursor-pointer"
            >
              Cancel
            </button>
          </div>

          {/* Results in Mobile Overlay */}
          <div className="overflow-y-auto flex-1 py-3 divide-y divide-slate-100 dark:divide-slate-800">
            {isSearching ? (
              <div className="py-12 flex flex-col items-center gap-2 text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                <span className="text-xs">Searching packages & destinations...</span>
              </div>
            ) : flatResults.length === 0 && debouncedQuery.length >= 2 ? (
              <div className="py-12 text-center text-xs text-slate-500">
                No matching results found for &ldquo;{debouncedQuery}&rdquo;
              </div>
            ) : (
              flatResults.map((item) => (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setIsMobileSearchOpen(false)}
                  className="flex items-center gap-3 py-3 px-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <Image src={item.image} alt={item.title} width={44} height={44} unoptimized className="w-11 h-11 rounded-xl object-cover shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {renderHighlightedText(item.title, debouncedQuery)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-300" />
                </Link>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── MOBILE MENU SHEET (Hamburger Drawer) ── */}
      {isMobileMenuOpen && (
        <div className="fixed inset-x-0 top-14 bottom-0 z-[55] bg-white/98 dark:bg-slate-900/98 backdrop-blur-2xl p-6 pb-28 overflow-y-auto lg:hidden border-b border-slate-200 dark:border-slate-800 shadow-2xl animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="space-y-4">
            {/* Quick Search Trigger inside Mobile Drawer */}
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false)
                  setIsMobileSearchOpen(true)
                }}
                className="w-full min-h-[44px] px-3.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 text-left cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-slate-400" />
                <span>Search destinations, packages, experiences...</span>
              </button>
            </div>

            {/* Navigation Links */}
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Navigation</p>
              <div className="mt-2 space-y-1">
                {navLinks.map((link) => {
                  const active = isActive(link.href)
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className={`flex items-center justify-between py-2.5 px-3 text-sm font-semibold rounded-xl transition-colors ${
                        active
                          ? "text-blue-600 bg-blue-50 dark:bg-blue-950/50"
                          : "text-slate-800 dark:text-slate-100 hover:text-blue-600 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      <span>{link.label}</span>
                      {active && <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
                    </Link>
                  )
                })}
              </div>
            </div>

            {/* 24/7 Support */}
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Support</p>
              <div className="mt-2">
                <Link
                  href="/contact"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 py-2.5 px-3 text-sm font-semibold text-slate-700 dark:text-slate-200 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Compass className="w-4 h-4 text-blue-600" />
                  <span>24/7 Support & Help</span>
                </Link>
              </div>
            </div>

            {/* Account Profile & Tour Operator Hub in Mobile Drawer */}
            <div className="pt-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Account & Operator Hub</p>

              {session?.user ? (
                <div className="mt-2 space-y-3">
                  {/* User Profile Card */}
                  <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200/70 dark:border-slate-700/70 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center ring-2 ring-blue-100 dark:ring-blue-900/60 overflow-hidden shrink-0">
                      {showSessionAvatar && session.user.image ? (
                        <Image
                          src={session.user.image}
                          alt={session.user.name || "User"}
                          width={40}
                          height={40}
                          unoptimized
                          onError={() => setFailedAvatarUrl(session.user.image ?? null)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{getUserInitials(session.user.name)}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {session.user.name || "Traveler"}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {session.user.email || ""}
                      </p>
                      <div className="mt-1">
                        {renderRoleBadge(session.user.role, false)}
                      </div>
                    </div>
                  </div>

                  {/* ── Mobile Tour Operator Mode & Hub Section ── */}
                  {session.user.role === "PROVIDER" ? (
                    <div className="p-3 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-300">
                          <Zap className="w-4 h-4 fill-blue-600 text-blue-600" />
                          <span>⚡ Tour Operator Hub</span>
                        </div>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/60 text-blue-700 dark:text-blue-300">
                          Active
                        </span>
                      </div>

                      <div className="space-y-1">
                        <Link
                          href="/provider/dashboard"
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center justify-between py-2 px-2.5 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900 shadow-2xs"
                        >
                          <span>⚡ Provider Operations Hub</span>
                          <ChevronRight className="w-3.5 h-3.5 text-blue-400" />
                        </Link>
                        <Link
                          href="/provider/packages"
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center justify-between py-2 px-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800"
                        >
                          <span>📦 My Tour Packages</span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                        <Link
                          href="/provider/bookings"
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center justify-between py-2 px-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800"
                        >
                          <span>📅 Customer Bookings</span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                        <Link
                          href="/provider/earnings"
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center justify-between py-2 px-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800"
                        >
                          <span>💰 Earnings &amp; Payouts</span>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                        </Link>
                      </div>

                      <button
                        type="button"
                        disabled={isSwitchingRole}
                        onClick={() => handleSwitchRole("USER")}
                        className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-300 transition shadow-xs cursor-pointer disabled:opacity-60"
                      >
                        {isSwitchingRole ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
                        )}
                        <span>🔄 Switch to Traveler View</span>
                      </button>
                    </div>
                  ) : session.user.role === "ADMIN" || session.user.role === "SUPER_ADMIN" ? (
                    <div className="p-3 rounded-2xl bg-slate-900 text-white space-y-2 border border-slate-700">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                          <Shield className="w-4 h-4" />
                          <span>Management Tower</span>
                        </div>
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 border border-slate-700">
                          Super Admin
                        </span>
                      </div>
                      <div className="space-y-1">
                        <Link
                          href="/admin/overview"
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center justify-between py-2 px-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700"
                        >
                          <span>🛡️ Admin Tower</span>
                          <ChevronRight className="w-3.5 h-3.5 text-amber-400" />
                        </Link>
                        <Link
                          href="/provider/dashboard"
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center justify-between py-2 px-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-blue-300 border border-slate-700"
                        >
                          <span>⚡ Provider Operations Hub</span>
                          <ChevronRight className="w-3.5 h-3.5 text-blue-400" />
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-blue-50 to-slate-50 dark:from-slate-800 dark:to-slate-900 border border-blue-200/80 dark:border-blue-900/60 shadow-xs space-y-2">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                          <Zap className="w-3.5 h-3.5 fill-current" />
                        </div>
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                          ⚡ Tour Operator Mode
                        </h4>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                        Demo or manage packages, customer bookings &amp; earnings.
                      </p>
                      <button
                        type="button"
                        disabled={isSwitchingRole}
                        onClick={() => handleSwitchRole("PROVIDER")}
                        className="w-full min-h-[44px] flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-[0.98] transition shadow-sm shadow-blue-500/20 cursor-pointer disabled:opacity-70"
                      >
                        {isSwitchingRole ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Switching to Operator...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-4 h-4 fill-current" />
                            <span>⚡ Switch to Operator (Instant Demo)</span>
                          </>
                        )}
                      </button>
                      <div className="text-center pt-0.5">
                        <Link
                          href="/become-provider"
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          <span>Apply for official verification →</span>
                        </Link>
                      </div>
                    </div>
                  )}

                  {/* Standard Account Navigation Links */}
                  <div className="space-y-1 pt-1">
                    <Link
                      href={
                        session?.user?.role === "ADMIN" || session?.user?.role === "SUPER_ADMIN"
                          ? "/admin/overview"
                          : session?.user?.role === "PROVIDER"
                          ? "/provider/dashboard"
                          : "/account"
                      }
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="min-h-[44px] flex items-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 px-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <LayoutDashboard className="w-4 h-4 text-slate-400" />
                      <span>Dashboard</span>
                    </Link>

                    <Link
                      href="/account?tab=profile"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="min-h-[44px] flex items-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 px-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <User className="w-4 h-4 text-slate-400" />
                      <span>My Profile</span>
                    </Link>

                    <Link
                      href="/bookings"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="min-h-[44px] flex items-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 px-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <BookOpen className="w-4 h-4 text-slate-400" />
                      <span>My Bookings</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setIsMobileMenuOpen(false)
                        setIsWishlistOpen(true)
                      }}
                      className="w-full min-h-[44px] text-left text-sm font-semibold text-slate-700 dark:text-slate-200 px-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <Heart className="w-4 h-4 text-slate-400" />
                        <span>Wishlist</span>
                      </div>
                      {wishlistItems.length > 0 && (
                        <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400">
                          {wishlistItems.length}
                        </span>
                      )}
                    </button>

                    <Link
                      href="/dashboard/referrals"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="min-h-[44px] flex items-center gap-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 px-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Gift className="w-4 h-4 text-slate-400" />
                      <span>Refer &amp; Earn</span>
                    </Link>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full min-h-[44px] flex items-center gap-2.5 text-left text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-3 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 text-slate-400" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* Unauthenticated Mobile Actions */
                <div className="mt-2 space-y-3">
                  <Link
                    href="/become-provider"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="min-h-[44px] flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-bold rounded-xl bg-slate-50 dark:bg-slate-800 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60"
                  >
                    <Zap className="w-4 h-4 fill-current" />
                    <span>Host a Tour / Become a Partner</span>
                  </Link>

                  <div className="flex gap-2">
                    <Link
                      href="/login"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex-1 min-h-[44px] flex items-center justify-center text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/signup"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex-1 min-h-[44px] flex items-center justify-center text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm shadow-blue-500/20"
                    >
                      Sign Up
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Wishlist Slide-Over Drawer ── */}
      <WishlistDrawer />
    </>
  )
}
