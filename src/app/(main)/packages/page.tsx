"use client"

import { useState, useEffect, useCallback, Suspense } from "react"
import Link from "next/link"
import { useSearchParams, useRouter } from "next/navigation"
import { 
  MapPin, Clock, Star, Search, ArrowRight, Heart, 
  LayoutGrid, Palmtree, Users, Compass, Award, Calendar, 
  Ship, MoreHorizontal, ChevronDown, Sparkles, ShieldCheck, 
  Headphones, Lock
} from "lucide-react"
import { useWishlist } from "@/context/CartWishlistContext"
import ShareButton from "@/components/ShareButton"

const FILTER_CATEGORIES = [
  { label: "All Packages", value: "", icon: <LayoutGrid className="w-5 h-5" />, color: "text-blue-600 dark:text-blue-400", bg: "bg-blue-500/10 dark:bg-blue-400/10" },
  { label: "Beach Holidays", value: "BEACH", icon: <Palmtree className="w-5 h-5" />, color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-500/10 dark:bg-emerald-400/10" },
  { label: "Family Trips", value: "FAMILY", icon: <Users className="w-5 h-5" />, color: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-500/10 dark:bg-indigo-400/10" },
  { label: "Honeymoon", value: "HONEYMOON", icon: <Heart className="w-5 h-5 fill-current" />, color: "text-rose-500 dark:text-rose-400", bg: "bg-rose-500/10 dark:bg-rose-400/10" },
  { label: "Adventure", value: "ADVENTURE", icon: <Compass className="w-5 h-5 fill-current" />, color: "text-teal-600 dark:text-teal-400", bg: "bg-teal-500/10 dark:bg-teal-400/10" },
  { label: "Luxury Escapes", value: "LUXURY", icon: <Award className="w-5 h-5 fill-current" />, color: "text-amber-500 dark:text-amber-400", bg: "bg-amber-500/10 dark:bg-amber-400/10" },
  { label: "Weekend Getaways", value: "BUDGET", icon: <Calendar className="w-5 h-5" />, color: "text-pink-500 dark:text-pink-400", bg: "bg-pink-500/10 dark:bg-pink-400/10" },
  { label: "Group Tours", value: "GROUP", icon: <Users className="w-5 h-5" />, color: "text-violet-600 dark:text-violet-400", bg: "bg-violet-500/10 dark:bg-violet-400/10" },
  { label: "Cruises", value: "WILDLIFE", icon: <Ship className="w-5 h-5" />, color: "text-sky-600 dark:text-sky-400", bg: "bg-sky-500/10 dark:bg-sky-400/10" },
  { label: "More", value: "CULTURAL", icon: <MoreHorizontal className="w-5 h-5" />, color: "text-gray-500 dark:text-gray-400", bg: "bg-gray-500/10 dark:bg-gray-400/10" },
]

type Package = {
  id: string
  title: string
  slug: string
  description: string
  destination: string
  country: string
  category: string
  durationDays: number
  pricePerPerson: number
  images: string[]
  avgRating: number
  totalReviews: number
  provider: { businessName: string }
}

function PackagesContent() {
  const { wishlist, addToWishlist, removeFromWishlist } = useWishlist()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [packages, setPackages] = useState<Package[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)

  const [search, setSearch] = useState(searchParams.get("search") ?? "")
  const [category, setCategory] = useState(searchParams.get("category") ?? "")
  const [duration, setDuration] = useState(searchParams.get("duration") ?? "")
  const [budget, setBudget] = useState(searchParams.get("budget") ?? "")
  const [sortBy, setSortBy] = useState(searchParams.get("sort") ?? "rating")

  // Travelers selection dropdown states
  const [showTravelers, setShowTravelers] = useState(false)
  const [adults, setAdults] = useState(2)
  const [children, setChildren] = useState(0)

  // Countdown timer for sidebar limited offer
  const [timeLeft, setTimeLeft] = useState({ days: 2, hours: 18, minutes: 45, seconds: 32 })

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 }
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 }
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 }
        if (prev.days > 0) return { days: prev.days - 1, hours: 23, minutes: 59, seconds: 59 }
        return { days: 2, hours: 18, minutes: 45, seconds: 32 }
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const fetchPackages = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (search) params.set("search", search)
    if (category) params.set("category", category)
    if (duration) params.set("duration", duration)
    if (budget) params.set("budget", budget)
    params.set("sort", sortBy)

    try {
      const res = await fetch(`/api/packages?${params.toString()}`)
      const data = await res.json()
      setPackages(data.packages ?? [])
      setTotal(data.total ?? 0)
    } catch (err) {
      console.error("Failed to fetch packages from API", err)
    }
    setLoading(false)
  }, [search, category, duration, budget, sortBy])

  useEffect(() => {
    const timer = setTimeout(fetchPackages, 300)
    return () => clearTimeout(timer)
  }, [fetchPackages])

  const handleTriggerAI = (customMessage?: string) => {
    const msg = customMessage || "Help me plan my next vacation adventure!"
    window.dispatchEvent(new CustomEvent("open-travely-ai", { detail: { message: msg } }))
  }

  const getPackageBadge = (index: number, categoryStr: string) => {
    if (index === 0) return { label: "Bestseller", bg: "bg-orange-500 text-white" }
    if (index === 1) return { label: "Popular", bg: "bg-blue-600 text-white" }
    if (categoryStr === "FAMILY" || index === 2) return { label: "Great for Families", bg: "bg-emerald-600 text-white" }
    if (categoryStr === "LUXURY" || index === 3) return { label: "Luxury", bg: "bg-amber-500 text-white" }
    return null
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-14">
      <div className="max-w-[90rem] mx-auto px-6 py-4">

        {/* ── 1) Hero Header Banner ── */}
        <section 
          className="relative w-full h-[120px] md:h-[160px] rounded-[2rem] overflow-hidden flex flex-col justify-center px-8 md:px-12 bg-cover bg-center shadow-md mb-4"
          style={{ backgroundImage: `url("https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2000&q=80")` }}
        >
          {/* Deep dark gradient overlay for visual clarity */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-black/35 to-transparent pointer-events-none" />
          
          <div className="relative z-10 max-w-xl text-left space-y-1">
            <h1 className="text-2xl md:text-3xl font-black text-white font-heading leading-tight tracking-tight drop-shadow-md flex items-center gap-3">
              Travel Packages 💼
            </h1>
            <p className="text-white/90 text-[11px] md:text-xs leading-relaxed font-semibold drop-shadow-sm">
              Handpicked packages for every kind of traveler. All in one – flights, stays, transfers & more.
            </p>
          </div>
        </section>

        {/* ── 2) Search Bar Widget ── */}
        <div className="max-w-[85rem] mx-auto relative -mt-12 md:-mt-12 z-40 px-4 mb-6">
          <div className="premium-panel rounded-3xl shadow-[var(--shadow-lg)] bg-[var(--surface)]/95 backdrop-blur-xl border border-[var(--border)] p-3 md:p-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              
              {/* Where do you want to go? */}
              <div className="col-span-12 md:col-span-3 flex flex-col px-3 md:border-r border-[var(--border)]">
                <label className="text-[10px] font-extrabold uppercase text-[var(--text-muted)] tracking-wider mb-0.5">Where do you want to go?</label>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Any destination"
                  className="w-full bg-transparent text-sm font-semibold text-[var(--text)] focus:outline-none placeholder-[var(--text-muted)] py-1"
                />
              </div>

              {/* Departure */}
              <div className="col-span-12 md:col-span-2 flex flex-col px-3 md:border-r border-[var(--border)]">
                <label className="text-[10px] font-extrabold uppercase text-[var(--text-muted)] tracking-wider mb-0.5">Departure</label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-[var(--text-secondary)] focus:outline-none py-1 cursor-pointer"
                >
                  <option value="" className="bg-[var(--bg-secondary)] text-[var(--text)]">Anytime</option>
                  <option value="1-3" className="bg-[var(--bg-secondary)] text-[var(--text)]">1-3 Days</option>
                  <option value="4-6" className="bg-[var(--bg-secondary)] text-[var(--text)]">4-6 Days</option>
                  <option value="7-10" className="bg-[var(--bg-secondary)] text-[var(--text)]">7-10 Days</option>
                  <option value="10+" className="bg-[var(--bg-secondary)] text-[var(--text)]">10+ Days</option>
                </select>
              </div>

              {/* Travelers */}
              <div className="col-span-12 md:col-span-3 flex flex-col px-3 md:border-r border-[var(--border)] relative">
                <label className="text-[10px] font-extrabold uppercase text-[var(--text-muted)] tracking-wider mb-0.5">Travelers</label>
                <button
                  onClick={() => setShowTravelers(!showTravelers)}
                  className="w-full bg-transparent text-sm font-semibold text-[var(--text-secondary)] text-left focus:outline-none py-1 cursor-pointer flex justify-between items-center"
                >
                  <span>{adults} Adults, {children} Child</span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-75 text-[var(--text-muted)]" />
                </button>
                {showTravelers && (
                  <div className="absolute left-0 top-full mt-2 w-56 rounded-2xl bg-[var(--elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-lg)] p-4 z-50 animate-in fade-in duration-200">
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-[var(--text)]">Adults</span>
                        <div className="flex items-center gap-2.5">
                          <button 
                            disabled={adults <= 1}
                            onClick={() => setAdults(adults - 1)}
                            className="w-7 h-7 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] font-bold text-sm text-[var(--text)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="text-sm font-bold w-4 text-center">{adults}</span>
                          <button 
                            onClick={() => setAdults(adults + 1)}
                            className="w-7 h-7 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] font-bold text-sm text-[var(--text)] flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-[var(--text)]">Children</span>
                        <div className="flex items-center gap-2.5">
                          <button 
                            disabled={children <= 0}
                            onClick={() => setChildren(children - 1)}
                            className="w-7 h-7 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] font-bold text-sm text-[var(--text)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="text-sm font-bold w-4 text-center">{children}</span>
                          <button 
                            onClick={() => setChildren(children + 1)}
                            className="w-7 h-7 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] font-bold text-sm text-[var(--text)] flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => setShowTravelers(false)}
                      className="w-full mt-4 py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold shadow-sm cursor-pointer"
                    >
                      Done
                    </button>
                  </div>
                )}
              </div>

              {/* Budget */}
              <div className="col-span-12 md:col-span-2 flex flex-col px-3">
                <label className="text-[10px] font-extrabold uppercase text-[var(--text-muted)] tracking-wider mb-0.5">Budget</label>
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full bg-transparent text-sm font-semibold text-[var(--text-secondary)] focus:outline-none py-1 cursor-pointer"
                >
                  <option value="" className="bg-[var(--bg-secondary)] text-[var(--text)]">Any budget</option>
                  <option value="0-15000" className="bg-[var(--bg-secondary)] text-[var(--text)]">Under ₹15,000</option>
                  <option value="15000-30000" className="bg-[var(--bg-secondary)] text-[var(--text)]">₹15k - ₹30k</option>
                  <option value="30000-60000" className="bg-[var(--bg-secondary)] text-[var(--text)]">₹30k - ₹60k</option>
                  <option value="60000+" className="bg-[var(--bg-secondary)] text-[var(--text)]">₹60k+</option>
                </select>
              </div>

              {/* Search Action Button */}
              <div className="col-span-12 md:col-span-2">
                <button
                  onClick={fetchPackages}
                  className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-all shadow-sm hover:shadow flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Search Packages</span>
                </button>
              </div>

            </div>
          </div>
        </div>

        {/* ── 3) Category / Filter Icons Circular Row ── */}
        <section className="mb-4 px-2 overflow-x-auto scrollbar-hide py-1.5">
          <div className="flex gap-6 md:gap-8 justify-start lg:justify-between items-center w-max lg:w-full">
            {FILTER_CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                onClick={() => setCategory(cat.value)}
                className="flex flex-col items-center gap-2 group flex-none cursor-pointer"
              >
                <div className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all [&_svg]:w-4 [&_svg]:h-4 ${
                  category === cat.value
                    ? `border-current shadow-sm scale-105 bg-current/15 ${cat.color}`
                    : `border-transparent hover:border-current/20 ${cat.bg} ${cat.color}`
                }`}>
                  {cat.icon}
                </div>
                <span className={`text-[11px] font-semibold transition-colors ${
                  category === cat.value ? "text-blue-600 dark:text-blue-400 font-bold" : "text-[var(--text-secondary)] group-hover:text-[var(--text)]"
                }`}>
                  {cat.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* ── 4) Sort & Filters Select Dropdowns Pill Row ── */}
        <div className="flex flex-wrap gap-2 mb-4 border-b border-[var(--border)] pb-3.5">
          
          {/* Sorting */}
          <div className="relative">
            <select 
              value={sortBy} 
              onChange={(e) => setSortBy(e.target.value)} 
              className="appearance-none pl-4 pr-8 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-[11px] font-semibold cursor-pointer focus:outline-none focus:border-blue-500 transition-all"
            >
              <option value="rating" className="bg-[var(--bg-secondary)] text-[var(--text)]">⭐ Recommended</option>
              <option value="price_asc" className="bg-[var(--bg-secondary)] text-[var(--text)]">Price: Low to High</option>
              <option value="price_desc" className="bg-[var(--bg-secondary)] text-[var(--text)]">Price: High to Low</option>
              <option value="duration_asc" className="bg-[var(--bg-secondary)] text-[var(--text)]">Shortest First</option>
              <option value="newest" className="bg-[var(--bg-secondary)] text-[var(--text)]">Newest</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none opacity-60 text-[var(--text)]" />
          </div>

          {/* Budget filter indicator */}
          <div className="relative">
            <select 
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="appearance-none pl-4 pr-8 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] text-[11px] font-semibold cursor-pointer focus:outline-none"
            >
              <option value="" className="bg-[var(--bg-secondary)] text-[var(--text)]">Budget: All</option>
              <option value="0-15000" className="bg-[var(--bg-secondary)] text-[var(--text)]">Under ₹15,000</option>
              <option value="15000-30000" className="bg-[var(--bg-secondary)] text-[var(--text)]">₹15k - ₹30k</option>
              <option value="30000-60000" className="bg-[var(--bg-secondary)] text-[var(--text)]">₹30k - ₹60k</option>
              <option value="60000+" className="bg-[var(--bg-secondary)] text-[var(--text)]">₹60k+</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none opacity-60" />
          </div>

          {/* Duration filter indicator */}
          <div className="relative">
            <select 
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="appearance-none pl-4 pr-8 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] text-[11px] font-semibold cursor-pointer focus:outline-none"
            >
              <option value="" className="bg-[var(--bg-secondary)] text-[var(--text)]">Duration: All</option>
              <option value="1-3" className="bg-[var(--bg-secondary)] text-[var(--text)]">1-3 days</option>
              <option value="4-6" className="bg-[var(--bg-secondary)] text-[var(--text)]">4-6 days</option>
              <option value="7-10" className="bg-[var(--bg-secondary)] text-[var(--text)]">7-10 days</option>
              <option value="10+" className="bg-[var(--bg-secondary)] text-[var(--text)]">10+ days</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none opacity-60" />
          </div>

          {/* Dynamic Theme category select */}
          <div className="relative">
            <select 
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="appearance-none pl-4 pr-8 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] text-[11px] font-semibold cursor-pointer focus:outline-none"
            >
              <option value="" className="bg-[var(--bg-secondary)] text-[var(--text)]">Theme: All</option>
              <option value="BEACH" className="bg-[var(--bg-secondary)] text-[var(--text)]">Beach</option>
              <option value="FAMILY" className="bg-[var(--bg-secondary)] text-[var(--text)]">Family</option>
              <option value="HONEYMOON" className="bg-[var(--bg-secondary)] text-[var(--text)]">Honeymoon</option>
              <option value="ADVENTURE" className="bg-[var(--bg-secondary)] text-[var(--text)]">Adventure</option>
              <option value="LUXURY" className="bg-[var(--bg-secondary)] text-[var(--text)]">Luxury</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none opacity-60" />
          </div>

          {/* Inclusions Static pill */}
          <div className="relative">
            <select className="appearance-none pl-4 pr-8 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] text-[11px] font-semibold cursor-pointer focus:outline-none">
              <option className="bg-[var(--bg-secondary)] text-[var(--text)]">Inclusions: All</option>
              <option className="bg-[var(--bg-secondary)] text-[var(--text)]">Flights Included</option>
              <option className="bg-[var(--bg-secondary)] text-[var(--text)]">Hotels Included</option>
              <option className="bg-[var(--bg-secondary)] text-[var(--text)]">Meals Included</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 pointer-events-none opacity-60" />
          </div>
        </div>

        {/* ── 5) Main Packages List grid + Sidebar ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-16">
          
          {/* Left Column: Packages grid */}
          <div className="lg:col-span-9">
            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="rounded-3xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] animate-pulse shadow-sm h-[320px]" />
                ))}
              </div>
            ) : packages.length === 0 ? (
              <div className="text-center py-24 bg-[var(--surface)] border border-[var(--border)] rounded-3xl mx-auto max-w-2xl">
                <p className="text-5xl mb-4 opacity-85">🔍</p>
                <h3 className="text-[var(--text)] text-xl font-bold font-heading mb-2">No packages found</h3>
                <p className="text-[var(--text-secondary)] text-sm mb-6">We couldn't find any trips matching your exact filters.</p>
                <button 
                  onClick={() => { setSearch(""); setCategory(""); setDuration(""); setBudget(""); }} 
                  className="px-6 py-2.5 rounded-full bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition-all cursor-pointer"
                >
                  Clear all filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {packages.map((pkg, index) => {
                  const badge = getPackageBadge(index, pkg.category)
                  const discountPercent = (pkg.pricePerPerson % 15) + 10

                  return (
                    <Link
                      key={pkg.id}
                      href={`/packages/${pkg.slug}`}
                      className="group rounded-3xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent-border-strong)] hover:shadow-lg transition-all duration-300 hover:-translate-y-1.5 flex flex-col h-full"
                    >
                      {/* Image header wrapper */}
                      <div className="relative h-44 md:h-48 overflow-hidden bg-[var(--surface-2)] shrink-0">
                        {pkg.images[0] && (
                          <img
                            src={pkg.images[0]}
                            alt={pkg.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        )}

                        {/* Top-left tag badge or Category badge */}
                        <div className="absolute top-3 left-3">
                          {badge ? (
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border border-white/10 ${badge.bg}`}>
                              {badge.label}
                            </span>
                          ) : (
                            <span className="px-2.5 py-1 rounded-full bg-[var(--overlay-strong)] backdrop-blur-md text-[var(--on-dark)] text-[10px] font-medium border border-[var(--border)] shadow-sm">
                              {pkg.category.charAt(0) + pkg.category.slice(1).toLowerCase()}
                            </span>
                          )}
                        </div>

                        {/* Top-right share button */}
                        <div className="absolute top-3 right-[6rem] z-10">
                          <ShareButton
                            title={pkg.title}
                            description={pkg.description}
                            slug={pkg.slug}
                            iconOnly={true}
                          />
                        </div>

                        {/* Top-right wishlist button */}
                        <button
                          onClick={(e) => {
                            e.preventDefault()
                            e.stopPropagation()
                            const isSaved = wishlist.some((item) => item.id === pkg.id)
                            if (isSaved) {
                              removeFromWishlist(pkg.id)
                            } else {
                              addToWishlist({
                                id: pkg.id,
                                title: pkg.title,
                                slug: pkg.slug,
                                image: pkg.images[0] ?? "",
                                destination: pkg.destination,
                                pricePerPerson: Number(pkg.pricePerPerson),
                                durationDays: pkg.durationDays,
                                avgRating: pkg.avgRating,
                              })
                            }
                          }}
                          className={`absolute top-3 right-[3.8rem] w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md border border-[var(--border)] shadow-sm transition-all cursor-pointer z-10 ${
                            wishlist.some((item) => item.id === pkg.id)
                              ? "bg-red-500/20 border-red-500/20 text-red-500 hover:bg-red-500/30"
                              : "bg-[var(--overlay-strong)] hover:bg-white text-[var(--on-dark)] hover:text-red-500"
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${wishlist.some((item) => item.id === pkg.id) ? "fill-red-500 text-red-500" : ""}`} />
                        </button>

                        {/* Top-right rating badge (Only rating value, no reviews count, matching home page Featured block and preventing overlap) */}
                        <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-[var(--overlay-strong)] backdrop-blur-md border border-[var(--border)] shadow-sm">
                          <Star className="w-3 h-3 text-[var(--warning)] fill-[var(--warning)]" />
                          <span className="text-[var(--on-dark)] text-[10px] font-bold">{pkg.avgRating.toFixed(1)}</span>
                        </div>
                      </div>

                      {/* Card Content body */}
                      <div className="p-4 md:p-5 flex flex-col flex-1">
                        
                        {/* Destination & Country with Star Rating and Reviews Count next to it */}
                        <div className="flex items-center justify-between text-[var(--text-secondary)] text-[10px] font-semibold mb-2">
                          <div className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[var(--accent)]" />
                            <span>{pkg.destination}, {pkg.country}</span>
                          </div>
                          <div className="flex items-center gap-0.5">
                            <Star className="w-2.5 h-2.5 text-[var(--warning)] fill-[var(--warning)]" />
                            <span className="text-[var(--text)] font-bold">{pkg.avgRating.toFixed(1)}</span>
                            <span className="text-[var(--text-muted)] font-normal">({pkg.totalReviews})</span>
                          </div>
                        </div>

                        {/* Title */}
                        <h3 className="text-[var(--text)] font-bold text-sm md:text-base mb-2.5 line-clamp-2 group-hover:text-[var(--accent)] font-heading leading-snug transition-colors">
                          {pkg.title}
                        </h3>

                        {/* Price & Duration row */}
                        <div className="mt-auto">
                          <div className="flex items-end justify-between mb-3.5">
                            <div className="flex items-center gap-1 text-[var(--text-secondary)] text-xs font-medium">
                              <Clock className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                              <span>{pkg.durationDays} days</span>
                            </div>
                            <div className="text-right">
                              <p className="text-[var(--text-muted)] text-[9px] font-bold uppercase tracking-wider mb-0.5">from</p>
                              <p className="text-[var(--text)] font-bold text-base md:text-lg leading-none">
                                ₹{Number(pkg.pricePerPerson).toLocaleString("en-IN")}
                                <span className="text-[var(--text-secondary)] text-[10px] font-medium ml-0.5">/person</span>
                              </p>
                            </div>
                          </div>

                          {/* Footer with Provider & View Details */}
                          <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between">
                            <span className="text-[var(--text-muted)] text-[11px] font-medium truncate pr-3">{pkg.provider.businessName}</span>
                            <div className="text-[var(--accent)] text-[11px] font-bold flex items-center gap-1 group-hover:gap-1.5 transition-all shrink-0">
                              <span>View details</span>
                              <ArrowRight className="w-3 h-3" />
                            </div>
                          </div>
                        </div>

                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>

          {/* Right Column: Sticky Sidebar widgets */}
          <div className="lg:col-span-3 space-y-6 lg:sticky lg:top-24">
            
            {/* Sidebar Widget 1: Chatbot Promo widget */}
            <div className="p-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent-border-strong)] transition-all duration-300 flex flex-row items-center justify-between gap-4 group">
              <div className="flex-1 space-y-2.5">
                <h4 className="text-sm font-bold text-[var(--text)] font-heading leading-tight">
                  Not sure where to go?
                </h4>
                <p className="text-[var(--text-secondary)] text-xs leading-relaxed font-medium">
                  Let AI find the perfect package for you in seconds.
                </p>
                <button 
                  onClick={() => handleTriggerAI("I'm looking for a premium travel recommendation! Find me a package.")}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 fill-white/10" />
                  <span>Try AI Planner</span>
                </button>
              </div>
              <div className="flex-shrink-0">
                <img 
                  src="/robot-assistant.jpg" 
                  alt="Robot Assistant" 
                  className="w-16 h-16 object-contain rounded-2xl border border-[var(--border)] shadow-sm group-hover:scale-105 transition-transform"
                />
              </div>
            </div>

            {/* Sidebar Widget 2: Limited Offer Promo widget */}
            <div className="p-5 rounded-3xl border border-[var(--border)] bg-gradient-to-br from-purple-600/10 via-purple-500/5 to-transparent flex flex-col justify-between group">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-600 text-[9px] font-bold uppercase tracking-wider">
                    ⚡ Limited Time Offer
                  </span>
                </div>
                <h4 className="text-base font-bold text-[var(--text)] font-heading">
                  Weekend Getaways
                </h4>
                <p className="text-[var(--text-secondary)] text-xs leading-relaxed font-medium">
                  Short trips. Big memories. Extra discounts for 2N/3N packages.
                </p>
                <Link 
                  href="/packages?category=BUDGET"
                  className="inline-flex items-center gap-1 text-purple-600 font-bold text-xs hover:translate-x-1 transition-all"
                >
                  Explore Now &rarr;
                </Link>
              </div>

              {/* Graphic illustration */}
              <div className="relative h-28 my-4 rounded-2xl overflow-hidden bg-[var(--surface-2)]">
                <img 
                  src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=800&q=80" 
                  alt="Scenic mountains and travel balloon" 
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
              </div>

              {/* Live countdown timer */}
              <div className="border-t border-[var(--border)] pt-4">
                <p className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-wide mb-2 text-center">Offer ends in</p>
                <div className="flex justify-center items-center gap-2 text-center select-none">
                  
                  {/* Days */}
                  <div>
                    <div className="w-10 py-1 rounded bg-[var(--surface-2)] border border-[var(--border)] text-xs font-black text-[var(--text)] shadow-sm">
                      {timeLeft.days.toString().padStart(2, "0")}
                    </div>
                    <span className="text-[8px] text-[var(--text-muted)] font-bold uppercase mt-0.5 block">Days</span>
                  </div>
                  <span className="text-xs font-bold mb-4">:</span>

                  {/* Hours */}
                  <div>
                    <div className="w-10 py-1 rounded bg-[var(--surface-2)] border border-[var(--border)] text-xs font-black text-[var(--text)] shadow-sm">
                      {timeLeft.hours.toString().padStart(2, "0")}
                    </div>
                    <span className="text-[8px] text-[var(--text-muted)] font-bold uppercase mt-0.5 block">Hrs</span>
                  </div>
                  <span className="text-xs font-bold mb-4">:</span>

                  {/* Minutes */}
                  <div>
                    <div className="w-10 py-1 rounded bg-[var(--surface-2)] border border-[var(--border)] text-xs font-black text-[var(--text)] shadow-sm">
                      {timeLeft.minutes.toString().padStart(2, "0")}
                    </div>
                    <span className="text-[8px] text-[var(--text-muted)] font-bold uppercase mt-0.5 block">Mins</span>
                  </div>
                  <span className="text-xs font-bold mb-4">:</span>

                  {/* Seconds */}
                  <div>
                    <div className="w-10 py-1 rounded bg-[var(--surface-2)] border border-[var(--border)] text-xs font-black text-blue-600 shadow-sm animate-pulse-once">
                      {timeLeft.seconds.toString().padStart(2, "0")}
                    </div>
                    <span className="text-[8px] text-[var(--text-muted)] font-bold uppercase mt-0.5 block">Secs</span>
                  </div>

                </div>
              </div>

            </div>

          </div>
        </div>

        {/* ── 6) Value Proposition Trust Row ── */}
        <section className="py-6 border-y border-[var(--border)] mb-10 overflow-x-auto scrollbar-hide select-none">
          <div className="flex gap-8 justify-start lg:justify-between items-center w-max lg:w-full text-left px-2">
            
            {/* Best Price */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-[var(--text)]">Best Price Guarantee</h5>
                <p className="text-[10px] text-[var(--text-secondary)] font-medium">Find it cheaper? We'll match it</p>
              </div>
            </div>

            {/* Flexible Bookings */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-[var(--text)]">Flexible Bookings</h5>
                <p className="text-[10px] text-[var(--text-secondary)] font-medium">Free cancellation on most packages</p>
              </div>
            </div>

            {/* 24/7 Support */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-[var(--text)]">24/7 Support</h5>
                <p className="text-[10px] text-[var(--text-secondary)] font-medium">We're here to help, always</p>
              </div>
            </div>

            {/* Secure Payments */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-600 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-[var(--text)]">Secure Payments</h5>
                <p className="text-[10px] text-[var(--text-secondary)] font-medium">Your payments are 100% safe</p>
              </div>
            </div>

            {/* Trusted by Millions */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-pink-500/10 text-pink-600 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h5 className="text-xs font-bold text-[var(--text)]">Trusted by Millions</h5>
                <p className="text-[10px] text-[var(--text-secondary)] font-medium">Join 1M+ happy global travelers</p>
              </div>
            </div>

          </div>
        </section>

        {/* ── 7) Custom Quote Bottom Banner ── */}
        <section 
          className="relative rounded-[2rem] overflow-hidden py-10 px-8 md:px-12 bg-cover bg-center text-left shadow-sm flex flex-col justify-center min-h-[160px]"
          style={{ backgroundImage: `url("https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1500&q=80")` }}
        >
          {/* Dark overlay for contrast */}
          <div className="absolute inset-0 bg-blue-900/60 mix-blend-multiply pointer-events-none" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-black/20 pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 w-full">
            <div className="space-y-2">
              <h4 className="text-2xl md:text-3xl font-extrabold text-white font-heading tracking-tight leading-tight">
                Can't find what you're looking for?
              </h4>
              <p className="text-white/85 text-xs md:text-sm font-semibold max-w-xl leading-relaxed">
                Tell us your preference and our travel experts will create a custom package just for you.
              </p>
            </div>
            
            <button 
              onClick={() => handleTriggerAI("I want a custom travel quote! Please create a custom package for me.")}
              className="px-6 py-3 rounded-full bg-white hover:bg-white/95 text-blue-900 font-extrabold text-xs transition-all shadow-md active:scale-95 whitespace-nowrap cursor-pointer shrink-0 self-start md:self-auto"
            >
              Get a Custom Quote &rarr;
            </button>
          </div>
        </section>

      </div>
    </div>
  )
}

export default function PackagesPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
        <div className="text-[var(--text-secondary)] text-sm animate-pulse">
          Loading packages...
        </div>
      </div>
    }>
      <PackagesContent />
    </Suspense>
  )
}