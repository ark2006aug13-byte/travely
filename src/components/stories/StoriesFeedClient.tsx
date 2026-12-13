"use client"

import React, { useState, useRef, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  MapPin,
  Sparkles,
  Plus,
  Image as ImageIcon,
  Video as VideoIcon,
  X,
  ChevronLeft,
  ChevronRight,
  Compass,
  BadgeCheck,
  Award,
  Send,
  MoreHorizontal,
  Volume2,
  VolumeX,
  Search,
  Copy,
  Flame,
  Clock,
  Trash2,
  Edit3,
  Flag,
  UserPlus,
  UserCheck,
  Loader2,
  Wallet,
  Lightbulb,
  CheckCircle2,
  Phone,
  MessageSquare,
} from "lucide-react"
import { CommunityStory, StoryMedia, UserProfileData, StoryComment } from "@/lib/communityStories"

interface StoriesFeedClientProps {
  initialStories: CommunityStory[]
}

const DESTINATION_STORY_RINGS = [
  {
    id: "all",
    label: "🔥 All",
    image: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "Rishikesh",
    label: "🏔️ Rishikesh",
    image: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "Bali",
    label: "🏝️ Bali",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "Zermatt",
    label: "❄️ Zermatt",
    image: "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "Kerala",
    label: "🌴 Kerala",
    image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "Maldives",
    label: "🌊 Maldives",
    image: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=240&q=80",
  },
] as const

function getDestinationRingCount(ringId: string, stories: CommunityStory[]): number {
  if (ringId === "all") return stories.length
  const needle = ringId.toLowerCase()
  return stories.filter(
    (s) =>
      s.location?.toLowerCase().includes(needle) ||
      (Array.isArray(s.tags) && s.tags.some((t) => t.toLowerCase().includes(needle)))
  ).length
}

const CATEGORY_FILTER_CHIPS = [
  { id: "all", label: "All Stories" },
  { id: "adventure", label: "🧗 Adventure & Rafting" },
  { id: "beach", label: "🏝️ Beaches & Islands" },
  { id: "mountains", label: "🏔️ Alpine & Treks" },
  { id: "guides", label: "🧭 Verified Guides" },
] as const

const MODAL_DESTINATION_OPTIONS = [
  { label: "Rishikesh", value: "Rishikesh, Uttarakhand", coverUrl: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1200&q=80" },
  { label: "Bali", value: "Ubud, Bali, Indonesia", coverUrl: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80" },
  { label: "Kerala", value: "Alleppey & Munnar, Kerala", coverUrl: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=80" },
  { label: "Swiss Alps", value: "Zermatt, Swiss Alps", coverUrl: "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1200&q=80" },
  { label: "Maldives", value: "Baa Atoll, Maldives", coverUrl: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=80" },
] as const

const SAMPLE_MEDIA_PRESETS = [
  {
    name: "Rishikesh Rafting",
    type: "image" as const,
    url: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1200&q=80",
    location: "Rishikesh, Uttarakhand",
  },
  {
    name: "Swiss Alps Peaks",
    type: "image" as const,
    url: "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1200&q=80",
    location: "Zermatt, Swiss Alps",
  },
  {
    name: "Kerala Backwaters",
    type: "image" as const,
    url: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=80",
    location: "Alleppey & Munnar, Kerala",
  },
  {
    name: "Bali Rice Terraces",
    type: "image" as const,
    url: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80",
    location: "Ubud, Bali, Indonesia",
  },
  {
    name: "Maldives Lagoon",
    type: "image" as const,
    url: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=80",
    location: "Baa Atoll, Maldives",
  },
]

const FEATURED_CREATORS = [
  "aryan sharma",
  "aryan raj",
  "elena rostova",
  "priya & rohan",
  "marcus vance",
  "sophia martinez",
]

function getAvatarInitials(name?: string | null): string {
  if (!name) return "AR"
  const clean = name.trim()
  if (!clean) return "AR"
  const parts = clean.split(/[\s&]+/).filter(Boolean)
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
  }
  return clean.slice(0, 2).toUpperCase()
}

function SafeAvatar({
  src,
  name,
  className = "w-9 h-9",
}: {
  src?: string | null
  name?: string | null
  className?: string
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (src && failedSrc !== src) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element -- Community user avatars come from external URLs and use onError initials fallback */
      <img
        src={src}
        alt={name || "Traveler"}
        onError={() => setFailedSrc(src)}
        className={`${className} rounded-full object-cover ring-2 ring-blue-100 dark:ring-blue-900/60 shrink-0`}
      />
    )
  }

  return (
    <div
      aria-label={name || "Traveler"}
      className={`${className} rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center ring-2 ring-blue-100 dark:ring-blue-900/60 shrink-0`}
    >
      {getAvatarInitials(name)}
    </div>
  )
}

function getCreatorPriority(story: CommunityStory): number {
  const name = (story.userName || "").trim().toLowerCase()
  const idx = FEATURED_CREATORS.findIndex((creator) => name.includes(creator))
  return idx === -1 ? FEATURED_CREATORS.length : idx
}

function formatCompactPackageInfo(story: CommunityStory): {
  titleWithDuration: string
  formattedPrice: string
} {
  const durationMatch = story.budget?.match(/(\d+D\/\d+N)/i)
  const duration = durationMatch ? durationMatch[1].toUpperCase() : "3D/2N"
  const destShort = story.location.split(",")[0].trim()

  let shortTitle = story.packageTitle?.trim() || `${destShort} Adventure`
  if (story.packageSlug === "rishkesh-wandrers-1780508054425" || shortTitle.startsWith("Rishikesh Himalayan Camp")) {
    shortTitle = "Rishikesh River Camp"
  } else if (shortTitle.length > 26) {
    shortTitle = shortTitle.split(/\s*[&,:]\s*/)[0].trim()
  }

  const priceNum = Number(story.packagePrice || 7999)
  return {
    titleWithDuration: `${shortTitle} • ${duration}`,
    formattedPrice: `₹${priceNum.toLocaleString("en-IN")} / person`,
  }
}

export default function StoriesFeedClient({ initialStories }: StoriesFeedClientProps) {
  const router = useRouter()
  const { data: session } = useSession()
  const currentUserId = session?.user?.id || null
  const currentUserName = session?.user?.name || "Traveler"
  const currentUserAvatar =
    session?.user?.image ||
    "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&h=120&fit=crop"

  const [stories, setStories] = useState<CommunityStory[]>(initialStories)
  const [activeTab, setActiveTab] = useState<"latest" | "trending">("latest")
  const [selectedDestination, setSelectedDestination] = useState<string>("all")
  const [selectedTag, setSelectedTag] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState<string>("")
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [savedTips, setSavedTips] = useState<Record<string, boolean>>({})
  const [sessionCreatedIds, setSessionCreatedIds] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const raw = localStorage.getItem("travely_saved_tips")
        if (raw) {
          const parsed = JSON.parse(raw)
          if (parsed && typeof parsed === "object") {
            setSavedTips(parsed)
          }
        }
      } catch {
        // ignore storage errors
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  // Profile Drawer / Modal State
  const [profileUserId, setProfileUserId] = useState<string | null>(null)

  // Comments Drawer / Modal State
  const [activeCommentsStory, setActiveCommentsStory] = useState<CommunityStory | null>(null)

  // Delete Confirmation Modal State
  const [storyToDelete, setStoryToDelete] = useState<CommunityStory | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Edit Story Modal State
  const [editingStory, setEditingStory] = useState<CommunityStory | null>(null)

  // Host Direct Contact Modal State
  const [hostContactStory, setHostContactStory] = useState<CommunityStory | null>(null)

  // Create Story Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const [mediaList, setMediaList] = useState<StoryMedia[]>([])
  const [locationInput, setLocationInput] = useState("Rishikesh, Uttarakhand")
  const [captionInput, setCaptionInput] = useState("")
  const [budgetInput, setBudgetInput] = useState("")
  const [localTipInput, setLocalTipInput] = useState("")
  const [userBadgeInput, setUserBadgeInput] = useState<"Verified Traveler" | "Local Guide">("Verified Traveler")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  // Toast notification helper
  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(null), 3500)
  }

  // Toggle saved Traveler Pro-Tip
  const handleToggleTipBookmark = (storyId: string) => {
    setSavedTips((prev) => {
      const nextVal = !prev[storyId]
      const updated = { ...prev, [storyId]: nextVal }
      try {
        localStorage.setItem("travely_saved_tips", JSON.stringify(updated))
      } catch {
        // ignore storage quota errors
      }
      showToast(nextVal ? "Saved ✓ Pro-Tip bookmarked!" : "Removed Pro-Tip from saved")
      return updated
    })
  }

  // Handle Likes
  const handleToggleLike = async (storyId: string) => {
    if (!currentUserId) {
      router.push("/login?callbackUrl=/stories")
      return
    }

    const previousStory = stories.find((s) => s.id === storyId)
    if (!previousStory) return

    setStories((prev) =>
      prev.map((s) => {
        if (s.id === storyId) {
          const isLiked = !s.isLiked
          return {
            ...s,
            isLiked,
            likesCount: isLiked ? s.likesCount + 1 : Math.max(0, s.likesCount - 1),
          }
        }
        return s
      })
    )

    try {
      const res = await fetch(`/api/stories/${storyId}/like`, { method: "POST" })
      if (res.status === 401) {
        setStories((prev) =>
          prev.map((s) =>
            s.id === storyId
              ? { ...s, isLiked: previousStory.isLiked, likesCount: previousStory.likesCount }
              : s
          )
        )
        router.push("/login?callbackUrl=/stories")
        return
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => null)
        throw new Error(errData?.error || "Like request failed")
      }
      const data = await res.json()
      setStories((prev) =>
        prev.map((s) =>
          s.id === storyId ? { ...s, likesCount: data.likesCount, isLiked: data.isLiked } : s
        )
      )
    } catch (err) {
      console.error("Failed to persist like:", err)
      setStories((prev) =>
        prev.map((s) =>
          s.id === storyId
            ? { ...s, isLiked: previousStory.isLiked, likesCount: previousStory.likesCount }
            : s
        )
      )
      showToast("Could not update like. Please try again.")
    }
  }

  // Handle Bookmarks / Saved
  const handleToggleBookmark = (storyId: string) => {
    setStories((prev) =>
      prev.map((s) => {
        if (s.id === storyId) {
          const newSaved = (s.savedCount || 0) + 1
          return { ...s, savedCount: newSaved }
        }
        return s
      })
    )
    showToast("Story saved to your Bucket List!")
  }

  // Handle Copy Link
  const handleShareStory = (story: CommunityStory) => {
    const url = typeof window !== "undefined" ? `${window.location.origin}/stories#${story.id}` : ""
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(url)
    }
    showToast("Story link copied to clipboard!")
  }

  // Handle Copy Itinerary to AI Planner
  const handlePlanWithAi = (story: CommunityStory) => {
    const textToCopy = `Destination: ${story.location}\nTravel Experience: ${story.caption}\nEstimated Budget: ${story.budget || "Flexible"}`
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(textToCopy)
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("open-travely-ai", {
          detail: {
            destination: story.location,
            message: `Plan an exciting travel itinerary for ${story.location} inspired by: "${story.caption.slice(0, 80)}..."`,
            autoSubmit: true,
          },
        })
      )
    }

    showToast(`✨ Destination "${story.location.split(",")[0]}" copied! Opening AI Planner...`)
    setTimeout(() => {
      router.push(`/ai-planner?destination=${encodeURIComponent(story.location)}`)
    }, 600)
  }

  // Handle Story Deletion
  const confirmDeleteStory = async () => {
    if (!storyToDelete) return
    if (!currentUserId) {
      setStoryToDelete(null)
      router.push("/login?callbackUrl=/stories")
      return
    }
    const id = storyToDelete.id
    setIsDeleting(true)

    try {
      const res = await fetch(`/api/stories/${id}`, {
        method: "DELETE",
      })
      if (res.status === 401) {
        setStoryToDelete(null)
        router.push("/login?callbackUrl=/stories")
        return
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => null)
        showToast(errData?.error || "Failed to delete story.")
        return
      }
      setStories((prev) => prev.filter((s) => s.id !== id))
      setStoryToDelete(null)
      showToast("Story deleted successfully.")
    } catch (err) {
      console.error("Failed to delete story:", err)
      showToast("Failed to delete story. Please try again.")
    } finally {
      setIsDeleting(false)
    }
  }

  // Handle Story Edit Save
  const handleSaveEditedStory = async (storyId: string, updatedFields: {
    location: string
    caption: string
    budget?: string
    localTip?: string
  }) => {
    if (!currentUserId) {
      setEditingStory(null)
      router.push("/login?callbackUrl=/stories")
      return
    }

    const res = await fetch(`/api/stories/${storyId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updatedFields),
    })

    if (res.status === 401) {
      setEditingStory(null)
      router.push("/login?callbackUrl=/stories")
      return
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => null)
      const message = errData?.error || "Failed to update story"
      showToast(message)
      throw new Error(message)
    }

    const data = await res.json()
    setStories((prev) =>
      prev.map((s) => {
        if (s.id !== storyId) return s
        return data.story
          ? data.story
          : {
              ...s,
              location: updatedFields.location,
              caption: updatedFields.caption,
              budget: updatedFields.budget || undefined,
              localTip: updatedFields.localTip || undefined,
            }
      })
    )
    setEditingStory(null)
    showToast("Story updated successfully!")
  }

  // Handle Local File Upload
  const fileInputRef = useRef<HTMLInputElement>(null)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    Array.from(files).forEach((file) => {
      const isVideo = file.type.startsWith("video/")
      const reader = new FileReader()
      reader.onload = (loadEvent) => {
        const result = loadEvent.target?.result as string
        if (result) {
          setMediaList((prev) => [...prev, { type: isVideo ? "video" : "image", url: result }])
        }
      }
      reader.readAsDataURL(file)
    })
    e.target.value = ""
  }

  // Handle Form Submission
  const handlePublishStory = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    if (!currentUserId) {
      router.push("/login?callbackUrl=/stories")
      return
    }

    if (!locationInput.trim()) {
      setFormError("Please select or enter a destination.")
      return
    }

    if (!captionInput.trim()) {
      setFormError("Please write your travel experience caption.")
      return
    }

    // Automatically match curated destination photography if user didn't pick a custom file
    const matchedOption = MODAL_DESTINATION_OPTIONS.find(
      (opt) =>
        opt.value === locationInput.trim() ||
        locationInput.toLowerCase().includes(opt.label.toLowerCase())
    )
    const submissionMedia: StoryMedia[] =
      mediaList.length > 0
        ? mediaList
        : [
            {
              type: "image",
              url:
                matchedOption?.coverUrl ||
                "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1200&q=80",
            },
          ]

    setIsSubmitting(true)

    try {
      const payload = {
        location: locationInput.trim(),
        caption: captionInput.trim(),
        budget: budgetInput.trim() || undefined,
        localTip: localTipInput.trim() || undefined,
        media: submissionMedia,
        userBadge: userBadgeInput,
      }

      const res = await fetch("/api/stories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (res.status === 401) {
        router.push("/login?callbackUrl=/stories")
        return
      }

      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || "Failed to publish story")
      }

      const newStory: CommunityStory = await res.json()

      // Track newly published story in session and prepend to feed
      setSessionCreatedIds((prev) => new Set(prev).add(newStory.id))
      setStories((prev) => [newStory, ...prev])
      setIsCreateModalOpen(false)
      setLocationInput("Rishikesh, Uttarakhand")
      setCaptionInput("")
      setBudgetInput("")
      setLocalTipInput("")
      setMediaList([])
      showToast("🎉 Your travel story has been published to the community!")
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Something went wrong while publishing."
      setFormError(message)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Filter & Search Logic (applies search/ring/category filters)
  const filteredStories = stories.filter((story) => {
    const query = searchQuery.toLowerCase().trim()
    let matchesSearch = true

    if (query) {
      const matchLocation = story.location?.toLowerCase().includes(query) ?? false
      const matchAuthor = story.userName?.toLowerCase().includes(query) ?? false
      const matchCaption = story.caption?.toLowerCase().includes(query) ?? false
      const matchPackage = story.packageTitle?.toLowerCase().includes(query) ?? false
      const matchTags = Array.isArray(story.tags)
        ? story.tags.some((tag) => tag.toLowerCase().includes(query))
        : false
      const matchBudget = story.budget?.toLowerCase().includes(query) ?? false
      const matchLocalTip = story.localTip?.toLowerCase().includes(query) ?? false

      matchesSearch =
        matchLocation ||
        matchAuthor ||
        matchCaption ||
        matchPackage ||
        matchTags ||
        matchBudget ||
        matchLocalTip
    }

    const matchesDestination =
      selectedDestination === "all" ||
      story.location?.toLowerCase().includes(selectedDestination.toLowerCase()) ||
      (Array.isArray(story.tags) &&
        story.tags.some((t) =>
          t.toLowerCase().includes(selectedDestination.toLowerCase())
        ))

    const matchesTag =
      selectedTag === "all" ||
      (selectedTag === "adventure" &&
        (story.tags?.includes("Adventure") ||
          story.location.toLowerCase().includes("rishikesh"))) ||
      (selectedTag === "beach" &&
        (story.tags?.includes("OceanLover") ||
          story.tags?.includes("Bali") ||
          story.location.toLowerCase().includes("bali") ||
          story.location.toLowerCase().includes("maldives") ||
          story.location.toLowerCase().includes("kerala"))) ||
      (selectedTag === "mountains" &&
        (story.tags?.includes("SwissAlps") ||
          story.tags?.includes("Matterhorn") ||
          story.location.toLowerCase().includes("swiss") ||
          story.location.toLowerCase().includes("zermatt"))) ||
      (selectedTag === "guides" && story.userBadge === "Local Guide")

    return matchesSearch && matchesDestination && matchesTag
  })

  // Sort Logic: session creations first, then high-engagement traveler stories by default
  const sortedStories = [...filteredStories].sort((a, b) => {
    const aSession = sessionCreatedIds.has(a.id)
    const bSession = sessionCreatedIds.has(b.id)
    if (aSession !== bSession) return aSession ? -1 : 1

    if (activeTab === "trending") {
      return b.likesCount - a.likesCount
    }

    const priorityDiff = getCreatorPriority(a) - getCreatorPriority(b)
    if (priorityDiff !== 0) return priorityDiff

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans pb-28">
      {/* Toast Notification (Positioned cleanly above mobile bottom navigation) */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 md:bottom-6 right-4 sm:right-6 z-[60] bg-slate-900 text-white text-xs font-semibold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-bottom-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-0 sm:px-6 lg:px-8 pt-2 sm:py-6">
        {/* ── Breadcrumb Navigation (Desktop >= md) ── */}
        <nav
          aria-label="Breadcrumb"
          className="hidden md:flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-3"
        >
          <Link href="/" className="hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
            Home
          </Link>
          <span className="text-slate-300 dark:text-slate-600">/</span>
          <span className="text-slate-700 dark:text-slate-200 font-semibold">
            Travel Community &amp; Stories
          </span>
        </nav>

        {/* ── High-Clarity Desktop Hero Banner (Hidden on mobile < md) ── */}
        <section
          className="hidden md:flex relative w-full h-40 rounded-3xl overflow-hidden items-center justify-between px-8 bg-cover bg-center shadow-sm mb-6 border border-slate-200/80 dark:border-slate-800"
          style={{
            backgroundImage: `url("https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=2000&q=80")`,
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-900/70 to-transparent pointer-events-none" />
          <div className="relative z-10 max-w-xl text-left space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-white text-[11px] font-semibold tracking-wide uppercase backdrop-blur-md border border-white/20">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Real Traveler Journeys</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-heading tracking-tight drop-shadow-md">
              Community Travel Stories 📸
            </h1>
            <p className="text-white/85 text-xs sm:text-sm font-normal drop-shadow-xs line-clamp-1">
              Share your adventures, discover hidden gems, and book journeys inspired by fellow travelers.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsCreateModalOpen(true)}
            className="relative z-10 flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold tracking-wide shadow-lg transition-all active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Share Your Story</span>
          </button>
        </section>

        {/* ── Main 2-Column Desktop Grid Layout ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ══════════════════════════════════════════════════════════
              LEFT / CENTER COLUMN (lg:col-span-8) — Stories Community Feed
          ══════════════════════════════════════════════════════════ */}
          <div className="lg:col-span-8 min-w-0">
            {/* ── 2. CLEAN SEARCH BAR + DEDICATED "+ Post" CTA ── */}
            <div className="flex items-center gap-2.5 px-4 sm:px-0 pt-1 pb-2">
              <div className="flex-1 min-w-0 bg-slate-100/90 dark:bg-slate-800/90 rounded-full px-3.5 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 flex items-center gap-2 border border-slate-200/60 dark:border-slate-700/60 focus-within:border-blue-500 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-blue-500/15 transition-all">
                <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Rishikesh, Bali, tips..."
                  aria-label="Search Rishikesh, Bali, tips"
                  className="w-full min-w-0 bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 outline-none"
                />
                {searchQuery.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded-full transition cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                aria-label="Create Story"
                className="shrink-0 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-full shadow-sm flex items-center gap-1 active:scale-95 transition cursor-pointer min-h-[36px]"
              >
                <span>+ Post</span>
              </button>
            </div>

            {/* ── 3. DESTINATION STORY RINGS (Instagram-Style Story Highlights) ── */}
            <section aria-label="Destination Story Highlights">
              <div className="flex items-center gap-3.5 overflow-x-auto no-scrollbar px-4 sm:px-0 py-2.5 border-b border-slate-100 dark:border-slate-800">
                {DESTINATION_STORY_RINGS.map((ring) => {
                  const isSelected = selectedDestination === ring.id
                  const ringCount = getDestinationRingCount(ring.id, stories)
                  return (
                    <button
                      key={ring.id}
                      type="button"
                      onClick={() =>
                        setSelectedDestination((prev) =>
                          prev === ring.id && ring.id !== "all" ? "all" : ring.id
                        )
                      }
                      aria-pressed={isSelected}
                      aria-label={`Filter stories by ${ring.label}${ringCount > 0 ? ` (${ringCount})` : ""}`}
                      className="shrink-0 flex flex-col items-center cursor-pointer group focus:outline-none"
                    >
                      <div className="relative">
                        <div
                          className={`w-[60px] h-[60px] p-0.5 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-400 transition-all duration-200 ${
                            isSelected
                              ? "ring-2 ring-blue-500/40 ring-offset-2 ring-offset-white dark:ring-offset-slate-950"
                              : "opacity-95 group-hover:opacity-100"
                          }`}
                        >
                          <div className="w-full h-full rounded-full p-[2px] bg-white dark:bg-slate-900 overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element -- Curated destination highlight thumbnails */}
                            <img
                              src={ring.image}
                              alt={ring.label}
                              className="w-full h-full rounded-full object-cover"
                            />
                          </div>
                        </div>
                        {ringCount > 0 && (
                          <span
                            className={`absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full text-[9px] font-bold leading-none border border-white dark:border-slate-900 shadow-xs whitespace-nowrap ${
                              isSelected
                                ? "bg-blue-600 text-white"
                                : "bg-slate-900 text-white dark:bg-slate-700"
                            }`}
                          >
                            {ringCount}
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-[11px] font-semibold mt-1.5 text-center whitespace-nowrap transition-colors ${
                          isSelected
                            ? "text-blue-600 dark:text-blue-400 font-bold"
                            : "text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {ring.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>

            {/* ── 4. SLIM "TRAVEL & EARN ₹1,000" HOOK BANNER (ABOVE FEED) ── */}
            <section
              aria-label="Travel and Earn Creator Reward"
              className="mx-4 sm:mx-0 my-2.5 bg-gradient-to-r from-slate-900 via-blue-900 to-blue-700 rounded-2xl p-3 text-white flex items-center justify-between shadow-md gap-3"
            >
              <div className="min-w-0">
                <span className="text-[10px] font-bold text-amber-300 tracking-wider uppercase block">
                  🎁 CREATOR REWARD
                </span>
                <h2 className="text-xs font-bold text-white mt-0.5">
                  Earn ₹1,000 Wallet Cash
                </h2>
                <p className="text-[11px] text-blue-100 leading-snug">
                  Post your verified trip &amp; hit 100 likes
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-white hover:bg-blue-50 text-blue-900 font-bold text-[11px] px-3 py-1.5 rounded-full shrink-0 active:scale-95 transition cursor-pointer shadow-xs"
              >
                Share Story
              </button>
            </section>

            {/* ── Desktop Sort Toggle Row (Latest Drops vs Trending) ── */}
            <div className="hidden md:flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab("latest")}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    activeTab === "latest"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Latest Drops</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("trending")}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    activeTab === "trending"
                      ? "bg-blue-600 text-white shadow-xs"
                      : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                  }`}
                >
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>Trending</span>
                </button>
              </div>
              <span className="text-xs text-slate-400 font-medium">
                {sortedStories.length} curated stories
              </span>
            </div>

            {/* ── 5. CATEGORY FILTER CHIPS (PROPER SCROLL & PADDING) ── */}
            <div
              role="region"
              aria-label="Category filter chips"
              className="flex items-center gap-2 overflow-x-auto no-scrollbar px-4 sm:px-0 py-1.5"
            >
              {CATEGORY_FILTER_CHIPS.map((chip) => {
                const isActiveChip = selectedTag === chip.id
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setSelectedTag(chip.id)}
                    aria-pressed={isActiveChip}
                    className={
                      isActiveChip
                        ? "bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-semibold px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 cursor-pointer transition"
                        : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-medium px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 cursor-pointer hover:border-slate-300 transition"
                    }
                  >
                    {chip.label}
                  </button>
                )
              })}
            </div>

            {/* ── 6. HIGH-CONVERTING TRAVEL FEED POST STREAM ── */}
            <div className="px-4 sm:px-0 mt-2">
              {sortedStories.length === 0 ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl p-8 sm:p-12 text-center border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2">
                  <Compass className="text-slate-300 dark:text-slate-600 w-12 h-12 mx-auto mb-2 stroke-1" />
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {searchQuery
                      ? `No stories found for "${searchQuery}"`
                      : "No matching community stories"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                    Try switching destination highlights, clearing filters, or share your own trip story!
                  </p>
                  <div className="pt-2 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("")
                        setSelectedDestination("all")
                        setSelectedTag("all")
                      }}
                      className="px-4 py-2 rounded-full border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 cursor-pointer"
                    >
                      Reset Filters
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsCreateModalOpen(true)}
                      className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-sm transition"
                    >
                      Share Story
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4 sm:space-y-6">
                  {sortedStories.map((story) => (
                    <StoryPostCard
                      key={story.id}
                      story={story}
                      currentUserId={currentUserId}
                      isTipSaved={!!savedTips[story.id]}
                      onToggleTipBookmark={() => handleToggleTipBookmark(story.id)}
                      onOpenProfile={(uid) => setProfileUserId(uid)}
                      onEdit={(s) => setEditingStory(s)}
                      onRequestDelete={() => setStoryToDelete(story)}
                      onToggleLike={() => handleToggleLike(story.id)}
                      onToggleBookmark={() => handleToggleBookmark(story.id)}
                      onShare={() => handleShareStory(story)}
                      onOpenComments={(s) => setActiveCommentsStory(s)}
                      onPlanWithAi={() => handlePlanWithAi(story)}
                      onCallHost={(s) => setHostContactStory(s)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ══════════════════════════════════════════════════════════
              RIGHT COLUMN (hidden lg:block lg:col-span-4) — Sticky Desktop Community Sidebar
          ══════════════════════════════════════════════════════════ */}
          <div className="hidden lg:block lg:col-span-4 space-y-5 lg:sticky lg:top-20">
            {/* ── Community Spotlight / Top Verified Guides ── */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-blue-600" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white font-heading">
                    Top Verified Guides
                  </h3>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Community
                </span>
              </div>

              <div className="space-y-3.5">
                {[
                  {
                    id: "user-elena",
                    name: "Elena Rostova",
                    role: "Alpine Guide & Climber",
                    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop",
                  },
                  {
                    id: "user-marcus",
                    name: "Marcus Vance",
                    role: "Southeast Asia Explorer",
                    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop",
                  },
                  {
                    id: "user-aryan",
                    name: "Aryan Raj",
                    role: "Himalayan Rafting Pro",
                    avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=100&h=100&fit=crop",
                  },
                ].map((guide) => (
                  <div key={guide.id} className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setProfileUserId(guide.id)}
                      className="flex items-center gap-2.5 min-w-0 text-left group cursor-pointer"
                    >
                      <SafeAvatar src={guide.avatar} name={guide.name} className="w-9 h-9" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-600 transition-colors">
                            {guide.name}
                          </p>
                          <BadgeCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                        </div>
                        <p className="text-[10px] text-slate-400 truncate">{guide.role}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileUserId(guide.id)}
                      className="px-3 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-600 dark:bg-slate-800 dark:hover:bg-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer shrink-0"
                    >
                      View Profile
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          MODULE 2: INSTAGRAM-STYLE TRAVELER PROFILE MODAL / DRAWER
      ══════════════════════════════════════════════════════════ */}
      {profileUserId && (
        <UserProfileModal
          userId={profileUserId}
          currentUserId={currentUserId}
          onClose={() => setProfileUserId(null)}
          onSelectStory={(storyId) => {
            setProfileUserId(null)
            const el = document.getElementById(storyId)
            if (el) {
              el.scrollIntoView({ behavior: "smooth", block: "center" })
            }
          }}
          onEditStory={(s) => setEditingStory(s)}
          onDeleteStory={(s) => setStoryToDelete(s)}
          onUnauthorized={() => {
            setProfileUserId(null)
            router.push("/login?callbackUrl=/stories")
          }}
          showToast={showToast}
        />
      )}

      {/* ══════════════════════════════════════════════════════════
          MODULE 4: COMMUNITY COMMENTS MODAL / DRAWER
      ══════════════════════════════════════════════════════════ */}
      {activeCommentsStory && (
        <CommentsModal
          story={activeCommentsStory}
          currentUserId={currentUserId}
          currentUserName={currentUserName}
          currentUserAvatar={currentUserAvatar}
          onClose={() => setActiveCommentsStory(null)}
          onUnauthorized={() => {
            setActiveCommentsStory(null)
            router.push("/login?callbackUrl=/stories")
          }}
          onError={(msg) => showToast(msg)}
          onCommentAdded={() => {
            setStories((prev) =>
              prev.map((s) =>
                s.id === activeCommentsStory.id
                  ? { ...s, commentsCount: (s.commentsCount || 0) + 1 }
                  : s
              )
            )
            showToast("Comment posted!")
          }}
        />
      )}

      {/* ══════════════════════════════════════════════════════════
          PART 1: EDIT STORY MODAL
      ══════════════════════════════════════════════════════════ */}
      {editingStory && (
        <EditStoryModal
          story={editingStory}
          onClose={() => setEditingStory(null)}
          onSave={(updated) => handleSaveEditedStory(editingStory.id, updated)}
        />
      )}

      {/* ══════════════════════════════════════════════════════════
          MODULE 3: DELETE CONFIRMATION MODAL
      ══════════════════════════════════════════════════════════ */}
      {storyToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200/80 dark:border-slate-800 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-7 h-7 stroke-[2.2]" />
            </div>
            
            <div className="space-y-1.5">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                Delete Travel Story?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed px-2">
                This post and its travel photos will be permanently removed from the community feed. This action cannot be undone.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStoryToDelete(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteStory}
                disabled={isDeleting}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition active:scale-95 cursor-pointer disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════
          DIRECT HOST CONTACT MODAL (CALL / CHAT)
      ══════════════════════════════════════════════════════════ */}
      {hostContactStory && (
        <HostContactModal
          story={hostContactStory}
          onClose={() => setHostContactStory(null)}
          onSubmitted={() => {
            setHostContactStory(null)
            showToast("Callback request sent to the tour host!")
          }}
        />
      )}

      {/* ══════════════════════════════════════════════════════════
          7. INTERACTIVE "POST STORY" COMPOSER BOTTOM SHEET MODAL
      ══════════════════════════════════════════════════════════ */}
      {isCreateModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-story-modal-title"
          onClick={() => setIsCreateModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh] animate-in slide-in-from-bottom-4 duration-200"
          >
            {/* Mobile drag handle indicator */}
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden shrink-0">
              <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700" />
            </div>

            {/* Modal Header */}
            <div className="px-4 py-3 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <h3
                    id="share-story-modal-title"
                    className="text-sm sm:text-base font-bold text-slate-900 dark:text-white font-heading"
                  >
                    Share Your Travel Story
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Inspire fellow travelers &amp; earn rewards
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                aria-label="Close Share Your Travel Story modal"
                className="min-w-[36px] min-h-[36px] rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form
              onSubmit={handlePublishStory}
              className="p-4 sm:p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] overflow-y-auto space-y-3.5 flex-1"
            >
              {formError && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-xs text-amber-800 dark:text-amber-300 font-medium">
                  {formError}
                </div>
              )}

              {/* Photo / Video Dropzone */}
              <div className="space-y-2">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      fileInputRef.current?.click()
                    }
                  }}
                  className="border-2 border-dashed border-blue-200 dark:border-blue-800/70 bg-blue-50/40 dark:bg-blue-950/30 hover:bg-blue-50/80 rounded-xl p-4 text-center text-xs text-blue-700 dark:text-blue-300 font-medium cursor-pointer transition"
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept="image/*,video/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <div className="w-9 h-9 rounded-full bg-white dark:bg-slate-900 text-blue-600 shadow-xs flex items-center justify-center mx-auto mb-1.5">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                  <p className="font-semibold">
                    Tap to upload travel photos or video clips
                  </p>
                  <p className="text-[10px] text-blue-600/70 dark:text-blue-400/70 mt-0.5">
                    JPG, PNG, WEBP or MP4 • {mediaList.length} attached
                  </p>
                </div>

                {/* Quick Media Presets */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                    Quick add:
                  </span>
                  {SAMPLE_MEDIA_PRESETS.map((preset, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setMediaList((prev) => [
                          ...prev,
                          { type: preset.type, url: preset.url },
                        ])
                        setLocationInput(preset.location)
                      }}
                      className="px-2 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-600 dark:bg-slate-800 text-[10px] font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0 cursor-pointer transition"
                    >
                      + {preset.name}
                    </button>
                  ))}
                </div>

                {/* Media Preview Strip */}
                {mediaList.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto py-1">
                    {mediaList.map((m, idx) => (
                      <div
                        key={idx}
                        className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200 dark:border-slate-700"
                      >
                        {m.type === "video" ? (
                          <div className="w-full h-full bg-slate-800 flex items-center justify-center text-white">
                            <VideoIcon className="w-4 h-4" />
                          </div>
                        ) : (
                          /* eslint-disable-next-line @next/next/no-img-element -- User-uploaded or preset data URLs */
                          <img src={m.url} alt="" className="w-full h-full object-cover" />
                        )}
                        <button
                          type="button"
                          aria-label="Remove attached media"
                          onClick={() =>
                            setMediaList((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="absolute top-1 right-1 p-0.5 rounded-full bg-black/70 text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Destination Selector Dropdown */}
              <div className="space-y-1">
                <label
                  htmlFor="story-destination-select"
                  className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1"
                >
                  <MapPin className="w-3.5 h-3.5 text-blue-600" />
                  <span>Select Destination *</span>
                </label>
                <select
                  id="story-destination-select"
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500 cursor-pointer"
                >
                  {MODAL_DESTINATION_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Story Caption Input */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="story-caption-input"
                    className="text-xs font-bold text-slate-700 dark:text-slate-300"
                  >
                    Your Travel Story *
                  </label>
                  <span className="text-[10px] text-slate-400">
                    {captionInput.length} chars
                  </span>
                </div>
                <textarea
                  id="story-caption-input"
                  required
                  rows={3}
                  placeholder="Share highlights from your trip, best sights, or favorite moments..."
                  value={captionInput}
                  onChange={(e) => setCaptionInput(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500 leading-relaxed resize-none"
                />
              </div>

              {/* Dedicated "#1 Traveler Pro-Tip" Input */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="story-protip-input"
                    className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1"
                  >
                    <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                    <span>Your #1 Traveler Pro-Tip</span>
                  </label>
                  <input
                    id="story-protip-input"
                    type="text"
                    placeholder="e.g. Book the 7 AM morning rafting batch for calmer waters..."
                    value={localTipInput}
                    onChange={(e) => setLocalTipInput(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500"
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="story-budget-input"
                    className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1"
                  >
                    <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Trip Cost / Duration</span>
                  </label>
                  <input
                    id="story-budget-input"
                    type="text"
                    placeholder="e.g. ₹7,999 (3D/2N)"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Author Role Chip Toggle */}
              <div className="flex items-center justify-between text-xs pt-0.5">
                <span className="font-semibold text-slate-600 dark:text-slate-400">
                  Post badge:
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setUserBadgeInput("Verified Traveler")}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                      userBadgeInput === "Verified Traveler"
                        ? "bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300"
                        : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    Verified Traveler
                  </button>
                  <button
                    type="button"
                    onClick={() => setUserBadgeInput("Local Guide")}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                      userBadgeInput === "Local Guide"
                        ? "bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300"
                        : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400"
                    }`}
                  >
                    Local Guide
                  </button>
                </div>
              </div>

              {/* Milestone Tracker Note */}
              <div className="bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 rounded-xl p-3 text-[11px] text-amber-900 dark:text-amber-200 font-medium leading-relaxed">
                🎯 Reach 100 likes on your verified story to automatically unlock ₹1,000 in your Travelytrip Wallet.
              </div>

              {/* Full-Width Primary Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold text-xs py-3 rounded-xl shadow-sm transition active:scale-[0.99] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Publishing...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Publish Story</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// COMPONENT: Single Instagram-Style Story Post Card
// ─────────────────────────────────────────────────────────────
function StoryPostCard({
  story,
  currentUserId,
  isTipSaved,
  onToggleTipBookmark,
  onOpenProfile,
  onEdit,
  onRequestDelete,
  onToggleLike,
  onToggleBookmark,
  onShare,
  onOpenComments,
  onPlanWithAi,
  onCallHost,
}: {
  story: CommunityStory
  currentUserId: string | null
  isTipSaved: boolean
  onToggleTipBookmark: () => void
  onOpenProfile: (userId: string) => void
  onEdit: (story: CommunityStory) => void
  onRequestDelete: () => void
  onToggleLike: () => void
  onToggleBookmark: () => void
  onShare: () => void
  onOpenComments: (story: CommunityStory) => void
  onPlanWithAi: () => void
  onCallHost: (story: CommunityStory) => void
}) {
  const router = useRouter()
  const [currentMediaIdx, setCurrentMediaIdx] = useState(0)
  const [isCaptionExpanded, setIsCaptionExpanded] = useState(false)
  const [showHeartBurst, setShowHeartBurst] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const isOwner = Boolean(currentUserId && story.userId === currentUserId)

  // Close 3-dots menu on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMenuOpen(false)
      }
    }
    if (isMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside)
    }
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [isMenuOpen])

  // Relative Time Formatter (hydrated safely after mount)
  const [nowMs, setNowMs] = useState<number | null>(null)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setNowMs(Date.now()))
    return () => cancelAnimationFrame(frame)
  }, [])

  const getRelativeTime = (isoString: string) => {
    if (nowMs === null) return "Verified"
    const diffHours = Math.round((nowMs - new Date(isoString).getTime()) / (1000 * 60 * 60))
    if (diffHours < 1) return "Just now"
    if (diffHours < 24) return `${diffHours}h ago`
    const days = Math.round(diffHours / 24)
    return `${days}d ago`
  }

  // Double-tap heart animation
  const handleDoubleTap = () => {
    setShowHeartBurst(true)
    setTimeout(() => setShowHeartBurst(false), 800)
    if (!story.isLiked) {
      onToggleLike()
    }
  }

  const currentMedia = story.media[currentMediaIdx] || story.media[0]
  const { titleWithDuration, formattedPrice } = formatCompactPackageInfo(story)
  const bookingHref =
    story.packageSlug || story.packageRefId
      ? `/packages/${story.packageSlug || story.packageRefId}`
      : `/packages?search=${encodeURIComponent(story.location.split(",")[0].trim())}`

  return (
    <article
      id={story.id}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden transition-all duration-200"
    >
      {/* 1. Post Header */}
      <div className="p-3.5 sm:p-4 flex items-center justify-between relative">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (story.userId) onOpenProfile(story.userId)
            }}
            className="shrink-0 group cursor-pointer focus:outline-none"
            title={`View ${story.userName}'s profile`}
          >
            <SafeAvatar src={story.userAvatar} name={story.userName} className="w-9 h-9" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (story.userId) onOpenProfile(story.userId)
                }}
                className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white font-heading hover:text-blue-600 transition-colors truncate text-left cursor-pointer"
              >
                {story.userName}
              </button>
              {story.userBadge === "Local Guide" ? (
                <span className="flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold border border-amber-200/60 shrink-0">
                  <Award className="w-3 h-3 text-amber-600" />
                  <span>Guide</span>
                </span>
              ) : (
                <BadgeCheck className="w-4 h-4 text-blue-600 shrink-0" />
              )}
            </div>

            <Link
              href={bookingHref}
              className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors mt-0.5"
            >
              <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
              <span className="font-medium truncate max-w-[200px] sm:max-w-xs">
                {story.location}
              </span>
            </Link>
          </div>
        </div>

        {/* Right Header Metadata & 3-Dots Menu */}
        <div className="flex items-center gap-1.5 text-slate-400 text-[11px] shrink-0" ref={menuRef}>
          <span className="font-medium">{getRelativeTime(story.createdAt)}</span>
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition cursor-pointer"
              aria-label="Post options"
              title="Post Options"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {isMenuOpen && (
              <div className="absolute right-0 top-7 z-30 w-44 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200/80 dark:border-slate-700 py-1 text-left animate-in fade-in zoom-in-95 duration-150">
                {isOwner ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false)
                        onEdit(story)
                      }}
                      className="w-full px-4 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 transition cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-blue-500" />
                      <span>Edit Story</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false)
                        onRequestDelete()
                      }}
                      className="w-full px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 border-t border-slate-100 dark:border-slate-700 transition cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-slate-500" />
                      <span>Delete Story</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false)
                        onToggleBookmark()
                      }}
                      className="w-full px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 transition cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-slate-500" />
                      <span>Save to Bucket List</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false)
                        onShare()
                      }}
                      className="w-full px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 transition cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-slate-500" />
                      <span>Copy Story Link</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuOpen(false)
                        alert("Story reported to moderators. Thank you for keeping Travelytrip safe.")
                      }}
                      className="w-full px-4 py-2 text-xs font-medium text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-2 border-t border-slate-100 dark:border-slate-700 transition cursor-pointer"
                    >
                      <Flag className="w-3.5 h-3.5 text-slate-400" />
                      <span>Report Post</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2. Compact 4:3 Media Viewer (Above-the-Fold Visibility) */}
      <div className="px-3.5 sm:px-4">
        <div
          onDoubleClick={handleDoubleTap}
          className="aspect-[4/3] w-full rounded-xl overflow-hidden relative bg-slate-950 select-none flex items-center justify-center group"
        >
          {currentMedia?.type === "video" ? (
            <div className="relative w-full h-full flex items-center justify-center">
              <video
                src={currentMedia.url}
                autoPlay
                loop
                muted={isMuted}
                playsInline
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                aria-label={isMuted ? "Unmute video" : "Mute video"}
                className="absolute bottom-2.5 right-2.5 p-2 rounded-full bg-black/60 text-white backdrop-blur-md hover:bg-black/80 transition z-10 cursor-pointer"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          ) : (
            /* eslint-disable-next-line @next/next/no-img-element -- Community uploaded travel photos */
            <img
              src={currentMedia?.url}
              alt={story.location}
              className="w-full h-full object-cover"
            />
          )}

          {/* Top-Left Overlay Pill: Verified Trip */}
          <span className="absolute top-2.5 left-2.5 bg-black/60 backdrop-blur-md text-white text-[10px] font-medium px-2.5 py-1 rounded-full z-10 pointer-events-none">
            ✅ Verified Trip
          </span>

          {/* Top-Right Overlay Pill: Carousel Counter */}
          <span className="absolute top-2.5 right-2.5 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded-full z-10 pointer-events-none font-medium tracking-wider">
            {currentMediaIdx + 1}/{Math.max(1, story.media.length)}
          </span>

          {/* Multi-Photo Carousel Controls */}
          {story.media.length > 1 && (
            <>
              {currentMediaIdx > 0 && (
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={(e) => {
                    e.stopPropagation()
                    setCurrentMediaIdx((prev) => prev - 1)
                  }}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center transition cursor-pointer z-10"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}

              {currentMediaIdx < story.media.length - 1 && (
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={(e) => {
                    e.stopPropagation()
                    setCurrentMediaIdx((prev) => prev + 1)
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-md text-white flex items-center justify-center transition cursor-pointer z-10"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}

              {/* Dot Pagination */}
              <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10">
                {story.media.map((_, i) => (
                  <div
                    key={i}
                    className={`h-1.5 rounded-full transition-all ${
                      currentMediaIdx === i ? "bg-white w-4" : "bg-white/50 w-1.5"
                    }`}
                  />
                ))}
              </div>
            </>
          )}

          {/* Floating Double-Tap Heart Burst */}
          {showHeartBurst && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none animate-in zoom-in fade-in duration-300 z-20">
              <Heart className="w-20 h-20 text-amber-400 fill-amber-400 drop-shadow-2xl scale-125" />
            </div>
          )}
        </div>
      </div>

      {/* 3. Social Engagement Actions, Caption, Pro-Tip & Mini-Booking Strip */}
      <div className="p-3.5 sm:p-4">
        {/* Actions Row */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setShowHeartBurst(true)
                setTimeout(() => setShowHeartBurst(false), 800)
                onToggleLike()
              }}
              aria-label={`Like story (${story.likesCount} likes)`}
              aria-pressed={!!story.isLiked}
              className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-amber-500 transition-colors cursor-pointer group"
            >
              <Heart
                className={`w-5 h-5 transition-transform group-active:scale-125 ${
                  story.isLiked ? "fill-amber-500 text-amber-500" : ""
                }`}
              />
              <span className="text-xs font-bold tabular-nums">{story.likesCount}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenComments(story)}
              aria-label={`Open comments (${story.commentsCount || 0})`}
              className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-blue-600 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-5 h-5" />
              <span className="text-xs font-bold tabular-nums">{story.commentsCount || 0}</span>
            </button>

            <button
              type="button"
              onClick={onShare}
              aria-label="Share story link"
              className="text-slate-700 dark:text-slate-300 hover:text-blue-600 transition-colors cursor-pointer"
              title="Share Story"
            >
              <Share2 className="w-5 h-5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleBookmark}
            aria-label="Save story to bucket list"
            className="text-slate-700 dark:text-slate-300 hover:text-blue-600 transition-colors cursor-pointer"
            title="Save Story"
          >
            <Bookmark className="w-5 h-5" />
          </button>
        </div>

        {/* 4. Caption & Experience Story */}
        <div className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
          <button
            type="button"
            onClick={() => {
              if (story.userId) onOpenProfile(story.userId)
            }}
            className="font-bold mr-1.5 text-slate-900 dark:text-white hover:text-blue-600 cursor-pointer"
          >
            {story.userName}
          </button>
          <span>
            {isCaptionExpanded
              ? story.caption
              : story.caption.length > 135
              ? `${story.caption.slice(0, 135)}...`
              : story.caption}
          </span>
          {story.caption.length > 135 && (
            <button
              type="button"
              onClick={() => setIsCaptionExpanded(!isCaptionExpanded)}
              className="ml-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-semibold cursor-pointer"
            >
              {isCaptionExpanded ? "less" : "more"}
            </button>
          )}
        </div>

        {/* 5. Highlighted "Traveler Pro-Tip" Card (With Save Action) */}
        {story.localTip && (
          <div className="bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 rounded-xl p-2.5 mt-2.5 flex items-start justify-between gap-2">
            <p className="text-[11px] text-slate-800 dark:text-amber-100 leading-relaxed">
              <span className="font-bold text-amber-800 dark:text-amber-300">
                💡 PRO-TIP:
              </span>{" "}
              {story.localTip}
            </p>
            <button
              type="button"
              onClick={onToggleTipBookmark}
              aria-label={isTipSaved ? "Remove saved Pro-Tip" : "Save Pro-Tip"}
              aria-pressed={isTipSaved}
              title={isTipSaved ? "Saved ✓" : "Save Pro-Tip"}
              className={`shrink-0 p-1 rounded-lg transition cursor-pointer active:scale-90 ${
                isTipSaved
                  ? "bg-amber-200/80 text-amber-900 dark:bg-amber-800/70 dark:text-amber-200"
                  : "text-amber-700 hover:bg-amber-100/80 dark:text-amber-400 dark:hover:bg-amber-900/40"
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isTipSaved ? "fill-current" : ""}`} />
            </button>
          </div>
        )}

        {/* 6. Shop-the-Trip Attached Package Strip */}
        <div className="mt-3 bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 rounded-xl p-2.5 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
              {titleWithDuration}
            </h4>
            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
              {formattedPrice}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onPlanWithAi}
              aria-label={`Plan ${story.location} trip with AI`}
              title="Plan with AI"
              className="hidden sm:inline-flex items-center justify-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 hover:bg-blue-50 transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onCallHost(story)}
              aria-label="Call or chat with tour host"
              title="Call / Chat Host"
              className="hidden sm:inline-flex items-center justify-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 transition cursor-pointer"
            >
              <Phone className="w-3.5 h-3.5" />
            </button>
            <Link
              href={bookingHref}
              onClick={(e) => {
                e.preventDefault()
                router.push(bookingHref)
              }}
              className="bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg shadow-sm active:scale-95 transition whitespace-nowrap inline-flex items-center"
            >
              <span>Book Trip →</span>
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}

// ─────────────────────────────────────────────────────────────
// COMPONENT: Edit Story Modal
// ─────────────────────────────────────────────────────────────
function EditStoryModal({
  story,
  onClose,
  onSave,
}: {
  story: CommunityStory
  onClose: () => void
  onSave: (updated: {
    location: string
    caption: string
    budget?: string
    localTip?: string
  }) => Promise<void>
}) {
  const [location, setLocation] = useState(story.location)
  const [caption, setCaption] = useState(story.caption)
  const [budget, setBudget] = useState(story.budget || "")
  const [localTip, setLocalTip] = useState(story.localTip || "")
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!location.trim()) {
      setError("Location cannot be empty.")
      return
    }
    if (!caption.trim()) {
      setError("Caption description cannot be empty.")
      return
    }

    setIsSaving(true)
    setError(null)
    try {
      await onSave({
        location: location.trim(),
        caption: caption.trim(),
        budget: budget.trim() || undefined,
        localTip: localTip.trim() || undefined,
      })
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save updates.")
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
              <Edit3 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                Edit Travel Story
              </h3>
              <p className="text-[11px] text-slate-400">Update your experience, budget and advice</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 flex-1">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 font-medium">
              {error}
            </div>
          )}

          {/* Location Input */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              <span>Destination Location *</span>
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500"
            />
          </div>

          {/* Caption Textarea */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Story Caption / Experience *
              </label>
              <span className="text-[10px] text-slate-400">{caption.length} chars</span>
            </div>
            <textarea
              required
              rows={4}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500 leading-relaxed resize-none"
            />
          </div>

          {/* Budget & Local Tip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-emerald-600" />
                <span>Estimated Budget</span>
              </label>
              <input
                type="text"
                placeholder="e.g. ₹7,500 total"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                <span>Local Pro-Tip</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Visit at dawn"
                value={localTip}
                onChange={(e) => setLocalTip(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Attached Media Notice */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
              Attached Media ({story.media.length} items):
            </span>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {story.media.map((m, i) => (
                <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-slate-700">
                  <Image src={m.url} alt="" fill unoptimized className="object-cover" />
                  <span className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[8px] text-center font-bold uppercase">
                    {m.type}
                  </span>
                </div>
              ))}
            </div>
            <p className="text-[10px] text-slate-400 italic">
              🔒 Media files are locked to preserve community post integrity.
            </p>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-semibold shadow-sm transition active:scale-95 flex items-center gap-1.5 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Save Changes</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// COMPONENT: Instagram-Style User Profile Modal / Drawer
// ─────────────────────────────────────────────────────────────
function UserProfileModal({
  userId,
  currentUserId,
  onClose,
  onSelectStory,
  onEditStory,
  onDeleteStory,
  onUnauthorized,
  showToast,
}: {
  userId: string
  currentUserId: string | null
  onClose: () => void
  onSelectStory: (storyId: string) => void
  onEditStory: (story: CommunityStory) => void
  onDeleteStory: (story: CommunityStory) => void
  onUnauthorized: () => void
  showToast: (msg: string) => void
}) {
  const [profile, setProfile] = useState<UserProfileData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isFollowing, setIsFollowing] = useState(false)
  const [followersCount, setFollowersCount] = useState(0)

  const isOwnProfile = Boolean(
    currentUserId && (userId === currentUserId || profile?.userId === currentUserId)
  )

  useEffect(() => {
    let isMounted = true
    Promise.resolve().then(() => {
      if (isMounted) setIsLoading(true)
    })

    fetch(`/api/users/${encodeURIComponent(userId)}/profile`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load profile")
        return res.json()
      })
      .then((data: UserProfileData) => {
        if (isMounted) {
          setProfile(data)
          setIsFollowing(data.stats.isFollowing)
          setFollowersCount(data.stats.followersCount)
          setIsLoading(false)
        }
      })
      .catch((err) => {
        console.error(err)
        if (isMounted) setIsLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [userId, currentUserId])

  const handleToggleFollow = async () => {
    if (!currentUserId) {
      onUnauthorized()
      return
    }

    const prevFollowing = isFollowing
    const prevFollowersCount = followersCount
    const nextState = !prevFollowing

    setIsFollowing(nextState)
    setFollowersCount(nextState ? prevFollowersCount + 1 : Math.max(0, prevFollowersCount - 1))

    try {
      const res = await fetch(`/api/users/${encodeURIComponent(userId)}/follow`, {
        method: "POST",
      })
      if (res.status === 401) {
        setIsFollowing(prevFollowing)
        setFollowersCount(prevFollowersCount)
        onUnauthorized()
        return
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => null)
        throw new Error(errData?.error || "Follow request failed")
      }
      const data = await res.json()
      setFollowersCount(data.followersCount)
      setIsFollowing(data.isFollowing)
      showToast(
        data.isFollowing
          ? `Following ${profile?.userName || "traveler"}!`
          : `Unfollowed ${profile?.userName || "traveler"}`
      )
    } catch (err) {
      console.error(err)
      setIsFollowing(prevFollowing)
      setFollowersCount(prevFollowersCount)
      showToast(err instanceof Error ? err.message : "Could not update follow status.")
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="max-w-xl w-full bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-7 shadow-2xl border border-slate-200/80 dark:border-slate-800 relative max-h-[92vh] overflow-y-auto">
        
        {/* Top Close Bar */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-4">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            {isOwnProfile ? "Your Traveler Profile" : "Traveler Profile"}
          </span>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-3">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-xs text-slate-400">Loading traveler adventures...</p>
          </div>
        ) : profile ? (
          <div className="space-y-5">
            {/* Profile Identity Row */}
            <div className="flex items-start gap-4">
              <Image
                src={profile.userAvatar}
                alt={profile.userName}
                width={80}
                height={80}
                unoptimized
                className="w-18 h-18 sm:w-20 sm:h-20 rounded-full border-2 border-blue-500/20 p-1 object-cover shrink-0"
              />
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white font-heading">
                    {profile.userName}
                  </h3>
                  <span className="bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-blue-100 dark:border-blue-900/60 shrink-0">
                    {profile.userBadge}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {profile.userBio}
                </p>
              </div>
            </div>

            {/* Social Stats Bar (Instagram-Inspired) */}
            <div className="grid grid-cols-4 gap-2 py-4 my-2 border-y border-slate-100 dark:border-slate-800 text-center">
              <div>
                <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading">
                  {profile.stats.storiesCount}
                </p>
                <p className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                  Stories
                </p>
              </div>
              <div>
                <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading">
                  {profile.stats.placesExplored}
                </p>
                <p className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                  Places
                </p>
              </div>
              <div>
                <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading">
                  {profile.stats.likesReceived}
                </p>
                <p className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                  Likes
                </p>
              </div>
              <div>
                <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading">
                  {followersCount.toLocaleString()}
                </p>
                <p className="text-[10px] sm:text-[11px] font-medium text-slate-400 uppercase tracking-wider">
                  Followers
                </p>
              </div>
            </div>

            {/* Action Buttons: Follow/Following (Only for other travelers; Hidden for own profile) */}
            {!isOwnProfile && (
              <div>
                <button
                  type="button"
                  onClick={handleToggleFollow}
                  className={`w-full py-2.5 rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98 ${
                    isFollowing
                      ? "bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                      : "bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                  }`}
                >
                  {isFollowing ? (
                    <>
                      <UserCheck className="w-4 h-4 text-emerald-600" />
                      <span>Following</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" />
                      <span>Follow</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Stories Section */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{isOwnProfile ? "Your Uploaded Stories" : "Travel Stories Grid"}</span>
                </h4>
                {isOwnProfile && (
                  <span className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                    {profile.stories.length} stories published
                  </span>
                )}
              </div>

              {profile.stories.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4">
                  {isOwnProfile ? "You haven't posted any stories yet. Share your first journey!" : "No public stories uploaded yet."}
                </div>
              ) : isOwnProfile ? (
                /* Own Stories List with quick Edit / Delete management */
                <div className="space-y-2.5">
                  {profile.stories.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 transition-all"
                    >
                      <div
                        onClick={() => onSelectStory(s.id)}
                        className="flex items-center gap-3 min-w-0 cursor-pointer group flex-1"
                      >
                        {s.media[0]?.url ? (
                          <Image
                            src={s.media[0].url}
                            alt={s.location}
                            width={48}
                            height={48}
                            unoptimized
                            className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700 group-hover:scale-105 transition-transform"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-700 shrink-0 border border-slate-200 dark:border-slate-700" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-600 transition-colors">
                            {s.location}
                          </p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                            <span className="flex items-center gap-0.5">
                              <Heart className="w-3 h-3 text-rose-500 fill-rose-500" />
                              <span>{s.likesCount}</span>
                            </span>
                            <span>•</span>
                            <span>{s.budget || "Budget flexible"}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onClose()
                            onEditStory(s)
                          }}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 hover:bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400 flex items-center gap-1 transition cursor-pointer"
                          title="Edit this story"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose()
                            onDeleteStory(s)
                          }}
                          className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 flex items-center gap-1 transition cursor-pointer"
                          title="Delete this story"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                /* 3-Column Stories Grid for other travelers */
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                  {profile.stories.map((s) => {
                    const firstImg = s.media[0]?.url || ""
                    return (
                      <div
                        key={s.id}
                        onClick={() => onSelectStory(s.id)}
                        className="aspect-square rounded-xl overflow-hidden relative group bg-slate-100 dark:bg-slate-800 cursor-pointer"
                      >
                        {firstImg && (
                          <Image
                            src={firstImg}
                            alt={s.location}
                            fill
                            unoptimized
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        )}
                        {/* Hover Overlay */}
                        <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5 text-white text-xs font-semibold p-2 text-center">
                          <div className="flex items-center gap-1">
                            <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                            <span>{s.likesCount}</span>
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-white/80 truncate max-w-full">
                            <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                            <span className="truncate">{s.location.split(",")[0]}</span>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="py-10 text-center text-xs text-slate-400">
            Could not find traveler profile.
          </div>
        )}

      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// COMPONENT: Direct Host Contact Modal (Callback / Inquiry)
// ─────────────────────────────────────────────────────────────
function HostContactModal({
  story,
  onClose,
  onSubmitted,
}: {
  story: CommunityStory
  onClose: () => void
  onSubmitted: () => void
}) {
  const { data: session } = useSession()
  const [name, setName] = useState(session?.user?.name || "")
  const [phone, setPhone] = useState("")
  const [email, setEmail] = useState(session?.user?.email || "")
  const [message, setMessage] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const hostName = story.userName || "Verified Tour Operator"
  const destination = story.location || "Trip Destination"
  const packageTitle = story.packageTitle || `${destination} Adventure Tour`
  const packageHref =
    story.packageSlug || story.packageRefId
      ? `/packages/${story.packageSlug || story.packageRefId}`
      : `/packages?search=${encodeURIComponent(destination.split(",")[0].trim())}`

  const handleRequestCallback = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!name.trim()) {
      setError("Please enter your name.")
      return
    }
    if (!phone.trim() && !email.trim()) {
      setError("Please provide a phone number or email so the host can reach you.")
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "CALLBACK",
          name: name.trim(),
          phone: phone.trim() || undefined,
          email: email.trim() || undefined,
          packageId: story.packageRefId || undefined,
          packageSlug: story.packageSlug || undefined,
          packageTitle,
          destination,
          message:
            message.trim() ||
            `Story inquiry for ${packageTitle} (${destination}) posted by ${hostName}.`,
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => null)
        throw new Error(data?.error || "Could not send inquiry. Please try again.")
      }
      onSubmitted()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send inquiry.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="max-w-sm w-full bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200/80 dark:border-slate-800 space-y-4">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
            <Phone className="w-6 h-6 stroke-[2.2]" />
          </div>
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold border border-emerald-200/60 mt-1">
            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
            <span>Verified Travel Host</span>
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading">
            Contact {hostName}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 px-2">
            Request a direct callback or itinerary quote for {packageTitle} in {destination}.
          </p>
        </div>

        {error && (
          <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs text-rose-700 dark:text-rose-300 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleRequestCallback} className="space-y-2.5">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name *"
            required
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500"
          />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone / WhatsApp number"
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500"
          />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500"
          />
          <textarea
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Dates, group size, or questions (optional)"
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500 resize-none"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition active:scale-95 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>{isSubmitting ? "Sending Request..." : "Request Host Callback"}</span>
          </button>
        </form>

        <div className="text-center space-y-2 pt-1">
          <Link
            href={packageHref}
            onClick={onClose}
            className="block w-full py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
          >
            View Package Details →
          </Link>
          <p className="text-[10px] text-slate-400 dark:text-slate-500 font-medium">
            🔒 Travelytrip Operator Guarantee • Verified Partner Communication
          </p>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition cursor-pointer"
          >
            Cancel & Return
          </button>
        </div>
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────
// COMPONENT: Community Comments Modal / Drawer
// ─────────────────────────────────────────────────────────────
function CommentsModal({
  story,
  currentUserId,
  currentUserName,
  currentUserAvatar,
  onClose,
  onUnauthorized,
  onError,
  onCommentAdded,
}: {
  story: CommunityStory
  currentUserId: string | null
  currentUserName: string
  currentUserAvatar: string
  onClose: () => void
  onUnauthorized: () => void
  onError: (msg: string) => void
  onCommentAdded: (comment: StoryComment) => void
}) {
  const [comments, setComments] = useState<StoryComment[]>([])
  const [loading, setLoading] = useState(true)
  const [commentText, setCommentText] = useState("")
  const [commentError, setCommentError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const commentsEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 60_000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    let isMounted = true
    Promise.resolve().then(() => {
      if (isMounted) setLoading(true)
    })
    fetch(`/api/stories/${story.id}/comments`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted) {
          setComments(data.comments || [])
          setLoading(false)
        }
      })
      .catch((err) => {
        console.error("Failed to load comments:", err)
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [story.id])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUserId) {
      onUnauthorized()
      return
    }
    if (!commentText.trim() || isSubmitting) return

    const text = commentText.trim()
    setCommentError(null)
    setIsSubmitting(true)

    const tempComment: StoryComment = {
      id: `comment-temp-${Date.now()}`,
      storyId: story.id,
      userId: currentUserId,
      userName: currentUserName,
      userAvatar: currentUserAvatar,
      text,
      createdAt: new Date().toISOString(),
    }

    setComments((prev) => [...prev, tempComment])
    setCommentText("")

    try {
      const res = await fetch(`/api/stories/${story.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      })
      if (res.status === 401) {
        setComments((prev) => prev.filter((c) => c.id !== tempComment.id))
        setCommentText(text)
        onUnauthorized()
        return
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => null)
        throw new Error(errData?.error || "Failed to post comment")
      }
      const data = await res.json()
      const savedComment: StoryComment = data.comment || tempComment
      setComments((prev) =>
        prev.map((c) => (c.id === tempComment.id ? savedComment : c))
      )
      onCommentAdded(savedComment)
    } catch (err) {
      console.error("Failed to post comment:", err)
      setComments((prev) => prev.filter((c) => c.id !== tempComment.id))
      setCommentText(text)
      const msg = err instanceof Error ? err.message : "Failed to post comment"
      setCommentError(msg)
      onError(msg)
    } finally {
      setIsSubmitting(false)
      setTimeout(() => {
        commentsEndRef.current?.scrollIntoView({ behavior: "smooth" })
      }, 100)
    }
  }

  const getRelativeTime = (isoString: string) => {
    const diffMin = Math.round((nowMs - new Date(isoString).getTime()) / (1000 * 60))
    if (diffMin < 1) return "Just now"
    if (diffMin < 60) return `${diffMin}m ago`
    const diffHours = Math.round(diffMin / 60)
    if (diffHours < 24) return `${diffHours}h ago`
    const days = Math.round(diffHours / 24)
    return `${days}d ago`
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="max-w-lg w-full bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 flex flex-col max-h-[85vh] sm:max-h-[80vh] overflow-hidden">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
              <MessageCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white font-heading">
                Community Comments ({comments.length})
              </h3>
              <p className="text-[11px] text-slate-400 truncate max-w-[240px] sm:max-w-xs">
                Story by {story.userName} • {story.location}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Comments List */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center space-y-2">
              <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
              <p className="text-xs text-slate-400">Loading conversation...</p>
            </div>
          ) : comments.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto stroke-1" />
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">No comments yet</p>
              <p className="text-[11px] text-slate-400">Be the first traveler to share feedback or ask a question!</p>
            </div>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="flex items-start gap-3">
                <Image
                  src={comment.userAvatar}
                  alt={comment.userName}
                  width={32}
                  height={32}
                  unoptimized
                  className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                />
                <div className="flex-1 bg-slate-50 dark:bg-slate-800/60 rounded-2xl p-3 border border-slate-100 dark:border-slate-800 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {comment.userName}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {getRelativeTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed break-words">
                    {comment.text}
                  </p>
                </div>
              </div>
            ))
          )}
          <div ref={commentsEndRef} />
        </div>

        {/* Sticky Comment Input Bar */}
        {commentError && (
          <div className="mx-3 sm:mx-4 mb-2 p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-[11px] text-rose-700 dark:text-rose-300 font-medium">
            {commentError}
          </div>
        )}
        <form onSubmit={handleSubmit} className="p-3 sm:p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/80 flex items-center gap-2 shrink-0">
          <Image
            src={currentUserAvatar}
            alt={currentUserName}
            width={32}
            height={32}
            unoptimized
            className="w-8 h-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0 hidden sm:block"
          />
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder={
              currentUserId
                ? `Comment as ${currentUserName}...`
                : "Sign in to post a comment..."
            }
            className="flex-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-full px-4 py-2 text-xs text-slate-800 dark:text-slate-200 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={!commentText.trim() || isSubmitting}
            className="px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold transition flex items-center gap-1 shrink-0 cursor-pointer shadow-xs active:scale-95"
          >
            <span>Post</span>
            <Send className="w-3 h-3" />
          </button>
        </form>

      </div>
    </div>
  )
}
