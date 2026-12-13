"use client"

import React, { useState, useMemo, useEffect, useRef } from "react"
import Link from "next/link"
import {
  Check,
  CheckCircle2,
  Clock,
  Sparkles,
  Star,
  Eye,
  MoreVertical,
  AlertTriangle,
  AlertCircle,
  Download,
  RotateCcw,
  Edit3,
  Trash2,
  ExternalLink,
  ShieldCheck,
  ShieldAlert,
  Users,
  MapPin,
  Calendar,
  X,
  Search,
  ChevronDown,
  Layers,
  Send,
  CheckSquare,
  Square,
  MessageSquare,
  ThumbsUp,
} from "lucide-react"

// ─────────────────────────────────────────────────────────────────────────────
// DATA TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface ModerationItineraryDay {
  day: number
  title: string
  description: string
  meals?: string[]
  activities?: string[]
}

export interface ModerationAuditWarning {
  id: string
  type: "spelling" | "price" | "image" | "compliance"
  severity: "warning" | "info" | "success"
  title: string
  message: string
}

export interface ModerationPackageItem {
  id: string
  title: string
  slug: string
  destination: string
  category: "Adventure" | "Heritage" | "Spiritual" | "Beach" | "Luxury" | "Wildlife" | "Honeymoon" | string
  durationDays: number
  durationNights: number
  pricePerPerson: number
  providerId?: string
  providerName: string
  providerVerified: boolean
  commissionRate: number // e.g. 15 for 15%
  isActive: boolean
  moderationStatus: "APPROVED" | "PENDING_REVIEW" | "CHANGES_REQUESTED" | "SUSPENDED" | "DRAFT"
  moderationNotes?: string | null
  qualityScore: number // e.g. 68 or 94
  qualityFlags: string[] // e.g. ["Typo detected"]
  auditWarnings: ModerationAuditWarning[]
  images: string[]
  viewsCount: number
  cvrRate: number // e.g. 1.8 for 1.8%
  isFeatured: boolean
  promoTag: "None" | "10% Weekend Deal" | "Honeymoon Special" | "Early Bird 15%" | "Flash Sale"
  submittedAt: string // e.g. "Submitted 2h ago"
  submittedDate: string // ISO date or formatted
  itinerary: ModerationItineraryDay[]
  inclusions: string[]
  exclusions: string[]
}

export interface ModerationStoryItem {
  id: string
  authorName: string
  authorAvatar?: string
  userBadge: "Verified Traveler" | "Local Guide"
  location: string
  caption: string
  imageUrl: string
  likesCount: number
  commentsCount: number
  savedCount: number
  createdAt: string
  isFlagged: boolean
  flagReason?: string
  isApproved: boolean
}

export interface ModerationUserItem {
  id: string
  providerId?: string
  name: string
  email: string
  avatar?: string
  role: "USER" | "PROVIDER" | "ADMIN"
  joinedDate: string
  status: "Active" | "Verified" | "Suspended"
  packagesCount?: number
  commissionRate?: number
}

// ─────────────────────────────────────────────────────────────────────────────
// NORMALIZERS FOR SERVER DB PROPS
// ─────────────────────────────────────────────────────────────────────────────

const FALLBACK_PKG_IMAGE =
  "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80"

function normalizeModerationStatus(
  rawStatus: unknown,
  isActive: boolean
): ModerationPackageItem["moderationStatus"] {
  const s = typeof rawStatus === "string" ? rawStatus.toUpperCase() : ""
  if (s === "APPROVED") return "APPROVED"
  if (s === "CHANGES_REQUESTED") return "CHANGES_REQUESTED"
  if (s === "SUSPENDED" || s === "REJECTED") return "SUSPENDED"
  if (s === "DRAFT") return "DRAFT"
  if (s === "PENDING_REVIEW" || s === "PENDING") return "PENDING_REVIEW"
  return isActive ? "APPROVED" : "PENDING_REVIEW"
}

function normalizePackage(raw: unknown): ModerationPackageItem {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>
  const isActive = Boolean(r.isActive)
  const durationDays = typeof r.durationDays === "number" && r.durationDays > 0 ? r.durationDays : 3
  const durationNights =
    typeof r.durationNights === "number" && r.durationNights >= 0
      ? r.durationNights
      : Math.max(0, durationDays - 1)
  const images = Array.isArray(r.images)
    ? r.images.filter((x): x is string => typeof x === "string" && x.trim().length > 0)
    : []

  return {
    id: String(r.id ?? ""),
    title: String(r.title ?? "Untitled Package"),
    slug: String(r.slug ?? r.id ?? ""),
    destination: String(r.destination ?? "India"),
    category: String(r.category ?? "Adventure"),
    durationDays,
    durationNights,
    pricePerPerson: Number(r.pricePerPerson ?? 0),
    providerId: typeof r.providerId === "string" ? r.providerId : undefined,
    providerName: String(r.providerName ?? "Verified Travel Partner"),
    providerVerified: r.providerVerified !== undefined ? Boolean(r.providerVerified) : true,
    commissionRate: typeof r.commissionRate === "number" ? r.commissionRate : 15,
    isActive,
    moderationStatus: normalizeModerationStatus(r.moderationStatus, isActive),
    moderationNotes: typeof r.moderationNotes === "string" ? r.moderationNotes : null,
    qualityScore: typeof r.qualityScore === "number" ? r.qualityScore : 90,
    qualityFlags: Array.isArray(r.qualityFlags)
      ? r.qualityFlags.filter((x): x is string => typeof x === "string")
      : [],
    auditWarnings: Array.isArray(r.auditWarnings)
      ? (r.auditWarnings as ModerationAuditWarning[])
      : [],
    images,
    viewsCount: typeof r.viewsCount === "number" ? r.viewsCount : 0,
    cvrRate: typeof r.cvrRate === "number" ? r.cvrRate : 0,
    isFeatured: Boolean(r.isFeatured),
    promoTag:
      typeof r.promoTag === "string"
        ? (r.promoTag as ModerationPackageItem["promoTag"])
        : "None",
    submittedAt: typeof r.submittedAt === "string" ? r.submittedAt : "Synced",
    submittedDate:
      typeof r.submittedDate === "string" ? r.submittedDate : new Date(0).toISOString(),
    itinerary: Array.isArray(r.itinerary)
      ? (r.itinerary as ModerationItineraryDay[])
      : [],
    inclusions: Array.isArray(r.inclusions)
      ? r.inclusions.filter((x): x is string => typeof x === "string")
      : [],
    exclusions: Array.isArray(r.exclusions)
      ? r.exclusions.filter((x): x is string => typeof x === "string")
      : [],
  }
}

function normalizeStory(raw: unknown): ModerationStoryItem {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>
  return {
    id: String(r.id ?? ""),
    authorName: String(r.authorName ?? r.userName ?? "Traveler"),
    authorAvatar: typeof r.authorAvatar === "string" ? r.authorAvatar : undefined,
    userBadge: r.userBadge === "Local Guide" ? "Local Guide" : "Verified Traveler",
    location: String(r.location ?? "India"),
    caption: String(r.caption ?? ""),
    imageUrl: typeof r.imageUrl === "string" && r.imageUrl ? r.imageUrl : FALLBACK_PKG_IMAGE,
    likesCount: Number(r.likesCount ?? 0),
    commentsCount: Number(r.commentsCount ?? 0),
    savedCount: Number(r.savedCount ?? 0),
    createdAt: typeof r.createdAt === "string" ? r.createdAt : "",
    isFlagged: Boolean(r.isFlagged),
    flagReason: typeof r.flagReason === "string" ? r.flagReason : undefined,
    isApproved: r.isApproved !== undefined ? Boolean(r.isApproved) : !r.isFlagged,
  }
}

function normalizeUser(raw: unknown): ModerationUserItem {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>
  const rawRole = String(r.role ?? "USER").toUpperCase()
  const role: ModerationUserItem["role"] =
    rawRole === "ADMIN" || rawRole === "SUPER_ADMIN"
      ? "ADMIN"
      : rawRole === "PROVIDER"
      ? "PROVIDER"
      : "USER"
  const rawStatus = String(r.status ?? "Active")
  const status: ModerationUserItem["status"] =
    rawStatus === "Verified"
      ? "Verified"
      : rawStatus === "Suspended"
      ? "Suspended"
      : "Active"

  return {
    id: String(r.id ?? ""),
    providerId: typeof r.providerId === "string" ? r.providerId : undefined,
    name: String(r.name ?? "Traveler"),
    email: String(r.email ?? ""),
    avatar: typeof r.avatar === "string" ? r.avatar : undefined,
    role,
    joinedDate: String(r.joinedDate ?? ""),
    status,
    packagesCount: typeof r.packagesCount === "number" ? r.packagesCount : undefined,
    commissionRate: typeof r.commissionRate === "number" ? r.commissionRate : undefined,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PROPS INTERFACE
// ─────────────────────────────────────────────────────────────────────────────

export interface AdminModerationWorkspaceProps {
  initialPackages?: unknown[]
  initialStories?: unknown[]
  initialUsers?: unknown[]
  initialQuery?: string
  className?: string
}

interface ToastMessage {
  id: string
  title: string
  message: string
  type: "success" | "warning" | "info"
  undoAction?: () => void
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN ADMIN MODERATION WORKSPACE
// ─────────────────────────────────────────────────────────────────────────────

export function AdminModerationWorkspace({
  initialPackages,
  initialStories,
  initialUsers,
  initialQuery = "",
  className = "",
}: AdminModerationWorkspaceProps) {
  // ── 1. Core State ──
  const [activeTab, setActiveTab] = useState<"pending" | "published" | "stories" | "users">("pending")
  const [showAllPackagesToggle, setShowAllPackagesToggle] = useState<boolean>(false)

  // Initialize directly from server DB props (fallback to [] if undefined)
  const [packages, setPackages] = useState<ModerationPackageItem[]>(() =>
    Array.isArray(initialPackages) ? initialPackages.map(normalizePackage) : []
  )
  const [stories, setStories] = useState<ModerationStoryItem[]>(() =>
    Array.isArray(initialStories) ? initialStories.map(normalizeStory) : []
  )
  const [users, setUsers] = useState<ModerationUserItem[]>(() =>
    Array.isArray(initialUsers) ? initialUsers.map(normalizeUser) : []
  )
  const [prevInitPkgs, setPrevInitPkgs] = useState(initialPackages)
  const [prevInitStories, setPrevInitStories] = useState(initialStories)
  const [prevInitUsers, setPrevInitUsers] = useState(initialUsers)

  if (initialPackages !== prevInitPkgs) {
    setPrevInitPkgs(initialPackages)
    setPackages(Array.isArray(initialPackages) ? initialPackages.map(normalizePackage) : [])
  }
  if (initialStories !== prevInitStories) {
    setPrevInitStories(initialStories)
    setStories(Array.isArray(initialStories) ? initialStories.map(normalizeStory) : [])
  }
  if (initialUsers !== prevInitUsers) {
    setPrevInitUsers(initialUsers)
    setUsers(Array.isArray(initialUsers) ? initialUsers.map(normalizeUser) : [])
  }

  // ── 2. Toolbar & Filtering State ──
  const [searchQuery, setSearchQuery] = useState(initialQuery)
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL")
  const [qualityFilter, setQualityFilter] = useState<"ALL" | "NEEDS_FIX" | "OPTIMAL">("ALL")
  const [sortBy, setSortBy] = useState<"newest" | "price_high" | "price_low" | "cvr" | "quality">("newest")

  // ── 3. Selection & Bulk Action State ──
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  // ── 4. Slide-Over Review Drawer State ──
  const [reviewDrawerPackage, setReviewDrawerPackage] = useState<ModerationPackageItem | null>(null)
  const [drawerActiveImageIndex, setDrawerActiveImageIndex] = useState(0)
  const [quickEditTitle, setQuickEditTitle] = useState("")
  const [quickEditPrice, setQuickEditPrice] = useState<number>(0)
  const [isQuickEditing, setIsQuickEditing] = useState(false)

  // ── 5. Request Changes Modal State ──
  const [requestChangesModalOpen, setRequestChangesModalOpen] = useState(false)
  const [requestChangesTarget, setRequestChangesTarget] = useState<ModerationPackageItem | null>(null)
  const [presetReasons, setPresetReasons] = useState({
    spelling: true,
    photos: false,
    itinerary: false,
    pricing: false,
  })
  const [customOperatorMessage, setCustomOperatorMessage] = useState("")

  // ── 6. Story Preview Modal State ──
  const [storyPreview, setStoryPreview] = useState<ModerationStoryItem | null>(null)

  // ── 7. Toast & 5-Second Undo State ──
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [undoRemaining, setUndoRemaining] = useState<number>(5)
  const toastCounterRef = useRef(0)
  const activeUndoToast = toasts.find((t) => t.undoAction)
  const activeUndoId = activeUndoToast?.id

  // ── 8. More Menu Dropdown Tracker ──
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  // Auto-dismiss toasts & manage 5s countdown
  useEffect(() => {
    if (!activeUndoId) return

    const interval = setInterval(() => {
      setUndoRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    const timer = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== activeUndoId))
    }, 5200)

    return () => {
      clearInterval(interval)
      clearTimeout(timer)
    }
  }, [activeUndoId])

  const showToast = (
    title: string,
    message: string,
    type: "success" | "warning" | "info" = "success",
    undoAction?: () => void
  ) => {
    toastCounterRef.current += 1
    const id = `toast-${toastCounterRef.current}`
    if (undoAction) {
      setUndoRemaining(5)
    }
    const newToast: ToastMessage = { id, title, message, type, undoAction }
    setToasts((prev) => [newToast, ...prev.slice(0, 2)])

    if (!undoAction) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 4000)
    }
  }

  // ── 9. Filtered Packages Computation ──
  const pendingCount = useMemo(() => packages.filter((p) => !p.isActive).length, [packages])
  const publishedCount = useMemo(() => packages.filter((p) => p.isActive).length, [packages])
  const storiesCount = useMemo(() => stories.length, [stories])
  const usersCount = useMemo(() => users.length, [users])

  const filteredPackages = useMemo(() => {
    let result = [...packages]

    // Tab level strict filtering
    if (activeTab === "pending") {
      if (!showAllPackagesToggle) {
        result = result.filter((p) => !p.isActive)
      }
      // If showAllPackagesToggle is true, shows all 21 packages
    } else if (activeTab === "published") {
      result = result.filter((p) => p.isActive)
    }

    // Live search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.destination.toLowerCase().includes(q) ||
          p.providerName.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      )
    }

    // Category filter
    if (categoryFilter !== "ALL") {
      result = result.filter((p) => p.category.toLowerCase() === categoryFilter.toLowerCase())
    }

    // Quality Score filter
    if (qualityFilter === "NEEDS_FIX") {
      result = result.filter((p) => p.qualityScore < 80)
    } else if (qualityFilter === "OPTIMAL") {
      result = result.filter((p) => p.qualityScore >= 80)
    }

    // Sort order
    if (sortBy === "newest") {
      result.sort((a, b) => new Date(b.submittedDate).getTime() - new Date(a.submittedDate).getTime())
    } else if (sortBy === "price_high") {
      result.sort((a, b) => b.pricePerPerson - a.pricePerPerson)
    } else if (sortBy === "price_low") {
      result.sort((a, b) => a.pricePerPerson - b.pricePerPerson)
    } else if (sortBy === "cvr") {
      result.sort((a, b) => b.cvrRate - a.cvrRate)
    } else if (sortBy === "quality") {
      result.sort((a, b) => b.qualityScore - a.qualityScore)
    }

    return result
  }, [packages, activeTab, showAllPackagesToggle, searchQuery, categoryFilter, qualityFilter, sortBy])

  const filteredStories = useMemo(() => {
    let result = [...stories]
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (s) =>
          s.authorName.toLowerCase().includes(q) ||
          s.location.toLowerCase().includes(q) ||
          s.caption.toLowerCase().includes(q)
      )
    }
    return result
  }, [stories, searchQuery])

  const filteredUsers = useMemo(() => {
    let result = [...users]
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim()
      result = result.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q)
      )
    }
    return result
  }, [users, searchQuery])

  // ── 10. Selection Handlers ──
  const allCurrentIdsSelected =
    filteredPackages.length > 0 && filteredPackages.every((p) => selectedIds.has(p.id))

  const handleToggleSelectAll = () => {
    if (allCurrentIdsSelected) {
      setSelectedIds(new Set())
    } else {
      const next = new Set<string>()
      filteredPackages.forEach((p) => next.add(p.id))
      setSelectedIds(next)
    }
  }

  const handleToggleRowSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // ── 11. Core Moderation Actions ──

  // Single Approve with 5s Undo
  const handleApprovePackage = async (pkg: ModerationPackageItem) => {
    const previousState = { ...pkg }

    // Optimistic Update
    setPackages((prev) =>
      prev.map((p) =>
        p.id === pkg.id ? { ...p, isActive: true, moderationStatus: "APPROVED" } : p
      )
    )
    if (reviewDrawerPackage?.id === pkg.id) {
      setReviewDrawerPackage((prev) =>
        prev ? { ...prev, isActive: true, moderationStatus: "APPROVED" } : null
      )
    }

    try {
      const res = await fetch(`/api/admin/packages/${pkg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: true, moderationStatus: "APPROVED" }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setPackages((prev) => prev.map((p) => (p.id === pkg.id ? previousState : p)))
        if (reviewDrawerPackage?.id === pkg.id) {
          setReviewDrawerPackage(previousState)
        }
        showToast(
          "Approval Failed",
          data.error || `Could not approve "${pkg.title.slice(0, 36)}...".`,
          "warning"
        )
        return
      }
    } catch {
      setPackages((prev) => prev.map((p) => (p.id === pkg.id ? previousState : p)))
      if (reviewDrawerPackage?.id === pkg.id) {
        setReviewDrawerPackage(previousState)
      }
      showToast("Network Error", "Failed to save package approval. Please try again.", "warning")
      return
    }

    // Trigger Toast with Undo
    showToast(
      "Package Approved & Published",
      `"${pkg.title.slice(0, 36)}..." is now live in marketplace.`,
      "success",
      async () => {
        setPackages((prev) => prev.map((p) => (p.id === pkg.id ? previousState : p)))
        if (reviewDrawerPackage?.id === pkg.id) {
          setReviewDrawerPackage(previousState)
        }
        try {
          const res = await fetch(`/api/admin/packages/${pkg.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              isActive: previousState.isActive,
              moderationStatus: previousState.moderationStatus,
            }),
          })
          if (!res.ok) {
            const data = await res.json().catch(() => ({}))
            showToast("Undo Failed", data.error || "Could not revert approval.", "warning")
            return
          }
          showToast("Action Undone", `Approval reverted for "${pkg.title.slice(0, 30)}..."`, "info")
        } catch {
          showToast("Undo Failed", "Network error while reverting approval.", "warning")
        }
      }
    )
  }

  // Unpublish Package
  const handleUnpublishPackage = async (pkg: ModerationPackageItem) => {
    const previousState = { ...pkg }
    setPackages((prev) =>
      prev.map((p) =>
        p.id === pkg.id ? { ...p, isActive: false, moderationStatus: "DRAFT" } : p
      )
    )
    if (reviewDrawerPackage?.id === pkg.id) {
      setReviewDrawerPackage((prev) =>
        prev ? { ...prev, isActive: false, moderationStatus: "DRAFT" } : null
      )
    }
    setOpenMenuId(null)

    try {
      const res = await fetch(`/api/admin/packages/${pkg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: false, moderationStatus: "DRAFT" }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setPackages((prev) => prev.map((p) => (p.id === pkg.id ? previousState : p)))
        if (reviewDrawerPackage?.id === pkg.id) setReviewDrawerPackage(previousState)
        showToast("Unpublish Failed", data.error || "Could not unpublish package.", "warning")
        return
      }
      showToast("Package Unpublished", `"${pkg.title.slice(0, 36)}..." moved to draft.`, "warning")
    } catch {
      setPackages((prev) => prev.map((p) => (p.id === pkg.id ? previousState : p)))
      if (reviewDrawerPackage?.id === pkg.id) setReviewDrawerPackage(previousState)
      showToast("Network Error", "Could not unpublish package.", "warning")
    }
  }

  // Suspend / Reject Package
  const handleRejectPackage = async (pkg: ModerationPackageItem) => {
    const previousState = { ...pkg }
    setPackages((prev) =>
      prev.map((p) =>
        p.id === pkg.id ? { ...p, isActive: false, moderationStatus: "SUSPENDED" } : p
      )
    )
    if (reviewDrawerPackage?.id === pkg.id) {
      setReviewDrawerPackage(null)
    }
    setOpenMenuId(null)

    try {
      const res = await fetch(`/api/admin/packages/${pkg.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: false, moderationStatus: "SUSPENDED" }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setPackages((prev) => prev.map((p) => (p.id === pkg.id ? previousState : p)))
        showToast("Suspension Failed", data.error || "Could not suspend package.", "warning")
        return
      }
      showToast("Package Suspended", `"${pkg.title.slice(0, 36)}..." has been suspended.`, "warning")
    } catch {
      setPackages((prev) => prev.map((p) => (p.id === pkg.id ? previousState : p)))
      showToast("Network Error", "Could not suspend package.", "warning")
    }
  }

  // Toggle Featured Star
  const handleToggleFeatured = (pkgId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setPackages((prev) =>
      prev.map((p) => {
        if (p.id === pkgId) {
          const nextVal = !p.isFeatured
          showToast(
            nextVal ? "Pinned to Trending" : "Removed from Trending",
            `"${p.title.slice(0, 32)}..." featured status updated.`,
            "info"
          )
          return { ...p, isFeatured: nextVal }
        }
        return p
      })
    )
  }

  // Change Promo Tag
  const handleChangePromoTag = (pkgId: string, promo: ModerationPackageItem["promoTag"]) => {
    setPackages((prev) =>
      prev.map((p) => (p.id === pkgId ? { ...p, promoTag: promo } : p))
    )
    showToast("Marketing Promo Applied", `Tag "${promo}" set for package.`, "info")
  }

  // Open Slide-Over Review Drawer
  const handleOpenReviewDrawer = (pkg: ModerationPackageItem) => {
    setReviewDrawerPackage(pkg)
    setDrawerActiveImageIndex(0)
    setQuickEditTitle(pkg.title)
    setQuickEditPrice(pkg.pricePerPerson)
    setIsQuickEditing(false)
  }

  // Save Drawer Quick Edits
  const handleSaveQuickEdits = () => {
    if (!reviewDrawerPackage) return
    const updated = {
      ...reviewDrawerPackage,
      title: quickEditTitle.trim() || reviewDrawerPackage.title,
      pricePerPerson: quickEditPrice > 0 ? quickEditPrice : reviewDrawerPackage.pricePerPerson,
    }
    setPackages((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
    setReviewDrawerPackage(updated)
    setIsQuickEditing(false)
    showToast("Quick Edits Saved", "Title and price per person updated immediately.", "success")
  }

  // Open Request Changes Modal
  const handleOpenRequestChangesModal = (pkg: ModerationPackageItem) => {
    setRequestChangesTarget(pkg)
    // Pre-populate sensible defaults if typos are detected
    const hasTypo = pkg.qualityFlags.includes("Typo detected")
    setPresetReasons({
      spelling: hasTypo,
      photos: pkg.qualityFlags.includes("Low resolution image"),
      itinerary: false,
      pricing: false,
    })
    setCustomOperatorMessage(
      hasTypo
        ? `Please fix the spelling in the package title (e.g. 'Rishkesh' -> 'Rishikesh'). Also ensure Day 2 safety equipment details are thoroughly described.`
        : `Please address the flagged audit points before resubmitting for marketplace approval.`
    )
    setRequestChangesModalOpen(true)
    setOpenMenuId(null)
  }

  // Submit Revision Request
  const handleSubmitRevisionRequest = async () => {
    if (!requestChangesTarget) return
    const targetId = requestChangesTarget.id
    const previousState = { ...requestChangesTarget }
    const reasonsList: string[] = []
    if (presetReasons.spelling) reasonsList.push("Fix Spelling / Title")
    if (presetReasons.photos) reasonsList.push("Add High-Res Photos (min 1920x1080)")
    if (presetReasons.itinerary) reasonsList.push("Clarify Itinerary Timings & Meals")
    if (presetReasons.pricing) reasonsList.push("Adjust Pricing & Margin")

    const fullNotes = `Requirements:\n- ${reasonsList.join("\n- ")}\n\nOperator Note:\n${customOperatorMessage}`

    setPackages((prev) =>
      prev.map((p) =>
        p.id === targetId
          ? {
              ...p,
              isActive: false,
              moderationStatus: "CHANGES_REQUESTED",
              moderationNotes: fullNotes,
            }
          : p
      )
    )

    if (reviewDrawerPackage?.id === targetId) {
      setReviewDrawerPackage((prev) =>
        prev
          ? {
              ...prev,
              isActive: false,
              moderationStatus: "CHANGES_REQUESTED",
              moderationNotes: fullNotes,
            }
          : null
      )
    }

    try {
      const res = await fetch(`/api/admin/packages/${targetId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isActive: false,
          moderationStatus: "CHANGES_REQUESTED",
          moderationNotes: fullNotes,
        }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setPackages((prev) => prev.map((p) => (p.id === targetId ? previousState : p)))
        if (reviewDrawerPackage?.id === targetId) setReviewDrawerPackage(previousState)
        showToast("Request Failed", data.error || "Could not send revision request.", "warning")
        return
      }
      setRequestChangesModalOpen(false)
      showToast(
        "Revisions Requested",
        `Operator notified for "${requestChangesTarget.title.slice(0, 32)}...".`,
        "warning"
      )
    } catch {
      setPackages((prev) => prev.map((p) => (p.id === targetId ? previousState : p)))
      if (reviewDrawerPackage?.id === targetId) setReviewDrawerPackage(previousState)
      showToast("Network Error", "Could not send revision request.", "warning")
    }
  }

  // ── 12. Floating Bulk Action Handlers ──
  const handleBulkApprove = async () => {
    const idsToApprove = Array.from(selectedIds)
    const prevSnapshot = [...packages]

    setPackages((prev) =>
      prev.map((p) =>
        selectedIds.has(p.id) ? { ...p, isActive: true, moderationStatus: "APPROVED" } : p
      )
    )
    setSelectedIds(new Set())

    const results = await Promise.all(
      idsToApprove.map(async (id) => {
        try {
          const res = await fetch(`/api/admin/packages/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isActive: true, moderationStatus: "APPROVED" }),
          })
          return { id, ok: res.ok }
        } catch {
          return { id, ok: false }
        }
      })
    )

    const failedIds = new Set(results.filter((r) => !r.ok).map((r) => r.id))
    if (failedIds.size > 0) {
      setPackages((prev) =>
        prev.map((p) => {
          if (!failedIds.has(p.id)) return p
          return prevSnapshot.find((orig) => orig.id === p.id) ?? p
        })
      )
      showToast(
        "Partial Bulk Approval",
        `${idsToApprove.length - failedIds.size} approved; ${failedIds.size} failed.`,
        "warning"
      )
      return
    }

    showToast(
      `Bulk Approved (${idsToApprove.length} Packages)`,
      "Selected packages are now live in the marketplace.",
      "success"
    )
  }

  const handleBulkFeature = () => {
    setPackages((prev) =>
      prev.map((p) => (selectedIds.has(p.id) ? { ...p, isFeatured: true } : p))
    )
    showToast("Bulk Featured", `${selectedIds.size} packages pinned to homepage.`, "info")
    setSelectedIds(new Set())
  }

  const handleBulkRequestEdits = () => {
    const firstSelected = packages.find((p) => selectedIds.has(p.id))
    if (firstSelected) {
      handleOpenRequestChangesModal(firstSelected)
    }
  }

  // ── 13. CSV Export Function ──
  const handleExportCSV = () => {
    const exportItems =
      selectedIds.size > 0
        ? packages.filter((p) => selectedIds.has(p.id))
        : filteredPackages

    if (exportItems.length === 0) {
      showToast("Nothing to export", "Current view has 0 matching packages.", "warning")
      return
    }

    const headers = [
      "ID",
      "Title",
      "Destination",
      "Category",
      "Duration",
      "PricePerPerson",
      "Provider",
      "TakeRate",
      "Status",
      "QualityScore",
      "Views",
      "CVR",
      "Featured",
      "PromoTag",
      "SubmittedAt",
    ]

    const csvRows = exportItems.map((p) => [
      `"${p.id}"`,
      `"${p.title.replace(/"/g, '""')}"`,
      `"${p.destination.replace(/"/g, '""')}"`,
      `"${p.category}"`,
      `"${p.durationNights}N/${p.durationDays}D"`,
      p.pricePerPerson,
      `"${p.providerName.replace(/"/g, '""')}"`,
      `"${p.commissionRate}% fee"`,
      `"${p.isActive ? "Published" : p.moderationStatus}"`,
      p.qualityScore,
      p.viewsCount,
      `"${p.cvrRate}%"`,
      p.isFeatured ? "Yes" : "No",
      `"${p.promoTag}"`,
      `"${p.submittedAt}"`,
    ])

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...csvRows.map((r) => r.join(","))].join("\n")
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", `travely-admin-export-${new Date().toISOString().split("T")[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    showToast("CSV Export Ready", `Exported ${exportItems.length} package rows successfully.`, "success")
  }

  // ── 14. Story Actions ──
  const handleApproveStory = async (storyId: string) => {
    const prevStory = stories.find((s) => s.id === storyId)
    if (!prevStory) return
    setStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, isApproved: true, isFlagged: false } : s))
    )
    try {
      const res = await fetch(`/api/stories/${storyId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location: prevStory.location }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setStories((prev) => prev.map((s) => (s.id === storyId ? prevStory : s)))
        showToast("Approval Failed", data.error || "Could not approve story.", "warning")
        return
      }
      showToast("Story Approved", "Story published to the global community feed.", "success")
    } catch {
      setStories((prev) => prev.map((s) => (s.id === storyId ? prevStory : s)))
      showToast("Network Error", "Could not approve story.", "warning")
    }
  }

  const handleDismissStoryFlag = (storyId: string) => {
    setStories((prev) =>
      prev.map((s) => (s.id === storyId ? { ...s, isFlagged: false } : s))
    )
    showToast("Flag Dismissed", "Story flag cleared from review queue.", "info")
  }

  const handleDeleteStory = async (storyId: string) => {
    const prevStories = [...stories]
    setStories((prev) => prev.filter((s) => s.id !== storyId))
    try {
      const res = await fetch(`/api/stories/${storyId}`, {
        method: "DELETE",
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setStories(prevStories)
        showToast("Delete Failed", data.error || "Could not delete story.", "warning")
        return
      }
      showToast("Story Deleted", "Removed permanently from community feed.", "warning")
    } catch {
      setStories(prevStories)
      showToast("Network Error", "Could not delete story.", "warning")
    }
  }

  // ── 15. User & Provider Actions ──
  const handleToggleUserStatus = (userId: string, currentStatus: ModerationUserItem["status"]) => {
    const nextStatus = currentStatus === "Suspended" ? "Active" : "Suspended"
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, status: nextStatus } : u))
    )
    showToast(
      nextStatus === "Suspended" ? "Account Suspended" : "Account Reinstated",
      `User status changed to ${nextStatus}.`,
      nextStatus === "Suspended" ? "warning" : "success"
    )
  }

  const handleVerifyProvider = async (user: ModerationUserItem) => {
    const prevUser = { ...user }
    const targetProviderId = user.providerId || user.id
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, status: "Verified" } : u))
    )
    try {
      const res = await fetch(`/api/admin/providers/${targetProviderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "VERIFIED" }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setUsers((prev) => prev.map((u) => (u.id === user.id ? prevUser : u)))
        showToast("Verification Failed", data.error || "Could not verify provider.", "warning")
        return
      }
      showToast("Provider Verified", "Operator KYC and credentials marked verified.", "success")
    } catch {
      setUsers((prev) => prev.map((u) => (u.id === user.id ? prevUser : u)))
      showToast("Network Error", "Could not verify provider.", "warning")
    }
  }

  const handleToggleUserRole = async (userId: string, currentRole: ModerationUserItem["role"]) => {
    const prevUser = users.find((u) => u.id === userId)
    if (!prevUser) return
    const nextRole = currentRole === "USER" ? "PROVIDER" : "USER"
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId
          ? {
              ...u,
              role: nextRole,
              status: nextRole === "PROVIDER" ? "Verified" : "Active",
            }
          : u
      )
    )
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setUsers((prev) => prev.map((u) => (u.id === userId ? prevUser : u)))
        showToast("Role Update Failed", data.error || "Could not update user role.", "warning")
        return
      }
      showToast("Role Updated", `Role changed to ${nextRole}.`, "info")
    } catch {
      setUsers((prev) => prev.map((u) => (u.id === userId ? prevUser : u)))
      showToast("Network Error", "Could not update user role.", "warning")
    }
  }

  // Helper for Category Badge Styling
  const getCategoryBadgeClass = (category: string) => {
    switch (category.toLowerCase()) {
      case "adventure":
        return "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
      case "heritage":
        return "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
      case "spiritual":
        return "bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
      case "beach":
        return "bg-cyan-50 text-cyan-700 border-cyan-200/80 dark:bg-cyan-950/40 dark:text-cyan-300 dark:border-cyan-800"
      case "luxury":
        return "bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
      default:
        return "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
    }
  }

  return (
    <section className={`space-y-4 ${className}`} aria-label="Moderation and Merchandising Workspace">
      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 1. FOUR ACTIONABLE TABS HEADER */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-1.5 overflow-x-auto py-1 scrollbar-none">
          {/* Tab 1: Pending Package Approvals */}
          <button
            type="button"
            onClick={() => {
              setActiveTab("pending")
              setShowAllPackagesToggle(false)
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer select-none shrink-0 ${
              activeTab === "pending"
                ? "bg-blue-600 text-white shadow-sm ring-1 ring-blue-700/50"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800"
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Pending Package Approvals</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === "pending"
                  ? "bg-white/20 text-white"
                  : pendingCount > 0
                  ? "bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
              }`}
            >
              {pendingCount}
            </span>
          </button>

          {/* Tab 2: Story Moderation */}
          <button
            type="button"
            onClick={() => setActiveTab("stories")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer select-none shrink-0 ${
              activeTab === "stories"
                ? "bg-blue-600 text-white shadow-sm ring-1 ring-blue-700/50"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800"
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Story Moderation</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === "stories"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
              }`}
            >
              {storiesCount}
            </span>
          </button>

          {/* Tab 3: Published & Merchandising */}
          <button
            type="button"
            onClick={() => setActiveTab("published")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer select-none shrink-0 ${
              activeTab === "published"
                ? "bg-blue-600 text-white shadow-sm ring-1 ring-blue-700/50"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Published & Merchandising</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === "published"
                  ? "bg-white/20 text-white"
                  : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300"
              }`}
            >
              {publishedCount}
            </span>
          </button>

          {/* Tab 4: User & Provider Directory */}
          <button
            type="button"
            onClick={() => setActiveTab("users")}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer select-none shrink-0 ${
              activeTab === "users"
                ? "bg-blue-600 text-white shadow-sm ring-1 ring-blue-700/50"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800"
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>User & Provider Directory</span>
            <span
              className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                activeTab === "users"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
              }`}
            >
              {usersCount}
            </span>
          </button>
        </div>

        {/* Pending vs All 21 Toggle (When in Pending tab) */}
        {activeTab === "pending" && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAllPackagesToggle((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition cursor-pointer ${
                showAllPackagesToggle
                  ? "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800"
                  : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{showAllPackagesToggle ? "Showing All Packages" : "Show All Packages"}</span>
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                {packages.length}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 2. RICH OPERATIONAL TOOLBAR */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
        {/* Left: Search input */}
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={
              activeTab === "stories"
                ? "Search stories by author, location, caption..."
                : activeTab === "users"
                ? "Search users & operators by name, email, role..."
                : "Search packages by title, destination, operator..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right: Filters & Export CSV (Active for package tabs) */}
        {(activeTab === "pending" || activeTab === "published") && (
          <div className="flex flex-wrap items-center gap-2">
            {/* Category Filter */}
            <div className="relative">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="appearance-none pl-3 pr-8 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
              >
                <option value="ALL">All Categories</option>
                <option value="Adventure">Adventure</option>
                <option value="Heritage">Heritage</option>
                <option value="Spiritual">Spiritual</option>
                <option value="Beach">Beach</option>
                <option value="Luxury">Luxury</option>
                <option value="Wildlife">Wildlife</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Quality Score Filter */}
            <div className="relative">
              <select
                value={qualityFilter}
                onChange={(e) => setQualityFilter(e.target.value as "ALL" | "NEEDS_FIX" | "OPTIMAL")}
                className="appearance-none pl-3 pr-8 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
              >
                <option value="ALL">All Scores</option>
                <option value="NEEDS_FIX">Needs Fix (&lt; 80)</option>
                <option value="OPTIMAL">Optimal (&gt;= 80)</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Sort Dropdown */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "newest" | "price_high" | "price_low" | "cvr" | "quality")}
                className="appearance-none pl-3 pr-8 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
              >
                <option value="newest">Newest First</option>
                <option value="price_high">Highest Price</option>
                <option value="price_low">Lowest Price</option>
                <option value="cvr">Top Converting (CVR)</option>
                <option value="quality">Quality Score</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Export CSV Button */}
            <button
              type="button"
              onClick={handleExportCSV}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 rounded-xl flex items-center gap-1.5 transition cursor-pointer shadow-xs"
              title="Download formatted CSV file of current view"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>Export CSV</span>
            </button>
          </div>
        )}
      </div>

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 3. PACKAGE MODERATION TABLE (58px Rows, Subtle Hover) */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {(activeTab === "pending" || activeTab === "published") && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          {filteredPackages.length === 0 ? (
            <div className="py-20 px-4 text-center flex flex-col items-center justify-center">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-3">
                <ShieldCheck className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-heading">
                Queue is clear!
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                {activeTab === "pending"
                  ? "No pending packages awaiting review. You're completely caught up."
                  : "No published packages match your current filter parameters."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 dark:bg-slate-850/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider select-none">
                    {/* Col 1: Checkbox */}
                    <th className="py-3 px-3 w-10 text-center">
                      <button
                        type="button"
                        onClick={handleToggleSelectAll}
                        className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 cursor-pointer transition"
                        title={allCurrentIdsSelected ? "Deselect All" : "Select All"}
                      >
                        {allCurrentIdsSelected ? (
                          <CheckSquare className="w-4 h-4 text-blue-600" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </th>

                    {/* Col 2: Package & Destination */}
                    <th className="py-3 px-3 min-w-[260px]">Package & Destination</th>

                    {/* Col 3: Provider & Take-Rate */}
                    <th className="py-3 px-3 min-w-[150px]">Provider & Take-Rate</th>

                    {/* Col 4: Category & Quality Score */}
                    <th className="py-3 px-3 min-w-[170px]">Category & Quality</th>

                    {/* Col 5: Price & Funnel Stats */}
                    <th className="py-3 px-3 min-w-[140px]">Price & Funnel</th>

                    {/* Col 6: Marketing Controls */}
                    <th className="py-3 px-3 min-w-[140px]">Marketing</th>

                    {/* Col 7: Status & Actions */}
                    <th className="py-3 px-4 min-w-[170px] text-right">Moderation Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPackages.map((pkg) => {
                    const isSelected = selectedIds.has(pkg.id)
                    const isOptimalQuality = pkg.qualityScore >= 80

                    return (
                      <tr
                        key={pkg.id}
                        className={`h-[58px] transition-colors ${
                          isSelected
                            ? "bg-blue-50/60 dark:bg-blue-950/30"
                            : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                        }`}
                      >
                        {/* Col 1: Checkbox */}
                        <td className="py-2 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleRowSelect(pkg.id)}
                            className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-blue-600" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                        </td>

                        {/* Col 2: 48x36px Thumbnail, Title, Duration Badge, Location, Timestamp */}
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-3">
                            <div className="relative w-12 h-9 rounded-lg overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shadow-2xs">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={pkg.images[0] || "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=200&q=80"}
                                alt={pkg.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() => handleOpenReviewDrawer(pkg)}
                                  className="font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 text-xs truncate max-w-[260px] text-left cursor-pointer transition"
                                  title={pkg.title}
                                >
                                  {pkg.title}
                                </button>
                                <span className="px-1.5 py-0.2 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                                  {pkg.durationNights}N/{pkg.durationDays}D
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                <span className="flex items-center gap-1 truncate">
                                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                  {pkg.destination}
                                </span>
                                <span>•</span>
                                <span className="text-[10px] text-slate-400 shrink-0">{pkg.submittedAt}</span>
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Col 3: Provider & Take-Rate */}
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[120px]">
                              {pkg.providerName}
                            </span>
                            {pkg.providerVerified && (
                              <span title="Verified Travel Partner">
                                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                              </span>
                            )}
                          </div>
                          <span className="inline-block text-[10px] font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-1.5 py-0.2 rounded mt-0.5">
                            {pkg.commissionRate}% fee
                          </span>
                        </td>

                        {/* Col 4: Category & Quality Score Pill */}
                        <td className="py-2 px-3">
                          <div className="flex flex-col gap-1 items-start">
                            <span
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border ${getCategoryBadgeClass(
                                pkg.category
                              )}`}
                            >
                              {pkg.category}
                            </span>

                            {/* Listing Quality Pill */}
                            {isOptimalQuality ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60">
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>{pkg.qualityScore}/100</span>
                              </span>
                            ) : (
                              <span
                                className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-200 dark:border-amber-800 cursor-pointer"
                                onClick={() => handleOpenReviewDrawer(pkg)}
                                title="Click to view listing audit warnings"
                              >
                                <AlertTriangle className="w-3 h-3 text-amber-600" />
                                <span>
                                  {pkg.qualityScore}/100 • {pkg.qualityFlags[0] || "Needs Fix"}
                                </span>
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Col 5: Price & Funnel Stats */}
                        <td className="py-2 px-3">
                          <p className="font-bold text-slate-900 dark:text-white tabular-nums text-xs">
                            ₹{pkg.pricePerPerson.toLocaleString("en-IN")}
                            <span className="text-[10px] font-normal text-slate-500"> /person</span>
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                            {pkg.isActive ? (
                              <span>
                                {pkg.viewsCount.toLocaleString("en-IN")} views • {pkg.cvrRate}% CVR
                              </span>
                            ) : (
                              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                                Est. margin ₹{Math.round((pkg.pricePerPerson * pkg.commissionRate) / 100).toLocaleString("en-IN")}
                              </span>
                            )}
                          </p>
                        </td>

                        {/* Col 6: Marketing Controls (Featured + Promo) */}
                        <td className="py-2 px-3">
                          <div className="flex items-center gap-2">
                            {/* Featured Star Switch */}
                            <button
                              type="button"
                              onClick={(e) => handleToggleFeatured(pkg.id, e)}
                              className={`p-1.5 rounded-lg border transition cursor-pointer ${
                                pkg.isFeatured
                                  ? "bg-amber-50 border-amber-300 text-amber-500 shadow-2xs dark:bg-amber-950/60 dark:border-amber-700"
                                  : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-400 hover:text-amber-400"
                              }`}
                              title={pkg.isFeatured ? "Featured on Homepage (Click to Unfeature)" : "Feature on Homepage Trending"}
                            >
                              <Star className={`w-3.5 h-3.5 ${pkg.isFeatured ? "fill-amber-400 text-amber-500" : ""}`} />
                            </button>

                            {/* Promo Tag Dropdown */}
                            <div className="relative">
                              <select
                                value={pkg.promoTag}
                                onChange={(e) =>
                                  handleChangePromoTag(pkg.id, e.target.value as ModerationPackageItem["promoTag"])
                                }
                                className={`text-[10px] font-semibold rounded-lg pl-2 pr-5 py-1 border appearance-none cursor-pointer focus:outline-none transition ${
                                  pkg.promoTag !== "None"
                                    ? "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800"
                                    : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                                }`}
                              >
                                <option value="None">No Promo</option>
                                <option value="10% Weekend Deal">10% Deal</option>
                                <option value="Honeymoon Special">Honeymoon</option>
                                <option value="Early Bird 15%">Early Bird</option>
                                <option value="Flash Sale">Flash Sale</option>
                              </select>
                              <ChevronDown className="w-2.5 h-2.5 text-slate-400 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                          </div>
                        </td>

                        {/* Col 7: Status & Smart Action Buttons */}
                        <td className="py-2 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Inspect Eye Button */}
                            <button
                              type="button"
                              onClick={() => handleOpenReviewDrawer(pkg)}
                              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 hover:border-blue-300 dark:hover:border-blue-600 transition cursor-pointer"
                              title="Inspect Package (Open Slide-Over Review Drawer)"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>

                            {/* Approve & Publish (Emerald) */}
                            {!pkg.isActive ? (
                              <button
                                type="button"
                                onClick={() => handleApprovePackage(pkg)}
                                className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs flex items-center gap-1 transition cursor-pointer"
                              >
                                <Check className="w-3 h-3" />
                                <span>Approve</span>
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Published
                              </span>
                            )}

                            {/* More Actions 3-Dots Menu */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setOpenMenuId((prev) => (prev === pkg.id ? null : pkg.id))}
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white transition cursor-pointer"
                                title="More Actions"
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>

                              {openMenuId === pkg.id && (
                                <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg z-30 py-1 text-left animate-in fade-in zoom-in-95 duration-100">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenRequestChangesModal(pkg)}
                                    className="w-full px-3 py-1.5 text-xs text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/50 flex items-center gap-2 cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                    <span>Request Changes</span>
                                  </button>

                                  {pkg.isActive ? (
                                    <button
                                      type="button"
                                      onClick={() => handleUnpublishPackage(pkg)}
                                      className="w-full px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
                                    >
                                      <RotateCcw className="w-3.5 h-3.5" />
                                      <span>Unpublish to Draft</span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleRejectPackage(pkg)}
                                      className="w-full px-3 py-1.5 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center gap-2 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>Reject Package</span>
                                    </button>
                                  )}

                                  <div className="border-t border-slate-100 dark:border-slate-800 my-1" />
                                  <Link
                                    href={`/packages/${pkg.slug}`}
                                    target="_blank"
                                    className="w-full px-3 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2"
                                  >
                                    <ExternalLink className="w-3.5 h-3.5" />
                                    <span>Preview Live Page</span>
                                  </Link>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 4. STORY MODERATION TAB (6 Stories) */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === "stories" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-500" />
                Community Stories Moderation Feed
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Review flagged traveler stories, captions, and photos before they appear in trending.
              </p>
            </div>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
              {filteredStories.length} Stories
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredStories.map((story) => (
              <div
                key={story.id}
                className="p-4 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                {/* Story Image & Details */}
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div
                    onClick={() => setStoryPreview(story)}
                    className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 cursor-pointer group shadow-2xs"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={story.imageUrl}
                      alt={story.location}
                      className="w-full h-full object-cover group-hover:scale-105 transition"
                    />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white">
                      <Eye className="w-4 h-4" />
                    </div>
                  </div>

                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 dark:text-white text-xs">
                        {story.authorName}
                      </span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                        {story.userBadge}
                      </span>
                      <span className="text-xs text-slate-400">• 📍 {story.location}</span>
                      <span className="text-xs text-slate-400">• {story.createdAt}</span>

                      {story.isFlagged && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900 text-[10px] font-bold flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-rose-600" />
                          <span>{story.flagReason || "Flagged for Review"}</span>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2">
                      &ldquo;{story.caption}&rdquo;
                    </p>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 font-medium pt-0.5">
                      <span className="flex items-center gap-1">
                        <ThumbsUp className="w-3 h-3 text-slate-400" />
                        {story.likesCount} Likes
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageSquare className="w-3 h-3 text-slate-400" />
                        {story.commentsCount} Comments
                      </span>
                    </div>
                  </div>
                </div>

                {/* Story Action Buttons */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setStoryPreview(story)}
                    className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition cursor-pointer flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Story</span>
                  </button>

                  {story.isFlagged ? (
                    <button
                      type="button"
                      onClick={() => handleDismissStoryFlag(story.id)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                    >
                      Dismiss Flag
                    </button>
                  ) : null}

                  {!story.isApproved && (
                    <button
                      type="button"
                      onClick={() => handleApproveStory(story.id)}
                      className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs transition cursor-pointer flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeleteStory(story.id)}
                    className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 transition cursor-pointer"
                    title="Delete Story"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 5. USER & PROVIDER DIRECTORY TAB (24 Accounts) */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {activeTab === "users" && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-600" />
                User & Operator Directory Governance
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Manage roles, verify tour partner licenses, and govern platform permissions.
              </p>
            </div>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
              {filteredUsers.length} Accounts
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-850/80 border-b border-slate-200 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider select-none">
                  <th className="py-3 px-4">Account & Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">KYC / Verification</th>
                  <th className="py-3 px-4">Take-Rate</th>
                  <th className="py-3 px-4">Joined Date</th>
                  <th className="py-3 px-4 text-right">Directory Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => (
                  <tr
                    key={u.id}
                    className="h-[54px] hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-bold text-slate-600 dark:text-slate-300 text-xs">
                          {u.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{u.name}</p>
                          <p className="text-[11px] text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-2 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          u.role === "ADMIN"
                            ? "bg-purple-100 text-purple-800 dark:bg-purple-950/80 dark:text-purple-300"
                            : u.role === "PROVIDER"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300"
                            : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>

                    <td className="py-2 px-4">
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                          u.status === "Verified"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : u.status === "Suspended"
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-blue-600 dark:text-blue-400"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            u.status === "Verified"
                              ? "bg-emerald-500"
                              : u.status === "Suspended"
                              ? "bg-rose-500"
                              : "bg-blue-500"
                          }`}
                        />
                        {u.status}
                      </span>
                    </td>

                    <td className="py-2 px-4 text-slate-600 dark:text-slate-400 tabular-nums">
                      {u.role === "PROVIDER" ? `${u.commissionRate || 15}% platform` : "—"}
                    </td>

                    <td className="py-2 px-4 text-slate-500 tabular-nums">{u.joinedDate}</td>

                    <td className="py-2 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {u.role === "PROVIDER" && u.status !== "Verified" && (
                          <button
                            type="button"
                            onClick={() => handleVerifyProvider(u)}
                            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 cursor-pointer transition"
                          >
                            Verify Operator
                          </button>
                        )}

                        {u.role !== "ADMIN" && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleToggleUserRole(u.id, u.role)}
                              className="px-2.5 py-1 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition"
                            >
                              {u.role === "USER" ? "Promote to Provider" : "Demote to Traveler"}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(u.id, u.status)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                                u.status === "Suspended"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
                                  : "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300"
                              }`}
                            >
                              {u.status === "Suspended" ? "Reinstate" : "Suspend"}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 6. FLOATING BULK ACTION BAR (Bottom of Viewport) */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 dark:bg-slate-950/95 text-white backdrop-blur-md px-5 py-2.5 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-150">
          <span className="text-xs font-bold bg-blue-600 px-2.5 py-1 rounded-lg">
            {selectedIds.size} Selected
          </span>

          <span className="text-slate-500">•</span>

          <button
            type="button"
            onClick={handleBulkApprove}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Approve Selected</span>
          </button>

          <button
            type="button"
            onClick={handleBulkFeature}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <Star className="w-3.5 h-3.5 fill-current" />
            <span>Feature on Homepage</span>
          </button>

          <button
            type="button"
            onClick={handleBulkRequestEdits}
            className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Request Edits</span>
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          <span className="text-slate-500">•</span>

          <button
            type="button"
            onClick={() => setSelectedIds(new Set())}
            className="text-xs font-medium text-slate-400 hover:text-white px-2 py-1 cursor-pointer transition"
          >
            Deselect
          </button>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 7. SLIDE-OVER PACKAGE REVIEW DRAWER */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {reviewDrawerPackage && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
            onClick={() => setReviewDrawerPackage(null)}
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-2xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-200">
              {/* Drawer Header */}
              <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between bg-slate-50/60 dark:bg-slate-850">
                <div className="min-w-0 flex-1 pr-4">
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${getCategoryBadgeClass(
                        reviewDrawerPackage.category
                      )}`}
                    >
                      {reviewDrawerPackage.category}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                      {reviewDrawerPackage.durationNights}N/{reviewDrawerPackage.durationDays}D
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        reviewDrawerPackage.isActive
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      {reviewDrawerPackage.isActive ? "Published" : reviewDrawerPackage.moderationStatus}
                    </span>
                  </div>

                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
                    {reviewDrawerPackage.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span>{reviewDrawerPackage.destination}</span>
                    <span className="text-slate-400">•</span>
                    <span>Operator: {reviewDrawerPackage.providerName}</span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setReviewDrawerPackage(null)}
                  className="p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Body (Scrollable) */}
              <div className="p-6 space-y-6 overflow-y-auto flex-1">
                {/* 1. Cover Photo Gallery Carousel */}
                <div className="space-y-2">
                  <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 shadow-sm">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={
                        reviewDrawerPackage.images[drawerActiveImageIndex] ||
                        reviewDrawerPackage.images[0] ||
                        FALLBACK_PKG_IMAGE
                      }
                      alt={reviewDrawerPackage.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2.5 right-2.5 bg-black/60 backdrop-blur-xs text-white text-[11px] font-semibold px-2 py-0.5 rounded-md">
                      {reviewDrawerPackage.images.length > 0
                        ? `${drawerActiveImageIndex + 1} of ${reviewDrawerPackage.images.length} Photos`
                        : "Default Preview"}
                    </div>
                  </div>

                  {/* Thumbnail Strip */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {reviewDrawerPackage.images.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setDrawerActiveImageIndex(idx)}
                        className={`relative w-16 h-12 rounded-lg overflow-hidden border-2 transition cursor-pointer shrink-0 ${
                          drawerActiveImageIndex === idx
                            ? "border-blue-600 ring-2 ring-blue-500/30"
                            : "border-transparent opacity-70 hover:opacity-100"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={imgUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Automated Listing Audit Warnings */}
                <div className="bg-slate-50 dark:bg-slate-850 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                      Automated Quality & Compliance Audit
                    </span>
                    <span
                      className={`text-xs font-extrabold px-2 py-0.5 rounded-md ${
                        reviewDrawerPackage.qualityScore >= 80
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      Quality Score: {reviewDrawerPackage.qualityScore}/100
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    {reviewDrawerPackage.auditWarnings.length > 0 ? (
                      reviewDrawerPackage.auditWarnings.map((w) => (
                        <div
                          key={w.id}
                          className={`p-2.5 rounded-xl border flex items-start gap-2.5 ${
                            w.severity === "warning"
                              ? "bg-amber-50/80 text-amber-900 border-amber-200 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-900"
                              : w.severity === "success"
                              ? "bg-emerald-50/80 text-emerald-900 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-900"
                              : "bg-blue-50/80 text-blue-900 border-blue-200 dark:bg-blue-950/40 dark:text-blue-200 dark:border-blue-900"
                          }`}
                        >
                          {w.severity === "warning" ? (
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          ) : w.severity === "success" ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                          )}
                          <div className="flex-1">
                            <p className="font-bold text-[11px]">{w.title}</p>
                            <p className="text-[11px] opacity-90 mt-0.5">{w.message}</p>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>All automated listing criteria satisfied (Photos, Pricing, Timings).</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Quick-Edit Fields (Title & Price Per Person) */}
                <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                      <Edit3 className="w-3.5 h-3.5 text-blue-600" />
                      Quick Moderation Edits
                    </span>
                    {!isQuickEditing ? (
                      <button
                        type="button"
                        onClick={() => setIsQuickEditing(true)}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
                      >
                        Edit Title & Price
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsQuickEditing(false)}
                          className="text-xs text-slate-500 hover:text-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveQuickEdits}
                          className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-500 mb-1 block">
                        Package Title
                      </label>
                      {isQuickEditing ? (
                        <input
                          type="text"
                          value={quickEditTitle}
                          onChange={(e) => setQuickEditTitle(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      ) : (
                        <p className="font-semibold text-slate-800 dark:text-slate-200 py-1">
                          {reviewDrawerPackage.title}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="text-[11px] font-semibold text-slate-500 mb-1 block">
                        Price Per Person (₹)
                      </label>
                      {isQuickEditing ? (
                        <input
                          type="number"
                          value={quickEditPrice}
                          onChange={(e) => setQuickEditPrice(Number(e.target.value))}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      ) : (
                        <p className="font-bold text-slate-900 dark:text-white tabular-nums py-1">
                          ₹{reviewDrawerPackage.pricePerPerson.toLocaleString("en-IN")}
                          <span className="text-[10px] font-normal text-slate-400"> (15% take-rate = ₹{Math.round((reviewDrawerPackage.pricePerPerson * reviewDrawerPackage.commissionRate) / 100).toLocaleString("en-IN")})</span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* 4. Day-by-Day Itinerary Breakdown */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    Day-by-Day Itinerary Breakdown ({reviewDrawerPackage.itinerary.length} Days)
                  </h4>

                  <div className="space-y-2.5 border-l-2 border-blue-500/30 pl-3.5 ml-1.5">
                    {reviewDrawerPackage.itinerary.map((day) => (
                      <div
                        key={day.day}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400">
                            Day {day.day}: {day.title}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {day.description}
                        </p>

                        {(day.meals?.length || day.activities?.length) && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {day.meals?.map((m) => (
                              <span
                                key={m}
                                className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 px-1.5 py-0.2 rounded"
                              >
                                🍽️ {m}
                              </span>
                            ))}
                            {day.activities?.map((a) => (
                              <span
                                key={a}
                                className="text-[10px] font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 px-1.5 py-0.2 rounded"
                              >
                                🎯 {a}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5. Inclusions & Exclusions */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/60 space-y-2">
                    <span className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Inclusions
                    </span>
                    <ul className="space-y-1 text-slate-700 dark:text-slate-300 text-[11px]">
                      {reviewDrawerPackage.inclusions.map((inc, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-emerald-600 font-bold">•</span>
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/60 space-y-2">
                    <span className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                      <X className="w-3.5 h-3.5 text-rose-600" />
                      Exclusions
                    </span>
                    <ul className="space-y-1 text-slate-700 dark:text-slate-300 text-[11px]">
                      {reviewDrawerPackage.exclusions.map((exc, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <span className="text-rose-600 font-bold">•</span>
                          <span>{exc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Drawer Footer Actions */}
              <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-850 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenRequestChangesModal(reviewDrawerPackage)}
                    className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 border border-amber-200 dark:border-amber-800 cursor-pointer transition flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Request Changes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRejectPackage(reviewDrawerPackage)}
                    className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-200 dark:border-rose-800 cursor-pointer transition flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>

                {!reviewDrawerPackage.isActive ? (
                  <button
                    type="button"
                    onClick={() => handleApprovePackage(reviewDrawerPackage)}
                    className="px-5 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>Approve & Publish Now</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleUnpublishPackage(reviewDrawerPackage)}
                    className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                  >
                    Unpublish Package
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 8. REQUEST CHANGES MODAL */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {requestChangesModalOpen && requestChangesTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setRequestChangesModalOpen(false)}
          />

          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1">
                  <Edit3 className="w-3.5 h-3.5" />
                  Operator Feedback & Revisions
                </span>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
                  Request Changes for &ldquo;{requestChangesTarget.title}&rdquo;
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRequestChangesModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select preset revision requirements to send to operator <strong>{requestChangesTarget.providerName}</strong>:
            </p>

            {/* Checkbox Preset Reasons */}
            <div className="space-y-2 text-xs">
              <label className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer">
                <input
                  type="checkbox"
                  checked={presetReasons.spelling}
                  onChange={(e) =>
                    setPresetReasons((prev) => ({ ...prev, spelling: e.target.checked }))
                  }
                  className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Fix Spelling / Title Typos (e.g. correct &ldquo;Rishkesh&rdquo; to &ldquo;Rishikesh&rdquo;)
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer">
                <input
                  type="checkbox"
                  checked={presetReasons.photos}
                  onChange={(e) =>
                    setPresetReasons((prev) => ({ ...prev, photos: e.target.checked }))
                  }
                  className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Add High-Res Photos (Minimum 1920x1080 resolution, remove watermark)
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer">
                <input
                  type="checkbox"
                  checked={presetReasons.itinerary}
                  onChange={(e) =>
                    setPresetReasons((prev) => ({ ...prev, itinerary: e.target.checked }))
                  }
                  className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Clarify Itinerary Timings & Safety Gear (Specify certified guide details)
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 cursor-pointer">
                <input
                  type="checkbox"
                  checked={presetReasons.pricing}
                  onChange={(e) =>
                    setPresetReasons((prev) => ({ ...prev, pricing: e.target.checked }))
                  }
                  className="rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Adjust Pricing & Margin (Regional parity check)
                </span>
              </label>
            </div>

            {/* Custom Operator Message Textarea */}
            <div>
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 block mb-1">
                Custom Operator Message
              </label>
              <textarea
                rows={3}
                value={customOperatorMessage}
                onChange={(e) => setCustomOperatorMessage(e.target.value)}
                placeholder="Provide specific notes for the operator..."
                className="w-full p-2.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setRequestChangesModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitRevisionRequest}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-amber-600 hover:bg-amber-700 text-white shadow-xs transition cursor-pointer flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Revision Request</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 9. STORY PREVIEW MODAL */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      {storyPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setStoryPreview(null)}
          />

          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="relative aspect-4/3 w-full bg-slate-100 dark:bg-slate-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={storyPreview.imageUrl}
                alt={storyPreview.location}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setStoryPreview(null)}
                className="absolute top-3 right-3 p-1.5 rounded-full bg-black/50 text-white hover:bg-black/80 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                    {storyPreview.authorName}
                  </h4>
                  <p className="text-xs text-slate-500">📍 {storyPreview.location} • {storyPreview.createdAt}</p>
                </div>
                <span className="text-xs font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
                  ❤️ {storyPreview.likesCount} Likes
                </span>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-850 p-3 rounded-xl border border-slate-100 dark:border-slate-800">
                &ldquo;{storyPreview.caption}&rdquo;
              </p>

              {storyPreview.isFlagged && (
                <div className="p-2.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Flag Reason: {storyPreview.flagReason}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                {storyPreview.isFlagged && (
                  <button
                    type="button"
                    onClick={() => {
                      handleDismissStoryFlag(storyPreview.id)
                      setStoryPreview(null)
                    }}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 dark:text-slate-300 hover:bg-slate-100"
                  >
                    Dismiss Flag
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    handleApproveStory(storyPreview.id)
                    setStoryPreview(null)
                  }}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  Approve Story
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────── */}
      {/* 10. TOAST & 5-SECOND UNDO NOTIFICATION CONTAINER */}
      {/* ─────────────────────────────────────────────────────────────────── */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto p-4 rounded-2xl shadow-xl border flex items-start gap-3 animate-in fade-in slide-in-from-bottom-2 duration-150 ${
              toast.type === "success"
                ? "bg-slate-900 text-white border-slate-700"
                : toast.type === "warning"
                ? "bg-amber-950 text-amber-100 border-amber-800"
                : "bg-slate-900 text-white border-slate-700"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : toast.type === "warning" ? (
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            ) : (
              <Sparkles className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            )}

            <div className="flex-1 min-w-0">
              <p className="text-xs font-extrabold">{toast.title}</p>
              <p className="text-[11px] opacity-80 mt-0.5">{toast.message}</p>

              {/* Undo Button with countdown */}
              {toast.undoAction && (
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      toast.undoAction?.()
                      setToasts((prev) => prev.filter((t) => t.id !== toast.id))
                    }}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-white/20 hover:bg-white/30 text-white flex items-center gap-1 cursor-pointer transition"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Undo ({undoRemaining}s)</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="text-white/60 hover:text-white p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}

export default AdminModerationWorkspace
