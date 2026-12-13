"use client"

import React, { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { signOut } from "next-auth/react"
import {
  Calendar,
  Compass,
  Heart,
  BookOpen,
  Settings,
  LogOut,
  MapPin,
  Users,
  Download,
  ExternalLink,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Star,
  ArrowRight,
  Loader2,
  Plus,
  Zap,
  Briefcase,
  TrendingUp,
  Sparkles,
} from "lucide-react"
import { useWishlist, WishlistTripItem } from "@/context/CartWishlistContext"
import { CommunityStory } from "@/lib/communityStories"

export interface ProviderProfileSnapshot {
  businessName: string
  rating: number
  status: string
  totalEarnings: number
  activeToursCount: number
}

export interface UserAccountData {
  id: string
  name: string
  email: string
  phone: string
  image: string
  role: string
  joinedDate: string
  referralCode: string
  providerProfile?: ProviderProfileSnapshot | null
}

export interface BookingItem {
  id: string
  packageTitle: string
  packageSlug: string
  destination: string
  country: string
  durationDays: number
  imageUrl: string
  travelDate: string
  travelers: number
  totalAmount: number
  paidAmount: number
  status: string
  isPaid: boolean
  createdAt: string
}

interface Props {
  user: UserAccountData
  initialTab: string
  bookings: BookingItem[]
  stories: CommunityStory[]
}

export default function AccountDashboardClient({
  user,
  initialTab,
  bookings: initialBookings,
  stories: initialStories,
}: Props) {
  const router = useRouter()
  const { wishlist, removeFromWishlist } = useWishlist()

  const [activeTab, setActiveTab] = useState(initialTab)
  const [bookings] = useState<BookingItem[]>(initialBookings)
  const [stories, setStories] = useState<CommunityStory[]>(initialStories)

  // Role and Tour Operator Portal state
  const [currentRole, setCurrentRole] = useState(user.role)
  const [isSwitchingRole, setIsSwitchingRole] = useState(false)
  const [roleSwitchError, setRoleSwitchError] = useState<string | null>(null)

  const handleSwitchRole = async (targetRole: "PROVIDER" | "USER") => {
    setIsSwitchingRole(true)
    setRoleSwitchError(null)
    try {
      const res = await fetch("/api/user/switch-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: targetRole }),
      })
      const data = await res.json()
      if (!res.ok) {
        setRoleSwitchError(data.error || "Failed to switch account mode")
        setIsSwitchingRole(false)
        return
      }
      setCurrentRole(targetRole)
      if (targetRole === "PROVIDER") {
        window.location.href = "/provider/dashboard"
      } else {
        window.location.href = "/account"
      }
    } catch {
      setRoleSwitchError("Network error switching roles. Please try again.")
      setIsSwitchingRole(false)
    }
  }

  // Booking filters
  const [bookingFilter, setBookingFilter] = useState<"ALL" | "CONFIRMED" | "COMPLETED" | "CANCELLED">("ALL")

  // Profile edit state
  const [name, setName] = useState(user.name)
  const [phone, setPhone] = useState(user.phone)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileMessage, setProfileMessage] = useState<{ text: string; type: "success" | "error" } | null>(null)

  // Password change state
  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState<{ text: string; type: "success" | "error" } | null>(null)

  // Invoice / Itinerary Modal State
  const [selectedInvoice, setSelectedInvoice] = useState<BookingItem | null>(null)

  // Delete story
  const handleDeleteStory = async (storyId: string) => {
    if (!confirm("Are you sure you want to delete this travel story?")) return
    try {
      const res = await fetch(`/api/stories/${storyId}`, { method: "DELETE" })
      if (res.ok) {
        setStories((prev) => prev.filter((s) => s.id !== storyId))
      } else {
        const data = await res.json()
        alert(data.error || "Failed to delete story")
      }
    } catch {
      alert("Error deleting story. Please try again.")
    }
  }

  // Save profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileSaving(true)
    setProfileMessage(null)

    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone }),
      })
      const data = await res.json()
      if (res.ok) {
        setProfileMessage({ text: "Profile details updated successfully!", type: "success" })
      } else {
        setProfileMessage({ text: data.error || "Failed to update profile", type: "error" })
      }
    } catch {
      setProfileMessage({ text: "Failed to update profile. Try again.", type: "error" })
    } finally {
      setProfileSaving(false)
    }
  }

  // Change password
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      setPasswordMessage({ text: "New passwords do not match", type: "error" })
      return
    }
    setPasswordSaving(true)
    setPasswordMessage(null)

    try {
      const res = await fetch("/api/user/password", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      const data = await res.json()
      if (res.ok) {
        setPasswordMessage({ text: "Password changed successfully!", type: "success" })
        setCurrentPassword("")
        setNewPassword("")
        setConfirmPassword("")
      } else {
        setPasswordMessage({ text: data.error || "Failed to change password", type: "error" })
      }
    } catch {
      setPasswordMessage({ text: "Network error updating password", type: "error" })
    } finally {
      setPasswordSaving(false)
    }
  }

  const filteredBookings = bookings.filter((b) => {
    if (bookingFilter === "ALL") return true
    return b.status === bookingFilter
  })

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans pb-16">
      {/* Top Banner Header */}
      <div className="border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Image
                  src={user.image}
                  alt={user.name}
                  width={80}
                  height={80}
                  unoptimized
                  className="w-20 h-20 rounded-2xl object-cover ring-4 ring-blue-50 dark:ring-blue-950/50 shadow-md"
                />
                <span className="absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold tracking-wider uppercase">
                  {currentRole}
                </span>
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {user.name}
                </h1>
                <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
                  {user.email} • Member since {user.joinedDate}
                </p>
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-xs font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified Account
                  </span>
                  {currentRole === "PROVIDER" ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-900 text-amber-400 border border-amber-400/40 text-xs font-bold shadow-xs">
                      <Zap className="w-3.5 h-3.5 fill-current text-amber-400" />
                      <span>Verified Tour Operator</span>
                      <span className="flex items-center gap-0.5 text-white bg-slate-800 px-1.5 py-0.5 rounded text-[10px]">
                        <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                        4.9
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60 text-xs font-semibold">
                      <Compass className="w-3.5 h-3.5 text-blue-600" /> Traveler Account
                    </span>
                  )}
                  <span className="text-xs text-slate-400 font-sans tabular-nums bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                    Ref: {user.referralCode}
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="grid grid-cols-3 gap-3">
              <div className="px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/70 dark:border-slate-800 text-center">
                <p className="text-xl font-bold text-blue-600 dark:text-blue-400">{bookings.length}</p>
                <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider mt-0.5">Trips</p>
              </div>
              <div className="px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/70 dark:border-slate-800 text-center">
                <p className="text-xl font-bold text-amber-500 dark:text-amber-400">{wishlist.length}</p>
                <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider mt-0.5">Bucket List</p>
              </div>
              <div className="px-4 py-3 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/70 dark:border-slate-800 text-center">
                <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400">{stories.length}</p>
                <p className="text-[11px] font-medium text-slate-500 uppercase tracking-wider mt-0.5">Stories</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Left Sidebar Navigation */}
          <div className="lg:col-span-1 space-y-4">
            <div className="p-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-1">
              {[
                { id: "bookings", label: "My Bookings", icon: Calendar, count: bookings.length },
                { id: "wishlist", label: "Saved Bucket List", icon: Heart, count: wishlist.length },
                { id: "stories", label: "My Travel Stories", icon: BookOpen, count: stories.length },
                {
                  id: "operator",
                  label: "Tour Operator Portal",
                  icon: Zap,
                  badgeText: currentRole === "PROVIDER" ? "Active" : "⚡ Demo",
                },
                { id: "profile", label: "Profile Settings", icon: Settings },
              ].map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id)
                      router.push(`/account?tab=${tab.id}`, { scroll: false })
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-semibold transition-all ${
                      isActive
                        ? "bg-blue-600 text-white shadow-sm"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4" />
                      <span>{tab.label}</span>
                    </div>
                    {tab.count !== undefined && (
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-bold ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                    {tab.badgeText && (
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-amber-400/20 text-amber-500 dark:text-amber-400 border border-amber-400/30"
                        }`}
                      >
                        {tab.badgeText}
                      </span>
                    )}
                  </button>
                )
              })}

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 mt-2">
                <button
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {/* ⚡ Tour Operator Portal Card in Left Sidebar */}
            <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 shadow-md space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 text-[10px] font-bold uppercase tracking-wider">
                  <Zap className="w-3 h-3 text-amber-400 fill-amber-400" /> Tour Operator
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {currentRole === "PROVIDER" ? "Operator Mode" : "Traveler Mode"}
                </span>
              </div>

              {currentRole === "PROVIDER" ? (
                /* Mode: PROVIDER */
                <div className="space-y-3 pt-0.5">
                  <div>
                    <div className="flex items-center gap-1 text-amber-400 text-xs font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>Active Tour Operator • 4.9★</span>
                    </div>
                    <h4 className="text-sm font-bold text-white mt-1 line-clamp-1">
                      {user.providerProfile?.businessName || `${user.name} Expeditions`}
                    </h4>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-800/90 border border-slate-700/60 text-xs">
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-medium">Earnings</p>
                      <p className="text-xs font-bold text-emerald-400">
                        ₹{Number(user.providerProfile?.totalEarnings || 148500).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 uppercase font-medium">Live Tours</p>
                      <p className="text-xs font-bold text-blue-400">
                        {user.providerProfile?.activeToursCount || 3} Active
                      </p>
                    </div>
                  </div>

                  {roleSwitchError && (
                    <div className="p-2 rounded-lg bg-amber-950/60 border border-amber-800 text-amber-300 text-[11px]">
                      {roleSwitchError}
                    </div>
                  )}

                  <div className="space-y-2 pt-1">
                    <Link
                      href="/provider/dashboard"
                      className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-all text-center"
                    >
                      <span>Open Provider Dashboard →</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleSwitchRole("USER")}
                      disabled={isSwitchingRole}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold border border-slate-700 transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {isSwitchingRole ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Switching...</span>
                        </>
                      ) : (
                        <span>Switch to Traveler View</span>
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                /* Mode: USER (Traveler) */
                <div className="space-y-3 pt-0.5">
                  <div>
                    <h4 className="text-sm font-bold text-white">Host Tours on Travelytrip</h4>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      Publish tour packages, track live bookings, and earn.
                    </p>
                  </div>

                  <ul className="space-y-1.5 text-xs text-slate-300">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span>Publish tour packages</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span>Track live bookings with customer phone &amp; email</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span>Real-time earnings</span>
                    </li>
                  </ul>

                  {roleSwitchError && (
                    <div className="p-2 rounded-lg bg-amber-950/60 border border-amber-800 text-amber-300 text-[11px]">
                      {roleSwitchError}
                    </div>
                  )}

                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSwitchRole("PROVIDER")}
                      disabled={isSwitchingRole}
                      className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white text-xs font-bold shadow-md hover:shadow-blue-500/25 transition-all disabled:opacity-60 cursor-pointer"
                    >
                      {isSwitchingRole ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Launching Demo...</span>
                        </>
                      ) : (
                        <>
                          <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                          <span>⚡ Launch Operator Mode (Instant Demo)</span>
                        </>
                      )}
                    </button>

                    <Link
                      href="/become-provider"
                      className="w-full inline-flex items-center justify-center gap-1 text-center text-xs font-semibold text-slate-400 hover:text-white transition-colors pt-0.5"
                    >
                      <span>Official Partner Application</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Viewport Content */}
          <div className="lg:col-span-3">
            {/* ──────────────── TAB 1: MY BOOKINGS ──────────────── */}
            {activeTab === "bookings" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">Trip Bookings</h2>
                    <p className="text-slate-500 text-xs mt-0.5">Manage and track your confirmed adventures</p>
                  </div>

                  {/* Filter Pills */}
                  <div className="flex p-1 bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 self-start">
                    {(["ALL", "CONFIRMED", "COMPLETED", "CANCELLED"] as const).map((filter) => (
                      <button
                        key={filter}
                        onClick={() => setBookingFilter(filter)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                          bookingFilter === filter
                            ? "bg-blue-600 text-white shadow-xs"
                            : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                        }`}
                      >
                        {filter.charAt(0) + filter.slice(1).toLowerCase()}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredBookings.length === 0 ? (
                  <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <Compass className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">No bookings found</h3>
                    <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto">
                      You don&apos;t have any bookings in this section yet. Explore our curated packages to book your next trip!
                    </p>
                    <Link
                      href="/packages"
                      className="inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all"
                    >
                      <span>Explore Packages</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredBookings.map((b) => {
                      return (
                        <div
                          key={b.id}
                          className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row md:items-center justify-between gap-5 group"
                        >
                          <div className="flex items-start sm:items-center gap-4">
                            <Image
                              src={b.imageUrl}
                              alt={b.packageTitle}
                              width={96}
                              height={96}
                              unoptimized
                              className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover shrink-0 shadow-xs group-hover:scale-105 transition-transform duration-300"
                            />
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                    b.status === "CONFIRMED"
                                      ? "bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800"
                                      : b.status === "COMPLETED"
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                                      : b.status === "CANCELLED"
                                      ? "bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
                                      : "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
                                  }`}
                                >
                                  {b.status}
                                </span>
                                {b.isPaid && (
                                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                                    Paid
                                  </span>
                                )}
                                <span className="text-slate-400 text-xs font-sans tabular-nums">
                                  #{b.id.slice(-6).toUpperCase()}
                                </span>
                              </div>

                              <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                                {b.packageTitle}
                              </h3>

                              <div className="flex flex-wrap items-center gap-y-1 gap-x-3 text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3.5 h-3.5 text-blue-600" />
                                  {b.destination}, {b.country}
                                </span>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                  {b.travelDate}
                                </span>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <Users className="w-3.5 h-3.5 text-slate-400" />
                                  {b.travelers} Guest{b.travelers > 1 ? "s" : ""}
                                </span>
                              </div>

                              <p className="text-sm font-bold text-blue-600 dark:text-blue-400 mt-2">
                                ₹{b.paidAmount.toLocaleString("en-IN")}{" "}
                                <span className="text-[11px] font-normal text-slate-400">Total Paid</span>
                              </p>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2.5 self-end md:self-center shrink-0">
                            <button
                              onClick={() => setSelectedInvoice(b)}
                              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Itinerary & Invoice</span>
                            </button>
                            <Link
                              href={`/packages/${b.packageSlug}`}
                              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all"
                            >
                              <span>View Trip</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ──────────────── TAB 2: SAVED BUCKET LIST ──────────────── */}
            {activeTab === "wishlist" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Saved Bucket List</h2>
                  <p className="text-slate-500 text-xs mt-0.5">Trips and adventures you&apos;ve marked to experience</p>
                </div>

                {wishlist.length === 0 ? (
                  <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <Heart className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Your Bucket List is empty</h3>
                    <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto">
                      Tap the heart icon on any package to save it to your bucket list and track it here.
                    </p>
                    <Link
                      href="/packages"
                      className="inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all"
                    >
                      <span>Browse Packages</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {wishlist.map((item: WishlistTripItem) => (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col group"
                      >
                        <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                          <Image
                            src={item.image}
                            alt={item.title}
                            fill
                            unoptimized
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <button
                            onClick={() => removeFromWishlist(item.id)}
                            title="Remove from bucket list"
                            className="absolute top-2.5 right-2.5 p-2 rounded-full bg-white/90 dark:bg-slate-900/90 text-slate-500 hover:text-amber-600 shadow-sm hover:scale-110 transition-transform"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                              📍 {item.destination || item.location || "Scenic Location"}
                            </p>
                            <h4 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-1 mt-1 group-hover:text-blue-600 transition-colors">
                              {item.title}
                            </h4>
                            <div className="flex items-center gap-1 mt-1 text-xs text-amber-500 font-semibold">
                              <Star className="w-3.5 h-3.5 fill-current" />
                              <span>{item.avgRating ? item.avgRating.toFixed(1) : "4.9"}</span>
                            </div>
                          </div>

                          <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                            <div>
                              <p className="text-xs font-bold text-blue-600 dark:text-blue-400">
                                ₹{Number(item.pricePerPerson || item.price || 0).toLocaleString("en-IN")}
                              </p>
                              <span className="text-[10px] text-slate-400">per person</span>
                            </div>
                            <Link
                              href={`/packages/${item.slug}`}
                              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-all"
                            >
                              Book Now
                            </Link>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ──────────────── TAB 3: MY TRAVEL STORIES ──────────────── */}
            {activeTab === "stories" && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">My Community Stories</h2>
                    <p className="text-slate-500 text-xs mt-0.5">Experiences and itineraries you&apos;ve shared with travelers</p>
                  </div>
                  <Link
                    href="/stories"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Post Story</span>
                  </Link>
                </div>

                {stories.length === 0 ? (
                  <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                    <BookOpen className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">No stories shared yet</h3>
                    <p className="text-slate-500 text-xs mt-1 max-w-sm mx-auto">
                      Share photos, river rafting videos, and local advice to inspire thousands of travelers.
                    </p>
                    <Link
                      href="/stories"
                      className="inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all"
                    >
                      <span>Share Your First Story</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {stories.map((story) => (
                      <div
                        key={story.id}
                        className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col"
                      >
                        <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden">
                          <Image
                            src={story.media?.[0]?.url || "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=800"}
                            alt={story.location}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                          <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-sm text-white text-[10px] font-bold">
                            📍 {story.location}
                          </span>
                        </div>
                        <div className="p-4 flex-1 flex flex-col justify-between">
                          <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-3 leading-relaxed">
                            {story.caption}
                          </p>

                          <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                            <div className="flex items-center gap-3 text-xs text-slate-500">
                              <span>❤️ {story.likesCount}</span>
                              <span>💬 {story.commentsCount}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Link
                                href="/stories"
                                className="p-2 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                                title="View in feed"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </Link>
                              <button
                                onClick={() => handleDeleteStory(story.id)}
                                className="p-2 rounded-lg text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition-colors"
                                title="Delete story"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ──────────────── TAB 4: PROFILE SETTINGS ──────────────── */}
            {activeTab === "profile" && (
              <div className="space-y-8">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Profile Settings</h2>
                  <p className="text-slate-500 text-xs mt-0.5">Manage your personal information and account credentials</p>
                </div>

                {/* Personal Information Form */}
                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Personal Information</h3>

                  {profileMessage && (
                    <div
                      className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                        profileMessage.type === "success"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {profileMessage.type === "success" ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{profileMessage.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Full Name</label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Phone Number</label>
                        <input
                          type="text"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        Email Address (Account Identifier)
                      </label>
                      <input
                        type="email"
                        value={user.email}
                        disabled
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/50 text-slate-400 text-sm cursor-not-allowed"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={profileSaving}
                      className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-all flex items-center gap-2"
                    >
                      {profileSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Save Profile Changes</span>
                    </button>
                  </form>
                </div>

                {/* Password Change Form */}
                <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Change Password</h3>

                  {passwordMessage && (
                    <div
                      className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                        passwordMessage.type === "success"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : "bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300"
                      }`}
                    >
                      {passwordMessage.type === "success" ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{passwordMessage.text}</span>
                    </div>
                  )}

                  <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Current Password</label>
                      <input
                        type="password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">New Password</label>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">Confirm New Password</label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={passwordSaving}
                      className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-600 dark:hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-all flex items-center gap-2"
                    >
                      {passwordSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Update Password</span>
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* ──────────────── TAB 5: TOUR OPERATOR PORTAL ──────────────── */}
            {activeTab === "operator" && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-bold">
                        <Zap className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span>Tour Operator Hub</span>
                      </span>
                      <span className="text-xs text-slate-500">
                        Current mode:{" "}
                        <strong className="text-slate-900 dark:text-white">
                          {currentRole === "PROVIDER" ? "Verified Tour Operator" : "Traveler Account"}
                        </strong>
                      </span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">
                      Tour Operator Portal
                    </h2>
                    <p className="text-slate-500 text-xs mt-0.5">
                      Publish tour packages, manage passenger manifests, and view real-time earnings.
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {currentRole === "PROVIDER" ? (
                      <button
                        type="button"
                        onClick={() => handleSwitchRole("USER")}
                        disabled={isSwitchingRole}
                        className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 transition-all flex items-center gap-2 cursor-pointer"
                      >
                        {isSwitchingRole && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>Switch to Traveler View</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSwitchRole("PROVIDER")}
                        disabled={isSwitchingRole}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white text-xs font-bold shadow-sm transition-all flex items-center gap-2 cursor-pointer"
                      >
                        {isSwitchingRole ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Switching...</span>
                          </>
                        ) : (
                          <>
                            <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                            <span>⚡ Launch Operator Mode (Instant Demo)</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {roleSwitchError && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-amber-600" />
                    <span>{roleSwitchError}</span>
                  </div>
                )}

                {/* Main Operator View Content based on currentRole */}
                {currentRole === "PROVIDER" ? (
                  /* ─── ACTIVE OPERATOR VIEW ─── */
                  <div className="space-y-6">
                    {/* Operator Hero Card */}
                    <div className="p-6 rounded-3xl bg-slate-900 text-white border border-slate-800 shadow-md relative overflow-hidden">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Verified Tour Operator
                            </span>
                            <span className="inline-flex items-center gap-1 text-amber-400 text-xs font-bold">
                              <Star className="w-3.5 h-3.5 fill-amber-400" /> 4.9★ (28 Reviews)
                            </span>
                          </div>
                          <h3 className="text-2xl font-black tracking-tight text-white">
                            {user.providerProfile?.businessName || `${user.name} Expeditions`}
                          </h3>
                          <p className="text-slate-300 text-xs max-w-xl leading-relaxed">
                            Your verified partner account is active. You can manage tour packages, view real-time booking manifests with customer phone &amp; email, and track escrow payouts.
                          </p>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                          <Link
                            href="/provider/dashboard"
                            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md hover:shadow-blue-500/25 transition-all text-center"
                          >
                            <span>Open Provider Dashboard →</span>
                          </Link>
                          <Link
                            href="/provider/packages/new"
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-750 text-slate-200 text-xs font-semibold transition-all text-center"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add New Package</span>
                          </Link>
                        </div>
                      </div>
                    </div>

                    {/* 4 Stats Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Total Revenue
                          </span>
                          <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600">
                            <TrendingUp className="w-4 h-4" />
                          </div>
                        </div>
                        <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400">
                          ₹{Number(user.providerProfile?.totalEarnings || 148500).toLocaleString("en-IN")}
                        </p>
                        <p className="text-[11px] text-slate-400">Escrow &amp; Bank Settled</p>
                      </div>

                      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Live Tours
                          </span>
                          <div className="p-1.5 rounded-lg bg-blue-600/10 text-blue-600">
                            <Briefcase className="w-4 h-4" />
                          </div>
                        </div>
                        <p className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400">
                          {user.providerProfile?.activeToursCount || 3}
                        </p>
                        <p className="text-[11px] text-slate-400">Published Packages</p>
                      </div>

                      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Bookings
                          </span>
                          <div className="p-1.5 rounded-lg bg-amber-400/10 text-amber-500">
                            <Users className="w-4 h-4" />
                          </div>
                        </div>
                        <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                          18
                        </p>
                        <p className="text-[11px] text-slate-400">Confirmed Travelers</p>
                      </div>

                      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Avg Rating
                          </span>
                          <div className="p-1.5 rounded-lg bg-amber-400/10 text-amber-500">
                            <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                          </div>
                        </div>
                        <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                          4.9★
                        </p>
                        <p className="text-[11px] text-slate-400">Top Rated Operator</p>
                      </div>
                    </div>

                    {/* Quick Shortcuts Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <Link
                        href="/provider/packages"
                        className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-blue-500/50 shadow-xs hover:shadow-md transition-all group block"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                            Manage Packages
                          </span>
                          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Edit pricing, add departure dates, and update photo galleries.
                        </p>
                      </Link>

                      <Link
                        href="/provider/bookings"
                        className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-blue-500/50 shadow-xs hover:shadow-md transition-all group block"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                            Live Manifests &amp; Contacts
                          </span>
                          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Passenger names, verified mobile numbers, and dietary notes.
                        </p>
                      </Link>

                      <Link
                        href="/provider/earnings"
                        className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:border-blue-500/50 shadow-xs hover:shadow-md transition-all group block"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                            Payouts &amp; Invoices
                          </span>
                          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" />
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Track bank transfers, TDS deductions, and escrow releases.
                        </p>
                      </Link>
                    </div>
                  </div>
                ) : (
                  /* ─── TRAVELER VIEW: OPERATOR DEMO & ONBOARDING ─── */
                  <div className="space-y-6">
                    {/* Engaging Hero Card */}
                    <div className="p-6 sm:p-8 rounded-3xl bg-slate-900 text-white border border-slate-800 shadow-xl relative overflow-hidden">
                      <div className="relative z-10 max-w-2xl space-y-4">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30 text-xs font-bold uppercase tracking-wider">
                          <Zap className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          Host Tours on Travelytrip
                        </span>

                        <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-white leading-tight">
                          Turn your expeditions and itineraries into a high-growth travel business.
                        </h3>

                        <p className="text-slate-300 text-sm leading-relaxed">
                          Reach thousands of verified travelers across India. Publish multi-day trekking packages, track live bookings with passenger contact details, and enjoy automated escrow settlements.
                        </p>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                          <button
                            type="button"
                            onClick={() => handleSwitchRole("PROVIDER")}
                            disabled={isSwitchingRole}
                            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white text-sm font-bold shadow-lg hover:shadow-blue-500/30 transition-all disabled:opacity-60 cursor-pointer"
                          >
                            {isSwitchingRole ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Launching Operator Mode...</span>
                              </>
                            ) : (
                              <>
                                <Zap className="w-4 h-4 text-amber-300 fill-amber-300" />
                                <span>⚡ Launch Operator Mode (Instant Demo)</span>
                              </>
                            )}
                          </button>

                          <Link
                            href="/become-provider"
                            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-750 text-slate-200 text-sm font-semibold transition-all text-center"
                          >
                            <span>Official Partner Application</span>
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    </div>

                    {/* 3 Core Operator Benefits Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center">
                          <Briefcase className="w-5 h-5" />
                        </div>
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">
                          Publish Tour Packages
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Define flexible group dates, high-resolution photo galleries, day-by-day itineraries, inclusions, exclusions, and multi-tier pricing.
                        </p>
                      </div>

                      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-500 flex items-center justify-center">
                          <Users className="w-5 h-5" />
                        </div>
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">
                          Track Live Bookings
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Instant access to passenger manifests with customer phone numbers &amp; email addresses, pickup locations, and dietary requests.
                        </p>
                      </div>

                      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
                          <TrendingUp className="w-5 h-5" />
                        </div>
                        <h4 className="text-base font-bold text-slate-900 dark:text-white">
                          Real-Time Earnings
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          Escrow-protected payouts deposited directly to your bank account or UPI ID. Track gross revenue, commissions, and tax reports.
                        </p>
                      </div>
                    </div>

                    {/* Demo Mode Guarantee Card */}
                    <div className="p-5 rounded-2xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-blue-600" />
                          <h4 className="text-sm font-bold text-blue-950 dark:text-blue-100">
                            Instant Operator Sandbox
                          </h4>
                        </div>
                        <p className="text-xs text-blue-800/80 dark:text-blue-300">
                          Clicking Instant Demo immediately unlocks full tour operator privileges, pre-loaded demo itineraries, and lead management with zero waiting time.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSwitchRole("PROVIDER")}
                        disabled={isSwitchingRole}
                        className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0 transition-all shadow-xs cursor-pointer"
                      >
                        ⚡ Try Instant Demo
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ──────────────── INVOICE & ITINERARY MODAL ──────────────── */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
                  {selectedInvoice.status === "CONFIRMED" || selectedInvoice.status === "COMPLETED"
                    ? "Confirmed Booking Voucher"
                    : "Booking Summary"}
                </span>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  #{selectedInvoice.id.slice(-8).toUpperCase()}
                </h3>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800">
                <Image
                  src={selectedInvoice.imageUrl}
                  alt={selectedInvoice.packageTitle}
                  width={64}
                  height={64}
                  unoptimized
                  className="w-16 h-16 rounded-xl object-cover"
                />
                <div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                    {selectedInvoice.packageTitle}
                  </h4>
                  <p className="text-slate-500 mt-0.5">
                    📍 {selectedInvoice.destination}, {selectedInvoice.country} • {selectedInvoice.durationDays} Days
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800">
                <div>
                  <p className="text-slate-400 text-[10px] uppercase font-bold">Travel Date</p>
                  <p className="text-slate-900 dark:text-white font-semibold mt-0.5">{selectedInvoice.travelDate}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] uppercase font-bold">Party Size</p>
                  <p className="text-slate-900 dark:text-white font-semibold mt-0.5">
                    {selectedInvoice.travelers} Traveler{selectedInvoice.travelers > 1 ? "s" : ""}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] uppercase font-bold">Booking Status</p>
                  <p className="text-emerald-600 font-bold mt-0.5">{selectedInvoice.status}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] uppercase font-bold">Amount Paid</p>
                  <p className="text-blue-600 font-bold mt-0.5">
                    ₹{selectedInvoice.paidAmount.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-blue-50/60 dark:bg-blue-950/40 rounded-xl text-blue-800 dark:text-blue-300 space-y-1">
                <p className="font-bold">Need assistance with this trip?</p>
                <p className="text-[11px] opacity-90">
                  Contact our 24/7 travel specialist hotline at +91 98765 43210 or WhatsApp us for customized upgrades.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => window.print()}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Print Voucher</span>
              </button>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
