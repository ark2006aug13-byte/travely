"use client"

import { useState, useRef } from "react"
import Link from "next/link"
import { 
  MapPin, 
  Clock, 
  Star, 
  ArrowRight, 
  Search, 
  Shield, 
  Headphones, 
  CreditCard, 
  Sparkles, 
  Play, 
  Calendar, 
  Users, 
  Plane, 
  Building2, 
  Compass, 
  Train, 
  Bus, 
  Luggage,
  Heart,
  ChevronLeft,
  ChevronRight
} from "lucide-react"
import { useWishlist } from "@/context/CartWishlistContext"
import ShareButton from "./ShareButton"

type Destination = {
  name: string
  country: string
  image: string
  category: string
}

type Package = {
  id: string
  title: string
  slug: string
  description: string
  country: string
  destination: string
  category: string
  durationDays: number
  pricePerPerson: number
  images: string[]
  avgRating: number
  totalReviews: number
  provider: {
    businessName: string
  }
}

type Props = {
  session: any
  packages: Package[]
  allDestinations: Destination[]
  heroImages?: string[]
}

export default function LandingPageClient({ session, packages, allDestinations, heroImages = [] }: Props) {
  const { wishlist, addToWishlist, removeFromWishlist } = useWishlist()
  const [activeTab, setActiveTab] = useState("AI Planner")
  const [destinationQuery, setDestinationQuery] = useState("")
  const [checkInDate, setCheckInDate] = useState("12 May, Mon")
  const [checkOutDate, setCheckOutDate] = useState("18 May, Sun")
  const [showTravelersDropdown, setShowTravelersDropdown] = useState(false)
  const [adults, setAdults] = useState(2)
  const [childrenCount, setChildrenCount] = useState(1)
  const [suggestedMsg, setSuggestedMsg] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("ALL")
  
  const destScrollRef = useRef<HTMLDivElement>(null)
  const pkgScrollRef = useRef<HTMLDivElement>(null)

  const categories = [
    { label: "Adventure", icon: "⛰️", slug: "ADVENTURE" },
    { label: "Beach", icon: "🏖️", slug: "BEACH" },
    { label: "Honeymoon", icon: "💑", slug: "HONEYMOON" },
    { label: "Cultural", icon: "🏛️", slug: "CULTURAL" },
    { label: "Wildlife", icon: "🦁", slug: "WILDLIFE" },
    { label: "Pilgrimage", icon: "🛕", slug: "PILGRIMAGE" },
    { label: "Family", icon: "👨‍👩‍👧", slug: "FAMILY" },
    { label: "Budget", icon: "💰", slug: "BUDGET" },
  ]

  const suggestions = [
    "Santorini, Greece",
    "Bali, Indonesia",
    "Goa, India",
    "Manali, India",
    "Kashmir, India",
    "Kerala, India",
    "Paris, France",
    "Maldives",
    "Dubai, UAE",
    "Swiss Alps"
  ]

  const handleSuggestDest = () => {
    const randomDest = suggestions[Math.floor(Math.random() * suggestions.length)]
    setDestinationQuery(randomDest)
    setSuggestedMsg(`Selected ${randomDest}!`)
    setTimeout(() => setSuggestedMsg(""), 2000)
  }

  const handlePlanMyTrip = () => {
    if (activeTab === "AI Planner") {
      const msg = `Help me plan a trip to ${destinationQuery || "a beautiful destination"} from ${checkInDate} to ${checkOutDate} for ${adults} Adults and ${childrenCount} Child.`
      window.dispatchEvent(new CustomEvent("open-travely-ai", { detail: { message: msg } }))
    } else if (activeTab === "Packages") {
      window.location.href = `/packages?search=${encodeURIComponent(destinationQuery)}`
    } else if (activeTab === "Flights") {
      window.location.href = `/flights`
    } else if (activeTab === "Hotels") {
      window.location.href = `/hotels`
    } else {
      alert(`${activeTab} booking is coming soon! Try using the "AI Planner" or "Packages" tab for active travel planning.`)
    }
  }

  const handleTriggerAI = (customMessage?: string) => {
    const msg = customMessage || "Help me plan my next vacation adventure!"
    window.dispatchEvent(new CustomEvent("open-travely-ai", { detail: { message: msg } }))
  }

  const isDomesticCountry = (country?: string | null) => {
    const value = (country ?? "").trim().toLowerCase()
    return value === "india" || value === "in" || value.includes("india")
  }

  const scroll = (ref: React.RefObject<HTMLDivElement | null>, direction: "left" | "right") => {
    if (ref.current) {
      const { scrollLeft, clientWidth } = ref.current
      const offset = direction === "left" ? -clientWidth * 0.75 : clientWidth * 0.75
      ref.current.scrollTo({ left: scrollLeft + offset, behavior: "smooth" })
    }
  }

  // Filter destinations
  const domesticDestinations = allDestinations.filter(d => isDomesticCountry(d.country)).slice(0, 8)
  const internationalDestinations = allDestinations.filter(d => !isDomesticCountry(d.country)).slice(0, 8)

 const fallbackDomestic = [
    { name: "Andaman", image: "https://images.unsplash.com/photo-1559128010-7c1ad6e1b6a5?auto=format&fit=crop&q=80&w=800", cat: "BEACH" },
    { name: "Spiti Valley", image: "https://images.unsplash.com/photo-1614088523326-7a8d4380f9a2?auto=format&fit=crop&q=80&w=800", cat: "ADVENTURE" },
    { name: "Ladakh", image: "https://images.unsplash.com/photo-1506461883276-594a12b11ac3?auto=format&fit=crop&q=80&w=800", cat: "ADVENTURE" },
    { name: "Munnar", image: "https://images.unsplash.com/photo-1593693397690-362bc64ea7d6?auto=format&fit=crop&q=80&w=800", cat: "HONEYMOON" },
    { name: "Udaipur", image: "https://images.unsplash.com/photo-1615836245337-f58471b046a3?auto=format&fit=crop&q=80&w=800", cat: "CULTURAL" },
    { name: "Kashmir", image: "https://images.unsplash.com/photo-1595815771614-adea964566d0?auto=format&fit=crop&q=80&w=800", cat: "LUXURY" },
  ]

  const fallbackInternational = [
    { name: "Cappadocia", image: "https://images.unsplash.com/photo-1641128324972-af3212f0f6bd?auto=format&fit=crop&q=80&w=800", cat: "FAMILY" },
    { name: "Bora Bora", image: "https://images.unsplash.com/photo-1534008897995-27a23e859048?auto=format&fit=crop&q=80&w=800", cat: "BEACH" },
    { name: "Kyoto", image: "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&q=80&w=800", cat: "CULTURAL" },
    { name: "Amalfi Coast", image: "https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&q=80&w=800", cat: "LUXURY" },
    { name: "Santorini", image: "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5f1?auto=format&fit=crop&q=80&w=800", cat: "HONEYMOON" },
    { name: "Swiss Alps", image: "https://images.unsplash.com/photo-1531366936337-775928d00c41?auto=format&fit=crop&q=80&w=800", cat: "ADVENTURE" },
  ]

  const [activeGeoTab, setActiveGeoTab] = useState<"DOMESTIC" | "INTERNATIONAL">("DOMESTIC")

  const displayDestinations = activeGeoTab === "DOMESTIC" 
    ? (domesticDestinations.length > 0 ? domesticDestinations : fallbackDomestic)
    : (internationalDestinations.length > 0 ? internationalDestinations : fallbackInternational)

  const filteredDestinations = displayDestinations.filter(d => {
    if (selectedCategory === "ALL") return true
    return d.cat === selectedCategory || ('category' in d && d.category === selectedCategory)
  })

  return (
    <main className="min-h-screen bg-[var(--bg)] pt-0 font-body">

      {/* ── Hero Section ── */}
      {/* Covers screen till top, left, and right ends (under navbar) */}
      <section className="relative overflow-hidden">
        
        {/* Full-width background image container (increased height to accommodate spacing) */}
        <div className="relative w-full h-[70vh] md:h-[75vh] min-h-[500px] max-h-[700px] flex items-center justify-center bg-[#0a0f1a] shadow-md">
          
          <style>{`
            @keyframes heroSlide {
              0% { opacity: 0; }
              1% { opacity: 1; }
              25% { opacity: 1; }
              26% { opacity: 0; }
              100% { opacity: 0; }
            }
            .hero-slide {
              animation: heroSlide 20s infinite;
              opacity: 0;
            }
            @media (prefers-reduced-motion: reduce) {
              .hero-slide { animation: none; opacity: 1 !important; }
              .hero-slide:not(:first-child) { display: none; }
            }
          `}</style>

          <div className="absolute inset-0">
            {/* Permanent base image */}
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{ backgroundImage: `url(${heroImages[0]})` }}
            />

            {/* Animated overlays */}
            {heroImages.slice(1).map((img, i) => (
              <div
                key={`${img}-${i}`}
                className="absolute inset-0 bg-cover bg-center bg-no-repeat hero-slide"
                style={{
                  backgroundImage: `url(${img})`,
                  animationDelay: `${(i + 1) * 5}s`,
                }}
              />
            ))}
          </div>

          {/* Overlays & Deep bottom fade to page background */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/15 to-black/50 pointer-events-none" />
          <div className="absolute inset-x-0 bottom-0 h-48 md:h-64 bg-gradient-to-t from-[var(--bg)] via-[var(--bg)]/60 to-transparent pointer-events-none" />

          {/* Centered Content with top padding to clear navbar and bottom padding to push text away from search widget */}
          <div className="relative z-10 max-w-4xl mx-auto px-6 text-center space-y-4 pt-28 md:pt-36 pb-20 md:pb-28">
            <h1 className="text-4xl md:text-7xl font-bold text-white font-heading leading-tight tracking-tight drop-shadow-[0_4px_18px_rgba(0,0,0,0.5)]">
              Your Next <br className="md:hidden" />
              <span className="text-[var(--accent-bright)] drop-shadow-sm">Adventure</span> Awaits.
            </h1>
            
            <p className="text-white/90 text-sm md:text-lg leading-relaxed max-w-xl mx-auto font-semibold drop-shadow-md">
              Discover handpicked travel experiences from verified providers. <br className="hidden md:inline" /> Book with confidence, travel with joy.
            </p>
          </div>
        </div>
      </section>

      {/* ── Search Widget ── */}
      {/* Placed overlapping the bottom edge of the rounded hero image wrapper */}
      <div className="max-w-5xl mx-auto relative -mt-16 md:-mt-20 z-40 px-4">
          
          {/* Unified search widget card enclosing tabs and input grid */}
          <div className="premium-panel rounded-[2rem] shadow-[var(--shadow-lg)] bg-[var(--surface)]/95 backdrop-blur-xl border border-[var(--border)]">
            
            {/* Tabs (Inside the white box with a light background and border separator) */}
            <div className="bg-[var(--surface-2)]/40 border-b border-[var(--border)] px-4 md:px-6 py-3 flex flex-wrap gap-2 overflow-x-auto scrollbar-hide rounded-t-[2rem]">
              {[
                { id: "AI Planner", label: "AI Planner", icon: <Sparkles className="w-4 h-4" /> },
                { id: "Packages", label: "Packages", icon: <Luggage className="w-4 h-4" /> },
                { id: "Activities", label: "Activities", icon: <Compass className="w-4 h-4" /> },
                { id: "Flights", label: "Flights", icon: <Plane className="w-4 h-4 rotate-45" /> },
                { id: "Hotels", label: "Hotels", icon: <Building2 className="w-4 h-4" /> },
                { id: "Trains", label: "Trains", icon: <Train className="w-4 h-4" /> },
                { id: "Buses", label: "Buses", icon: <Bus className="w-4 h-4" /> },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold transition-all duration-300 border cursor-pointer select-none ${
                    activeTab === tab.id
                      ? "bg-[var(--accent)] text-white border-[var(--accent)] shadow-md"
                      : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Inputs body */}
            <div className="p-4 md:p-6">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                
                {/* Destination */}
                <div className="col-span-12 md:col-span-6 lg:col-span-3 relative group flex flex-col justify-between">
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] mb-1 px-1">
                    Destination
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      value={destinationQuery}
                      onChange={(e) => setDestinationQuery(e.target.value)}
                      placeholder="Where do you want to go?"
                      className="w-full pl-10 pr-24 py-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 focus:bg-[var(--surface)] text-[var(--text)] placeholder-[var(--text-muted)] text-sm font-semibold transition-all focus:outline-none focus:border-[var(--accent-border-strong)] focus:shadow-sm h-11"
                    />
                    <button 
                      onClick={handleSuggestDest}
                      className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-white text-[10px] font-bold transition-all duration-200 cursor-pointer"
                    >
                      Suggest me
                    </button>
                  </div>
                  {suggestedMsg && (
                    <span className="absolute -bottom-5 left-1 text-[10px] font-bold text-[var(--accent)] animate-fade-in">
                      {suggestedMsg}
                    </span>
                  )}
                </div>

                {/* Check In */}
                <div className="col-span-6 md:col-span-3 lg:col-span-2 flex flex-col justify-between">
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] mb-1 px-1">
                    Check-in
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      value={checkInDate}
                      onChange={(e) => setCheckInDate(e.target.value)}
                      className="w-full pl-8 pr-1 py-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 focus:bg-[var(--surface)] text-[var(--text)] text-xs md:text-sm font-semibold focus:outline-none focus:border-[var(--accent-border-strong)] h-11"
                    />
                  </div>
                </div>

                {/* Check Out */}
                <div className="col-span-6 md:col-span-3 lg:col-span-2 flex flex-col justify-between">
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] mb-1 px-1">
                    Check-out
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      value={checkOutDate}
                      onChange={(e) => setCheckOutDate(e.target.value)}
                      className="w-full pl-8 pr-1 py-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 focus:bg-[var(--surface)] text-[var(--text)] text-xs md:text-sm font-semibold focus:outline-none focus:border-[var(--accent-border-strong)] h-11"
                    />
                  </div>
                </div>

                {/* Travelers */}
                <div className="col-span-12 md:col-span-8 lg:col-span-3 relative flex flex-col justify-between">
                  <label className="block text-[10px] font-extrabold uppercase tracking-wider text-[var(--text-muted)] mb-1 px-1">
                    Travelers
                  </label>
                  <button
                    onClick={() => setShowTravelersDropdown(!showTravelersDropdown)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 hover:bg-[var(--surface)] text-left text-[var(--text)] text-sm font-semibold focus:outline-none focus:border-[var(--accent-border-strong)] transition-all flex items-center justify-between h-11 cursor-pointer"
                  >
                    <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-[var(--text-muted)]" />
                    <span>{adults} Adults, {childrenCount} Child</span>
                  </button>

                  {showTravelersDropdown && (
                    <div className="absolute right-0 top-full mt-2 w-56 rounded-2xl bg-[var(--elevated)] border border-[var(--border-strong)] shadow-[var(--shadow-lg)] p-4 z-50 animate-in fade-in duration-200">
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
                              disabled={childrenCount <= 0}
                              onClick={() => setChildrenCount(childrenCount - 1)}
                              className="w-7 h-7 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] font-bold text-sm text-[var(--text)] flex items-center justify-center disabled:opacity-40 cursor-pointer"
                            >
                              -
                            </button>
                            <span className="text-sm font-bold w-4 text-center">{childrenCount}</span>
                            <button 
                              onClick={() => setChildrenCount(childrenCount + 1)}
                              className="w-7 h-7 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] font-bold text-sm text-[var(--text)] flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>

                      <button 
                        onClick={() => setShowTravelersDropdown(false)}
                        className="w-full mt-4 py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold shadow-sm cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  )}
                </div>

                {/* Plan My Trip action button (same row) */}
                <div className="col-span-12 md:col-span-4 lg:col-span-2 flex flex-col justify-between">
                  <span className="hidden md:block text-[10px] font-extrabold uppercase mb-1 opacity-0 select-none">&nbsp;</span>
                  <button
                    onClick={handlePlanMyTrip}
                    className="w-full py-3 rounded-xl brand-gradient text-[var(--on-accent)] font-bold transition-all duration-300 shadow-[var(--shadow)] hover:shadow-[var(--shadow-lg)] whitespace-nowrap flex items-center justify-center gap-1.5 hover:-translate-y-0.5 cursor-pointer text-xs md:text-sm h-11 animate-pulse-once"
                  >
                    {activeTab === "AI Planner" ? (
                      <>
                        <Sparkles className="w-3.5 h-3.5 fill-white/10" />
                        <span>Plan My Trip</span>
                      </>
                    ) : (
                      <>
                        <Search className="w-3.5 h-3.5" />
                        <span>Search</span>
                      </>
                    )}
                  </button>
                </div>

              </div>
            </div>

          </div>
        </div>

      {/* ── Popular Destinations ── */}
      <section className="pt-16 pb-4 px-6 bg-[var(--surface-2)]/30 border-y border-[var(--border)]">
        <div className="max-w-7xl mx-auto">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10">
            <div>
              <h2 className="text-3xl font-bold text-[var(--text)] font-heading">
                Popular Destinations
              </h2>
              <p className="text-[var(--text-secondary)] text-sm mt-1.5 font-medium">Most searched locations by fellow travelers</p>
            </div>

            <div className="flex items-center gap-4 mt-4 md:mt-0">
              <div className="flex gap-2.5 items-center">
                <button 
                  onClick={() => { setActiveGeoTab("DOMESTIC"); setSelectedCategory("ALL"); }}
                  className={`px-5 py-2 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                    activeGeoTab === "DOMESTIC" 
                      ? "bg-[var(--accent)] text-white border-[var(--accent)] shadow-sm" 
                      : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  Domestic
                </button>
                
                <button 
                  onClick={() => { setActiveGeoTab("INTERNATIONAL"); setSelectedCategory("ALL"); }}
                  className={`px-5 py-2 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                    activeGeoTab === "INTERNATIONAL" 
                      ? "bg-[var(--accent)] text-white border-[var(--accent)] shadow-sm" 
                      : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--border-strong)]"
                  }`}
                >
                  International
                </button>
              </div>

              {/* Slider Arrows */}
              <div className="flex gap-1.5 border border-[var(--border)] rounded-xl p-1 bg-[var(--surface)]">
                <button 
                  onClick={() => scroll(destScrollRef, "left")}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-all cursor-pointer"
                  aria-label="Scroll left"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => scroll(destScrollRef, "right")}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-all cursor-pointer"
                  aria-label="Scroll right"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Sub category filter tabs */}
          <div className="flex gap-2 overflow-x-auto pb-4 mb-6 scrollbar-hide snap-x">
            <button
              onClick={() => setSelectedCategory("ALL")}
              className={`flex-none px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer select-none transition-all ${
                selectedCategory === "ALL"
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
              }`}
            >
              🌍 All Types
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                onClick={() => setSelectedCategory(cat.slug)}
                className={`flex-none px-4 py-1.5 rounded-full text-xs font-semibold border cursor-pointer select-none transition-all ${
                  selectedCategory === cat.slug
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <span>{cat.icon}</span> {cat.label}
              </button>
            ))}
          </div>

          {/* Cards listing — horizontal slider (single row scrollable) */}
          <div 
            ref={destScrollRef}
            className="flex gap-6 overflow-x-auto pb-6 scroll-smooth snap-x snap-mandatory scrollbar-hide [-ms-overflow-style:none] [scrollbar-width:none]"
          >
            {filteredDestinations.length > 0 ? (
              filteredDestinations.map((dest, i) => (
                <Link
                  href={`/packages?search=${encodeURIComponent(dest.name)}`}
                  key={`dest-${i}`}
                  className="flex-none w-[240px] md:w-[280px] group rounded-3xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent-border-strong)] hover:shadow-lg transition-all duration-300 hover:-translate-y-1 snap-start"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-[var(--surface-2)]">
                    <img 
                      src={dest.image} 
                      alt={dest.name} 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" 
                    />
                    
                  </div>
                  
                  <div className="p-4">
                    <h3 className="text-base font-bold text-[var(--text)] font-heading group-hover:text-[var(--accent)] transition-colors">
                      {dest.name}
                    </h3>
                    
                    <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-[var(--border)]">
                      <span className="text-[var(--text-muted)] text-[9px] font-bold uppercase tracking-wide">Starting from</span>
                      <span className="text-xs font-bold text-[var(--accent)]">Browse Deals &rarr;</span>
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div className="w-full py-16 text-center text-[var(--text-secondary)] font-medium bg-[var(--surface)] rounded-3xl border border-dashed border-[var(--border-strong)]">
                No popular destinations listed in this category right now. Click "All Types" to view available deals!
              </div>
            )}
          </div>
        </div>
      </section>
      <section>
        {/* ── Stats Card (Centered block floating below the search container) ── */}
        <div className="max-w-5xl mx-auto mt-2 px-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-[var(--surface)] border border-[var(--border)] rounded-[2rem] p-6 shadow-[var(--shadow)] text-center">
            {[
              { value: "500+", label: "Packages" },
              { value: "12k+", label: "Travelers" },
              { value: "100+", label: "Providers" },
              { value: "4.8★", label: "Avg Rating" },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="text-2xl md:text-3xl font-bold text-[var(--text)] font-heading">{stat.value}</p>
                <p className="text-[var(--text-secondary)] text-xs font-semibold mt-1 uppercase tracking-wider">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Featured Packages ── */}
      <section className="pt-10 pb-2 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-12">
            <div>
              <p className="text-[var(--accent)] text-sm font-bold tracking-[0.2em] uppercase mb-2">Top rated</p>
              <h2 className="text-3xl md:text-4xl font-bold text-[var(--text)] font-heading">Featured Packages</h2>
            </div>
            
            <div className="flex items-center gap-4">
              <Link
                href="/packages"
                className="hidden md:flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors text-sm font-bold"
              >
                View all
                <ArrowRight className="w-4 h-4" />
              </Link>

              {/* Slider Arrows */}
              <div className="flex gap-1.5 border border-[var(--border)] rounded-xl p-1 bg-[var(--surface)]">
                <button 
                  onClick={() => scroll(pkgScrollRef, "left")}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-all cursor-pointer"
                  aria-label="Scroll left"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => scroll(pkgScrollRef, "right")}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-all cursor-pointer"
                  aria-label="Scroll right"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Cards listing — horizontal slider (single row scrollable) */}
          <div 
            ref={pkgScrollRef}
            className="flex gap-8 overflow-x-auto pb-6 scroll-smooth snap-x snap-mandatory scrollbar-hide [-ms-overflow-style:none] [scrollbar-width:none]"
          >
            {packages.map((pkg) => (
              <Link
                key={pkg.id}
                href={`/packages/${pkg.slug}`}
                className="flex-none w-[260px] md:w-[310px] group rounded-3xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent-border-strong)] hover:shadow-[var(--shadow-lg)] transition-all duration-300 hover:-translate-y-1.5 flex flex-col h-full snap-start"
              >
                {/* Image */}
                <div className="relative h-44 md:h-48 overflow-hidden bg-[var(--surface-2)] shrink-0">
                  {pkg.images[0] && (
                    <img
                      src={pkg.images[0]}
                      alt={pkg.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                  {/* Category badge */}
                  <div className="absolute top-3 left-3">
                    <span className="px-2.5 py-1 rounded-full bg-[var(--overlay-strong)] backdrop-blur-md text-[var(--on-dark)] text-[10px] font-medium border border-[var(--border)] shadow-sm">
                      {pkg.category.charAt(0) + pkg.category.slice(1).toLowerCase()}
                    </span>
                  </div>
                  {/* Share button overlay */}
                  <div className="absolute top-3 right-[6rem] z-10">
                    <ShareButton
                      title={pkg.title}
                      description={pkg.description}
                      slug={pkg.slug}
                      iconOnly={true}
                    />
                  </div>

                  {/* Wishlist toggle button overlay */}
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
                    title={wishlist.some((item) => item.id === pkg.id) ? "Remove from Wishlist" : "Add to Wishlist"}
                  >
                    <Heart className={`w-3.5 h-3.5 ${wishlist.some((item) => item.id === pkg.id) ? "fill-red-500 text-red-500" : ""}`} />
                  </button>

                  {/* Rating */}
                  <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-full bg-[var(--overlay-strong)] backdrop-blur-md border border-[var(--border)] shadow-sm">
                    <Star className="w-3 h-3 text-[var(--warning)] fill-[var(--warning)]" />
                    <span className="text-[var(--on-dark)] text-[10px] font-bold">{pkg.avgRating.toFixed(1)}</span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4 md:p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-1 text-[var(--text-secondary)] text-[10px] font-medium mb-2">
                    <MapPin className="w-3 h-3 text-[var(--accent)]" />
                    <span>{pkg.destination}, {pkg.country}</span>
                  </div>

                  <h3 className="text-[var(--text)] font-bold text-sm md:text-base mb-2.5 line-clamp-2 group-hover:text-[var(--accent)] font-heading leading-snug transition-colors">
                    {pkg.title}
                  </h3>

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

                    <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between">
                      <span className="text-[var(--text-muted)] text-[11px] font-medium truncate pr-3">{pkg.provider.businessName}</span>
                      <span className="text-[var(--accent)] text-[11px] font-bold flex items-center gap-1 group-hover:gap-1.5 transition-all shrink-0">
                        View details
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-12 text-center md:hidden">
            <Link href="/packages"
              className="inline-flex items-center justify-center gap-2 w-full py-4 rounded-2xl border border-[var(--border)] text-[var(--text)] bg-[var(--surface)] hover:bg-[var(--surface-2)] transition-all text-sm font-bold shadow-sm">
              View all packages
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ── AI Assistant Info Cards (4 columns) ── */}
      <section className="pt-4 pb-20 px-6 border-t border-[var(--border)] bg-gradient-to-t from-[var(--surface-2)]/40 to-transparent">
        <div className="max-w-7xl mx-auto">
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            
            {/* Card 1: AI Trip Planner */}
            <div className="p-4 md:p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent-border-strong)] hover:shadow-lg transition-all duration-300 flex flex-row items-center gap-4 justify-between group relative overflow-hidden">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Sparkles className="w-4 h-4 fill-[var(--accent-soft)]" />
                  </div>
                  <h3 className="text-sm md:text-base font-bold text-[var(--text)] font-heading">AI Planner</h3>
                </div>
                <p className="text-[var(--text-secondary)] text-[11px] md:text-xs leading-relaxed font-medium">
                  Craft your custom travel itinerary using our AI helper.
                </p>
                <button 
                  onClick={() => handleTriggerAI("I want to try the AI Trip Planner chatbot! Plan a 3-day beach getaway.")}
                  className="inline-flex items-center gap-1.5 text-[var(--accent)] font-bold text-[10px] md:text-xs hover:translate-x-1 transition-all cursor-pointer"
                >
                  Try AI Planner &rarr;
                </button>
              </div>

              {/* Bot image from public folder */}
              <div className="flex-shrink-0">
                <img 
                  src="/robot-assistant.jpg" 
                  alt="AI Assistant Robot" 
                  className="w-14 h-14 object-contain rounded-xl border border-[var(--border)] shadow-sm group-hover:scale-105 transition-all duration-300"
                />
              </div>
            </div>

            {/* Card 2: Smart Savings */}
            <div className="p-4 md:p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent-border-strong)] hover:shadow-lg transition-all duration-300 flex flex-row items-center gap-4 justify-between group">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-green-500/10 text-green-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Shield className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm md:text-base font-bold text-[var(--text)] font-heading">Smart Savings</h3>
                </div>
                <p className="text-[var(--text-secondary)] text-[11px] md:text-xs leading-relaxed font-medium">
                  Get real-time price comparison alerts & secret discounts.
                </p>
                <Link 
                  href="/packages"
                  className="inline-flex items-center gap-2 text-green-600 font-bold text-[10px] md:text-xs hover:translate-x-1 transition-all"
                >
                  Explore Deals &rarr;
                </Link>
              </div>

              {/* Piggy bank SVG or visual */}
              <div className="flex-shrink-0">
                <div className="w-14 h-14 bg-green-500/5 text-green-600 border border-green-500/15 rounded-xl flex items-center justify-center shadow-inner font-extrabold text-xl select-none">
                  💰
                </div>
              </div>
            </div>

            {/* Card 3: Flexible Payments */}
            <div className="p-4 md:p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent-border-strong)] hover:shadow-lg transition-all duration-300 flex flex-row items-center gap-4 justify-between group">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-orange-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <CreditCard className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm md:text-base font-bold text-[var(--text)] font-heading">Flexible Pay</h3>
                </div>
                <p className="text-[var(--text-secondary)] text-[11px] md:text-xs leading-relaxed font-medium">
                  Travel now and pay in installments with flexible EMIs.
                </p>
                <Link 
                  href="/about"
                  className="inline-flex items-center gap-2 text-orange-600 font-bold text-[10px] md:text-xs hover:translate-x-1 transition-all"
                >
                  Learn More &rarr;
                </Link>
              </div>

              {/* Suitcase/Wallet emoji visual */}
              <div className="flex-shrink-0">
                <div className="w-14 h-14 bg-orange-500/5 text-orange-600 border border-orange-500/15 rounded-xl flex items-center justify-center shadow-inner font-extrabold text-xl select-none">
                  💼
                </div>
              </div>
            </div>

            {/* Card 4: Trusted by Millions */}
            <div className="p-4 md:p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent-border-strong)] hover:shadow-lg transition-all duration-300 flex flex-row items-center gap-4 justify-between group">
              <div className="flex-1 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Users className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm md:text-base font-bold text-[var(--text)] font-heading">Trusted</h3>
                </div>
                <p className="text-[var(--text-secondary)] text-[11px] md:text-xs leading-relaxed font-medium">
                  Join a community of 1M+ active, happy global travelers.
                </p>
                <Link 
                  href="/stories"
                  className="inline-flex items-center gap-2 text-purple-600 font-bold text-[10px] md:text-xs hover:translate-x-1 transition-all"
                >
                  Read Stories &rarr;
                </Link>
              </div>

              {/* Metric display & avatars */}
              <div className="flex-shrink-0">
                <div className="w-14 h-14 bg-purple-500/5 text-purple-600 border border-purple-500/15 rounded-xl flex flex-col items-center justify-center shadow-inner font-black text-xs select-none">
                  <span className="text-sm font-extrabold leading-none">1M+</span>
                  <span className="text-[8px] opacity-75 mt-0.5 leading-none">Users</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ── Trustpilot Review Banner ── */}
      <section className="py-8 bg-[var(--surface)] border-b border-[var(--border)] text-center">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-2 md:gap-4 text-sm font-semibold text-[var(--text)]">
          <span>Trusted by 1M+ Customers</span>
          <span className="text-[var(--text-muted)]">|</span>
          <span className="text-green-600">Excellent</span>
          <div className="flex gap-1 text-white">
            {[1, 2, 3, 4, 5].map((s) => (
              <span key={s} className="w-5 h-5 bg-green-500 flex items-center justify-center text-[10px] rounded-sm">★</span>
            ))}
          </div>
          <span className="text-[var(--text-secondary)]">4.8 out of 5 based on 20,346 reviews</span>
          <span className="text-[var(--text-muted)]">|</span>
          <span className="font-extrabold tracking-tight">Trustpilot</span>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-[var(--border)] pt-16 pb-8 px-6 bg-[var(--bg-secondary)] text-[var(--text)]">
        <div className="max-w-7xl mx-auto">
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
            
            {/* Column 1: Brand Info */}
            <div className="lg:col-span-2 space-y-4">
              <Link href="/" className="flex items-center gap-3 group w-fit">
                <span className="flex h-8 w-8 items-center justify-center overflow-hidden transition-transform duration-300 group-hover:scale-110">
                  <img src="/travely-logo.png" alt="Travely Logo" className="h-full w-full object-contain" />
                </span>
                <span className="text-2xl font-bold text-[var(--text)] font-heading transition-colors group-hover:text-[var(--accent)]">
                  travely
                </span>
              </Link>
              
              <p className="text-[var(--text-secondary)] text-sm leading-relaxed max-w-sm font-medium">
                Your premier AI-assisted travel planner and package booking platform. Discover curated trips, customize itineraries, and explore the world with confidence.
              </p>
              
              <div className="flex gap-4.5 pt-2">
                {["Twitter", "Instagram", "Facebook", "LinkedIn"].map((social) => (
                  <Link 
                    key={social} 
                    href="#" 
                    className="w-8 h-8 rounded-full border border-[var(--border)] flex items-center justify-center text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] hover:border-[var(--accent-border-strong)] transition-all bg-[var(--surface)] shadow-sm font-bold"
                  >
                    {social[0]}
                  </Link>
                ))}
              </div>
            </div>

            {/* Column 2: Quick Links */}
            <div>
              <h4 className="text-sm font-bold text-[var(--text)] uppercase tracking-wider mb-4 font-heading">Quick Links</h4>
              <ul className="space-y-2.5">
                {[
                  { label: "Home", href: "/" },
                  { label: "Packages", href: "/packages" },
                  { label: "Flights", href: "/flights" },
                  { label: "Hotels", href: "/hotels" },
                  { label: "Stories", href: "/stories" },
                ].map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors font-medium">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Travel Styles */}
            <div>
              <h4 className="text-sm font-bold text-[var(--text)] uppercase tracking-wider mb-4 font-heading">Travel Styles</h4>
              <ul className="space-y-2.5">
                {[
                  { label: "⛰️ Adventure Trips", href: "/packages?category=ADVENTURE" },
                  { label: "🏖️ Beach Escapes", href: "/packages?category=BEACH" },
                  { label: "💑 Honeymoon Specials", href: "/packages?category=HONEYMOON" },
                  { label: "🦁 Wildlife Safaris", href: "/packages?category=WILDLIFE" },
                  { label: "🛕 Cultural & Heritage", href: "/packages?category=CULTURAL" },
                ].map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors font-medium">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: Partner & Support */}
            <div>
              <h4 className="text-sm font-bold text-[var(--text)] uppercase tracking-wider mb-4 font-heading">Partners & Legal</h4>
              <ul className="space-y-2.5">
                {[
                  { label: "Become a Provider", href: "/become-provider" },
                  { label: "About Us", href: "/about" },
                  { label: "Help Center", href: "#" },
                  { label: "Privacy Policy", href: "#" },
                  { label: "Terms of Service", href: "#" },
                ].map((link) => (
                  <li key={link.label}>
                    <Link href={link.href} className="text-sm text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors font-medium">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

          </div>

          {/* Footer Bottom */}
          <div className="pt-8 border-t border-[var(--border)] flex flex-col md:flex-row items-center justify-between gap-6">
            
            <p className="text-[var(--text-muted)] text-xs font-semibold">
              © 2026 Travely Technologies. All rights reserved.
            </p>
            
            {/* Secured Payments Badge */}
            <div className="flex flex-wrap gap-4 items-center justify-center">
              <span className="text-[10px] font-extrabold uppercase text-[var(--text-muted)] tracking-wider">Secured Payments by</span>
              <div className="flex gap-2">
                {["Visa", "Mastercard", "Razorpay", "Stripe"].map((pay) => (
                  <span 
                    key={pay} 
                    className="px-2 py-1 rounded bg-[var(--surface)] text-[10px] font-extrabold text-[var(--text-muted)] border border-[var(--border)] select-none shadow-sm"
                  >
                    {pay}
                  </span>
                ))}
              </div>
            </div>
            
          </div>
          
        </div>
      </footer>

    </main>
  )
}
