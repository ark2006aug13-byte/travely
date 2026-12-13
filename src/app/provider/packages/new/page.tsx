"use client"

import React, { useState, useId } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  ArrowLeft,
  Plus,
  Trash2,
  UploadCloud,
  Sparkles,
  MapPin,
  Calendar,
  Clock,
  ShieldCheck,
  CheckCircle2,
  X,
  Zap,
  Info,
  Loader2,
  Image as ImageIcon,
  Check,
} from "lucide-react"

// Category options
const CATEGORY_OPTIONS = [
  { id: "Adventure", label: "Adventure", icon: "🏔️" },
  { id: "Heritage", label: "Heritage", icon: "🏰" },
  { id: "Spiritual", label: "Spiritual", icon: "🛕" },
  { id: "Honeymoon/Beach", label: "Honeymoon/Beach", icon: "🏖️" },
  { id: "Weekend Getaway", label: "Weekend Getaway", icon: "🌲" },
]

// Preset Curated Photos for 1-Click Fast Selection
const PHOTO_PRESETS = [
  {
    title: "Mountain & Trek",
    url: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=1000&q=80",
  },
  {
    title: "Varanasi Ghats",
    url: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?w=1000&q=80",
  },
  {
    title: "Heritage Palace",
    url: "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=1000&q=80",
  },
  {
    title: "Maldives Ocean",
    url: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=1000&q=80",
  },
  {
    title: "Goa Beach",
    url: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=1000&q=80",
  },
  {
    title: "Ladakh Monastery",
    url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1000&q=80",
  },
]

interface ItineraryDay {
  day: number
  title: string
  description: string
  stayInfo: string
  meals: string[]
}

interface DepartureBatch {
  startDate: string
  capacity: number
}

export default function NewPackagePage() {
  const router = useRouter()
  const fileInputId = useId()

  // Form State
  const [title, setTitle] = useState("Spiti Valley High Altitude Expedition")
  const [destination, setDestination] = useState("Kaza, Spiti Valley")
  const [country, setCountry] = useState("India")
  const [category, setCategory] = useState("Adventure")
  const [durationDays, setDurationDays] = useState(5)
  const [durationNights, setDurationNights] = useState(4)
  const [pickupPoint, setPickupPoint] = useState("Shimla ISBT / Manali Mall Road")

  // Media
  const [coverPhoto, setCoverPhoto] = useState(
    "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=1000&q=80"
  )
  const [galleryImages, setGalleryImages] = useState<string[]>([
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1000&q=80",
    "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=1000&q=80",
  ])
  const [imageUrlInput, setImageUrlInput] = useState("")

  // Pricing & Price-Lock
  const [basePrice, setBasePrice] = useState(14999)
  const [originalPrice, setOriginalPrice] = useState(19999)
  const [childPrice, setChildPrice] = useState(9999)
  const [enablePriceLock, setEnablePriceLock] = useState(true)

  // Departure Batches
  const [batches, setBatches] = useState<DepartureBatch[]>([
    { startDate: "2026-11-25", capacity: 15 },
    { startDate: "2026-12-05", capacity: 15 },
    { startDate: "2026-12-18", capacity: 12 },
  ])

  // Itinerary
  const [itinerary, setItinerary] = useState<ItineraryDay[]>([
    {
      day: 1,
      title: "Arrival in Shimla & Scenic Kinnaur Highway Drive",
      description: "Morning pickup from Shimla, drive along breathtaking Sutlej river gorges to Kinnaur valley with dinner at apple orchard retreat.",
      stayInfo: "Himalayan Pine Homestay / 3-Star Resort",
      meals: ["Dinner"],
    },
    {
      day: 2,
      title: "Crossing Kunzum Pass to Kaza (High Plateau Entrance)",
      description: "Traverse high altitude mountain passes, visit Kunzum Mata shrine for prayer flags blessings, check-in at Kaza.",
      stayInfo: "Spiti Valley Heritage Hotel",
      meals: ["Breakfast", "Dinner"],
    },
    {
      day: 3,
      title: "Key Monastery & Kibber High Village Exploration",
      description: "Visit the thousand-year-old Key Gompa perched on cliff edge, explore Kibber snow leopard territory, evening butter tea with local monks.",
      stayInfo: "Spiti Valley Heritage Hotel",
      meals: ["Breakfast", "Lunch", "Dinner"],
    },
  ])

  // Inclusions & Exclusions
  const [inclusions, setInclusions] = useState<string[]>([
    "All transfers in sanitized 4x4 Gypsy / Tempo Traveler",
    "4 Nights hotel & boutique homestay accommodation",
    "Daily buffet breakfast & traditional local dinners",
    "Certified Himalayan mountain guide & oxygen backup kit",
    "All Inner Line Permits and state border taxes",
  ])
  const [newInclusion, setNewInclusion] = useState("")

  const [exclusions, setExclusions] = useState<string[]>([
    "Personal expenses, shopping, laundry, and beverage charges",
    "Monastery entry donations and camera/drone permits",
    "Emergency medical evacuation or travel insurance",
  ])
  const [newExclusion, setNewExclusion] = useState("")

  // Submitting & Feedback
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState("")

  // Handlers for Departure Batches
  const addBatch = () => {
    const nextDate = new Date(Date.now() + (batches.length + 1) * 7 * 24 * 60 * 60 * 1000)
    setBatches((prev) => [
      ...prev,
      { startDate: nextDate.toISOString().split("T")[0], capacity: 15 },
    ])
  }

  const removeBatch = (idx: number) => {
    setBatches((prev) => prev.filter((_, i) => i !== idx))
  }

  // Handlers for Itinerary
  const addDay = () => {
    const nextDay = itinerary.length + 1
    setItinerary((prev) => [
      ...prev,
      {
        day: nextDay,
        title: `Day ${nextDay}: Adventure & Sightseeing`,
        description: "Guided local exploration, cultural interactions, and evening group bonfire dinner.",
        stayInfo: "Standard Heritage Resort",
        meals: ["Breakfast", "Dinner"],
      },
    ])
  }

  const removeDay = (idx: number) => {
    setItinerary((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((d, i) => ({ ...d, day: i + 1 }))
    )
  }

  const toggleMeal = (dayIdx: number, meal: string) => {
    setItinerary((prev) =>
      prev.map((d, i) => {
        if (i !== dayIdx) return d
        const exists = d.meals.includes(meal)
        return {
          ...d,
          meals: exists ? d.meals.filter((m) => m !== meal) : [...d.meals, meal],
        }
      })
    )
  }

  // Handlers for Inclusions & Exclusions
  const addInclusion = () => {
    if (!newInclusion.trim()) return
    setInclusions((prev) => [...prev, newInclusion.trim()])
    setNewInclusion("")
  }

  const removeInclusion = (idx: number) => {
    setInclusions((prev) => prev.filter((_, i) => i !== idx))
  }

  const addExclusion = () => {
    if (!newExclusion.trim()) return
    setExclusions((prev) => [...prev, newExclusion.trim()])
    setNewExclusion("")
  }

  const removeExclusion = (idx: number) => {
    setExclusions((prev) => prev.filter((_, i) => i !== idx))
  }

  // Photo handlers
  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim()
    if (!trimmed) return
    if (!trimmed.startsWith("https://") && !trimmed.startsWith("/")) {
      setErrorMessage("Photo URLs must be secure HTTPS links (e.g. https://images.unsplash.com/...) or relative / paths.")
      return
    }
    setErrorMessage("")
    if (!coverPhoto) {
      setCoverPhoto(trimmed)
    } else {
      setGalleryImages((prev) => [...prev, trimmed])
    }
    setImageUrlInput("")
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === "string") {
        if (!coverPhoto) {
          setCoverPhoto(reader.result)
        } else {
          setGalleryImages((prev) => [...prev, reader.result as string])
        }
      }
    }
    reader.readAsDataURL(file)
  }

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage("")

    if (!title.trim() || title.length < 5) {
      setErrorMessage("Please enter a valid Package Title (at least 5 characters).")
      return
    }
    if (!destination.trim()) {
      setErrorMessage("Please enter the Destination City.")
      return
    }
    if (!coverPhoto.trim()) {
      setErrorMessage("Please provide at least a Cover Photo for your package.")
      return
    }
    if (
      !coverPhoto.startsWith("data:") &&
      !coverPhoto.startsWith("/") &&
      !coverPhoto.startsWith("https://")
    ) {
      setErrorMessage("Cover photo must be a public HTTPS URL or selected preset.")
      return
    }
    if (basePrice <= 100) {
      setErrorMessage("Price per person must be at least ₹100.")
      return
    }

    if (batches.length === 0) {
      setErrorMessage("Please add at least one departure batch date.")
      return
    }

    for (let i = 0; i < batches.length; i++) {
      const b = batches[i]
      if (!b.startDate || Number.isNaN(new Date(b.startDate).getTime())) {
        setErrorMessage(`Please provide a valid departure date for Batch #${i + 1}.`)
        return
      }
      if (!b.capacity || b.capacity < 1) {
        setErrorMessage(`Seat capacity must be at least 1 traveler for Batch #${i + 1}.`)
        return
      }
    }

    if (itinerary.length === 0) {
      setErrorMessage("Please add at least 1 day to the itinerary.")
      return
    }

    for (let i = 0; i < itinerary.length; i++) {
      const day = itinerary[i]
      if (!day.title.trim()) {
        setErrorMessage(`Please enter a title for Day ${day.day}.`)
        return
      }
      if (!day.description.trim()) {
        setErrorMessage(`Please describe activities for Day ${day.day}.`)
        return
      }
    }

    if (
      coverPhoto.startsWith("data:") ||
      galleryImages.some((img) => img.startsWith("data:"))
    ) {
      setErrorMessage(
        "Local file uploads are preview-only and cannot be published directly. Please paste a public HTTPS image URL or select one of the preset photos."
      )
      return
    }

    setSubmitting(true)

    try {
      // Build safe images array
      const allImages = [coverPhoto, ...galleryImages].filter(Boolean)
      const validImages = allImages.filter(
        (img) => img.startsWith("https://") || img.startsWith("/")
      )

      const payload = {
        title: title.trim(),
        destination: destination.trim(),
        country: country.trim() || "India",
        category,
        durationDays: Number(durationDays) || 3,
        pricePerPerson: Number(basePrice),
        maxTravelers: batches[0]?.capacity || 20,
        description: `Experience the magic of ${destination} with our curated ${durationDays} Days / ${durationNights} Nights ${category} tour. Includes ${pickupPoint ? `pickup from ${pickupPoint}, ` : ""}accommodations, daily meals, and guided sightseeing.`,
        images: validImages.length > 0 ? validImages : [PHOTO_PRESETS[0].url],
        inclusions: inclusions.length > 0 ? inclusions : ["All transfers", "Hotel stay", "Breakfast"],
        exclusions: exclusions.length > 0 ? exclusions : ["Personal expenses"],
        itinerary: itinerary.map((d) => ({
          day: d.day,
          title: d.title,
          description: d.description + (d.stayInfo ? ` Stay: ${d.stayInfo}.` : ""),
          meals: d.meals,
          activities: [],
        })),
        departureBatches: batches.map((b) => ({
          startDate: b.startDate,
          capacity: Number(b.capacity) || 15,
        })),
      }

      const res = await fetch("/api/provider/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "Failed to create package")
      }

      // Success -> Route back to Provider Dashboard or Packages
      router.push("/provider/packages?packageCreated=true")
    } catch (err: unknown) {
      console.error("Create package error:", err)
      setErrorMessage(
        err instanceof Error ? err.message : "Something went wrong. Please check details and try again."
      )
      setSubmitting(false)
    }
  }

  // Calculate discount percent
  const discountPercent =
    originalPrice > basePrice
      ? Math.round(((originalPrice - basePrice) / originalPrice) * 100)
      : 0

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 pb-20">
      {/* Top Header Bar */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link
            href="/provider/dashboard"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Provider Dashboard</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 hidden sm:inline font-sans">
              B2B2C Verified Provider Workflow • Package Publishing
            </span>
            <button
              onClick={handleSubmit}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm shadow-blue-500/20 active:scale-95 transition-all cursor-pointer disabled:opacity-50 font-sans"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Publishing Tour...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Publish Package</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-heading">
            Create New Tour Package
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 font-sans">
            Build your high-converting tour package with instant ₹999 Price-Lock, departure batches, and real-time live preview.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-6 p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 text-xs font-semibold flex items-center gap-2 font-sans">
            <Info className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 2-COLUMN LAYOUT: Form on Left, Live Traveler Card on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ── LEFT COLUMN: FORM BUILDER (7 Cols) ── */}
          <div className="lg:col-span-7 space-y-8 font-sans">
            {/* 1. Basic Details */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 flex items-center justify-center font-bold text-xs font-sans">
                  1
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                    Basic Package Details
                  </h2>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Tour name, destination, category, and transit pickup point.
                  </p>
                </div>
              </div>

              <div className="space-y-4 font-sans">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-sans">
                    Package Title *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Spiti Valley High Altitude Expedition"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-blue-500 font-sans"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-sans">
                      Destination City & State *
                    </label>
                    <input
                      type="text"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder="e.g. Kaza, Spiti Valley"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-blue-500 font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-sans">
                      Country
                    </label>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="e.g. India"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-blue-500 font-sans"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 font-sans">
                    Tour Category
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORY_OPTIONS.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all font-sans ${
                          category === cat.id
                            ? "bg-blue-600 text-white shadow-xs"
                            : "border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300"
                        }`}
                      >
                        <span>{cat.icon}</span>
                        <span>{cat.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-sans">
                      Duration (Days)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={durationDays}
                      onChange={(e) => setDurationDays(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-blue-500 font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-sans">
                      Duration (Nights)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={durationNights}
                      onChange={(e) => setDurationNights(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-blue-500 font-sans"
                    />
                  </div>

                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-sans">
                      Pickup / Drop Point
                    </label>
                    <input
                      type="text"
                      value={pickupPoint}
                      onChange={(e) => setPickupPoint(e.target.value)}
                      placeholder="e.g. Shimla ISBT"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-blue-500 font-sans"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Media & Photo Upload */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 flex items-center justify-center font-bold text-xs font-sans">
                  2
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                    Media &amp; Photo Gallery
                  </h2>
                  <p className="text-[11px] text-slate-400 font-sans">
                    High-resolution cover photo and multi-image gallery uploader.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                {/* 1-Click Curated Preset Photos */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Quick-Select Curated Cover Photos (1-Click)
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {PHOTO_PRESETS.map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCoverPhoto(preset.url)}
                        className={`relative rounded-xl overflow-hidden aspect-video border-2 transition-all group ${
                          coverPhoto === preset.url
                            ? "border-blue-600 ring-2 ring-blue-600/30"
                            : "border-transparent hover:border-slate-300"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={preset.url}
                          alt={preset.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[9px] font-bold py-0.5 px-1 truncate text-center">
                          {preset.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Drag-and-drop or File upload */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Cover Photo (Primary Hero Image)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="url"
                      value={coverPhoto}
                      onChange={(e) => setCoverPhoto(e.target.value)}
                      placeholder="Paste public image URL (https://...)"
                      className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-blue-500"
                    />
                    <label
                      htmlFor={fileInputId}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <UploadCloud className="w-4 h-4 text-blue-600" />
                      <span>Upload</span>
                    </label>
                    <input
                      id={fileInputId}
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                  {(coverPhoto.startsWith("data:") ||
                    galleryImages.some((img) => img.startsWith("data:"))) && (
                    <p className="mt-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                      Local file upload is preview-only. Replace with a public HTTPS image URL or preset photo before publishing.
                    </p>
                  )}
                </div>

                {/* Additional Gallery Photos */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Add Gallery Images
                  </label>
                  <div className="flex gap-2 mb-3">
                    <input
                      type="url"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      placeholder="Add another image URL to gallery..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold transition-colors"
                    >
                      Add Photo
                    </button>
                  </div>

                  {galleryImages.length > 0 && (
                    <div className="flex flex-wrap gap-2.5">
                      {galleryImages.map((img, idx) => (
                        <div
                          key={idx}
                          className="relative w-20 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 group"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img}
                            alt={`Gallery ${idx}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setGalleryImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center text-[10px] opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Pricing & ₹999 Price-Lock Settings */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center font-bold text-xs">
                  3
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                    Pricing &amp; ₹999 Price-Lock Engine
                  </h2>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Transparent pricing per adult, strike-through MRP, and partial deposit lock settings.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-sans">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-sans">
                    Base Price / Adult (₹) *
                  </label>
                  <div className="relative font-sans">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold font-sans">
                      ₹
                    </span>
                    <input
                      type="number"
                      min={100}
                      step={100}
                      value={basePrice}
                      onChange={(e) => setBasePrice(Number(e.target.value))}
                      className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-blue-500 font-sans"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-sans">
                    Original Price / MRP (₹)
                  </label>
                  <div className="relative font-sans">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold font-sans">
                      ₹
                    </span>
                    <input
                      type="number"
                      min={100}
                      step={100}
                      value={originalPrice}
                      onChange={(e) => setOriginalPrice(Number(e.target.value))}
                      className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-blue-500 font-sans"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 font-sans">
                    Child Price (₹)
                  </label>
                  <div className="relative font-sans">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold font-sans">
                      ₹
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={childPrice}
                      onChange={(e) => setChildPrice(Number(e.target.value))}
                      className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:border-blue-500 font-sans"
                    />
                  </div>
                </div>
              </div>

              {/* Toggle ₹999 Price Lock */}
              <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 space-y-3 font-sans">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <span className="text-xs font-extrabold text-slate-900 dark:text-white font-sans">
                      Enable ₹999 Price-Lock Token
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 font-sans">
                      High Conversion Booster
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEnablePriceLock((prev) => !prev)}
                    className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer font-sans ${
                      enablePriceLock ? "bg-amber-500" : "bg-slate-300 dark:bg-slate-700"
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow-xs transform transition-transform ${
                        enablePriceLock ? "translate-x-5" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                </div>

                {enablePriceLock && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs font-sans">
                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/60 dark:border-amber-900/40">
                      <span className="text-[10px] text-slate-400 block font-semibold font-sans">Traveler Pays Now</span>
                      <span className="text-sm font-black text-amber-600 dark:text-amber-400 font-sans">₹999</span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/60 dark:border-amber-900/40">
                      <span className="text-[10px] text-slate-400 block font-semibold font-sans">Balance Collectable</span>
                      <span className="text-sm font-black text-slate-900 dark:text-white font-sans">
                        ₹{Math.max(0, basePrice - 999).toLocaleString("en-IN")}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/60 dark:border-amber-900/40">
                      <span className="text-[10px] text-slate-400 block font-semibold font-sans">Lock Validity</span>
                      <span className="text-sm font-black text-slate-900 dark:text-white font-sans">48h Prior</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 4. Departure Batches & Seat Inventory */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 flex items-center justify-center font-bold text-xs font-sans">
                    4
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                      Departure Batches &amp; Seat Capacity
                    </h2>
                    <p className="text-[11px] text-slate-400 font-sans">
                      Set upcoming tour dates and maximum group capacity.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={addBatch}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Batch</span>
                </button>
              </div>

              <div className="space-y-3">
                {batches.map((batch, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60"
                  >
                    <span className="text-xs font-extrabold text-slate-400 w-6">
                      #{idx + 1}
                    </span>

                    <div className="flex-1">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Departure Date
                      </label>
                      <input
                        type="date"
                        value={batch.startDate}
                        onChange={(e) => {
                          const val = e.target.value
                          setBatches((prev) =>
                            prev.map((b, i) => (i === idx ? { ...b, startDate: val } : b))
                          )
                        }}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                      />
                    </div>

                    <div className="w-32">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                        Max Seats
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={batch.capacity}
                        onChange={(e) => {
                          const val = Number(e.target.value)
                          setBatches((prev) =>
                            prev.map((b, i) => (i === idx ? { ...b, capacity: val } : b))
                          )
                        }}
                        className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                      />
                    </div>

                    {batches.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeBatch(idx)}
                        className="p-2 text-slate-400 hover:text-red-500 transition-colors mt-4"
                        title="Remove batch"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* 5. Day-by-Day Itinerary Builder */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5 font-sans">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 flex items-center justify-center font-bold text-xs font-sans">
                    5
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                      Day-by-Day Itinerary Builder
                    </h2>
                    <p className="text-[11px] text-slate-400 font-sans">
                      Step-by-step traveler timeline, stays, and included meals.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={addDay}
                  className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer font-sans"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Day</span>
                </button>
              </div>

              <div className="space-y-4 font-sans">
                {itinerary.map((d, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl border border-slate-200/70 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-800/40 space-y-3 font-sans"
                  >
                    <div className="flex items-center justify-between font-sans">
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white font-black text-xs font-sans">
                        Day {d.day}
                      </span>

                      {itinerary.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeDay(idx)}
                          className="text-slate-400 hover:text-red-500 text-xs inline-flex items-center gap-1 font-sans cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>

                    <div>
                      <input
                        type="text"
                        value={d.title}
                        onChange={(e) => {
                          const val = e.target.value
                          setItinerary((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, title: val } : item))
                          )
                        }}
                        placeholder="Day Title (e.g. Arrival in Shimla & Scenic Drive)"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white font-sans"
                      />
                    </div>

                    <div>
                      <textarea
                        rows={2}
                        value={d.description}
                        onChange={(e) => {
                          const val = e.target.value
                          setItinerary((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, description: val } : item))
                          )
                        }}
                        placeholder="Describe key activities, timing, and travel route for this day..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300 font-sans"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 font-sans">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-sans">
                          Stay / Hotel Details
                        </label>
                        <input
                          type="text"
                          value={d.stayInfo}
                          onChange={(e) => {
                            const val = e.target.value
                            setItinerary((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, stayInfo: val } : item))
                            )
                          }}
                          placeholder="e.g. 3-Star Hill Resort / Homestay"
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white font-sans"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-sans">
                          Meals Included
                        </label>
                        <div className="flex items-center gap-1.5 pt-1 font-sans">
                          {["Breakfast", "Lunch", "Dinner"].map((meal) => (
                            <button
                              key={meal}
                              type="button"
                              onClick={() => toggleMeal(idx, meal)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all font-sans cursor-pointer ${
                                d.meals.includes(meal)
                                  ? "bg-emerald-600 text-white"
                                  : "border border-slate-200 dark:border-slate-700 text-slate-500"
                              }`}
                            >
                              {meal}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 6. Inclusions & Exclusions */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-5 font-sans">
              <div className="flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 flex items-center justify-center font-bold text-xs font-sans">
                  6
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                    What&apos;s Included &amp; Excluded
                  </h2>
                  <p className="text-[11px] text-slate-400 font-sans">
                    Transparent deliverables to protect your rating and avoid traveler disputes.
                  </p>
                </div>
              </div>

              {/* Inclusions */}
              <div className="font-sans">
                <label className="block text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-2 font-sans">
                  ✓ What&apos;s Included in Fare
                </label>
                <div className="space-y-2 mb-3">
                  {inclusions.map((inc, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40 text-xs text-slate-800 dark:text-slate-200 font-sans"
                    >
                      <span className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        {inc}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeInclusion(idx)}
                        className="text-slate-400 hover:text-red-500 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 font-sans">
                  <input
                    type="text"
                    value={newInclusion}
                    onChange={(e) => setNewInclusion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addInclusion()
                      }
                    }}
                    placeholder="e.g. All toll taxes and fuel expenses"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-sans"
                  />
                  <button
                    type="button"
                    onClick={addInclusion}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold font-sans cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Exclusions */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 font-sans">
                <label className="block text-xs font-bold text-red-600 dark:text-red-400 mb-2 font-sans">
                  ✕ What&apos;s Excluded
                </label>
                <div className="space-y-2 mb-3 font-sans">
                  {exclusions.map((exc, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-red-50/50 dark:bg-red-950/20 border border-red-200/60 dark:border-red-900/40 text-xs text-slate-800 dark:text-slate-200 font-sans"
                    >
                      <span className="flex items-center gap-2">
                        <X className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        {exc}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeExclusion(idx)}
                        className="text-slate-400 hover:text-red-500 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 font-sans">
                  <input
                    type="text"
                    value={newExclusion}
                    onChange={(e) => setNewExclusion(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addExclusion()
                      }
                    }}
                    placeholder="e.g. Alcohol and personal beverages"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-sans"
                  />
                  <button
                    type="button"
                    onClick={addExclusion}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold font-sans cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Submit Banner */}
            <div className="p-6 rounded-3xl bg-blue-600 text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-xl font-sans">
              <div>
                <h3 className="text-base font-extrabold font-heading">Ready to accept traveler bookings?</h3>
                <p className="text-xs text-blue-100 mt-0.5 font-sans">
                  Your package will go live for travelers upon submission and verification.
                </p>
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-white hover:bg-slate-100 text-blue-600 font-extrabold text-xs shadow-lg active:scale-95 transition-all cursor-pointer disabled:opacity-50 inline-flex items-center justify-center gap-2 font-sans"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Publishing...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Publish Package</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* ── RIGHT COLUMN: LIVE TRAVELER PACKAGE CARD PREVIEW (5 Cols, Sticky) ── */}
          <div className="lg:col-span-5 sticky top-24 space-y-4 font-sans">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 font-sans">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Live Traveler Preview
              </span>
              <span className="text-[11px] font-semibold text-blue-600 font-sans">
                Updates in Real-Time
              </span>
            </div>

            {/* Traveler Card Preview */}
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xl overflow-hidden group font-sans">
              {/* Cover Image */}
              <div className="relative aspect-16/10 bg-slate-100 dark:bg-slate-800 overflow-hidden">
                {coverPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={coverPhoto}
                    alt={title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 font-sans">
                    <ImageIcon className="w-8 h-8 mb-2" />
                    <span className="text-xs">No Cover Photo Uploaded</span>
                  </div>
                )}

                {/* Top Badges */}
                <div className="absolute top-3 left-3 flex items-center gap-1.5 font-sans">
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white backdrop-blur-md shadow-xs">
                    {category}
                  </span>

                  {discountPercent > 0 && (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-500 text-white shadow-xs">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>

                {/* Duration Badge */}
                <div className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-black/70 text-white backdrop-blur-md flex items-center gap-1 font-sans">
                  <Clock className="w-3 h-3" />
                  <span>
                    {durationDays}D / {durationNights}N
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-5 space-y-4 font-sans">
                {/* Destination & Title */}
                <div>
                  <div className="flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 mb-1 font-sans">
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{destination || "Destination City"}</span>
                  </div>

                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white line-clamp-2 font-heading">
                    {title || "Enter tour package title"}
                  </h3>
                </div>

                {/* Next Batch & Capacity */}
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-sans">
                  <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-sans">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span className="font-bold">Next Batch:</span>
                    <span>
                      {batches[0]?.startDate
                        ? new Date(batches[0].startDate).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "Upcoming"}
                    </span>
                  </div>

                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-300 font-sans">
                    {batches[0]?.capacity || 15} Seats
                  </span>
                </div>

                {/* Key Inclusions Sneak Peek */}
                {inclusions.length > 0 && (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Top Inclusions
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {inclusions.slice(0, 3).map((inc, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 truncate max-w-[200px]"
                        >
                          ✓ {inc}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pricing & Booking CTA */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-semibold">Starting from</span>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-xl font-black text-slate-900 dark:text-white">
                        ₹{basePrice.toLocaleString("en-IN")}
                      </span>
                      {originalPrice > basePrice && (
                        <span className="text-xs line-through text-slate-400">
                          ₹{originalPrice.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                  </div>

                  {enablePriceLock ? (
                    <div className="text-right">
                      <span className="inline-block px-3.5 py-2 rounded-xl bg-amber-500 text-white font-extrabold text-xs shadow-xs">
                        Lock @ ₹999
                      </span>
                      <span className="text-[9px] text-amber-600 dark:text-amber-400 block font-bold mt-0.5">
                        Balance due prior
                      </span>
                    </div>
                  ) : (
                    <span className="px-4 py-2 rounded-xl bg-blue-600 text-white font-extrabold text-xs shadow-xs">
                      Book Now
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Feature Callout */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs space-y-2 text-slate-500 dark:text-slate-400">
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Travelytrip Verified Partner Assurance</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Your tour will automatically feature free cancellation badges, ₹999 price lock conversion funnels, and verified partner credibility seals.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
