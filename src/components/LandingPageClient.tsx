"use client"

import React, { useState, useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { Sparkles } from "lucide-react"

// Modular components fulfilling T3, T4, T7, T10
import StatsStrip from "@/components/StatsStrip"
import FavouriteTrips from "@/components/FavouriteTrips"
import VideoSection from "@/components/VideoModal"
import ReviewsCarousel from "@/components/ReviewsCarousel"
import DownloadAppCTA from "@/components/DownloadAppCTA"
import WeekendGetaways from "@/components/WeekendGetaways"
import DestinationsSection from "@/components/DestinationsSection"
import AiPlannerForm from "@/components/AiPlannerForm"
import PackageCard from "@/components/ui/PackageCard"
import HeroSearchEngine from "@/components/home/HeroSearchEngine"
import FlashSaleBanner from "@/components/home/FlashSaleBanner"
import StickySearchPill from "@/components/home/StickySearchPill"
import SmartSearchBottomSheet, {
  type SearchFocusSection,
  type SmartSearchState,
} from "@/components/home/SmartSearchBottomSheet"

type Destination = {
  name: string
  country: string
  image: string
  category: string
  minPrice?: number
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
  originalPrice?: number
  badge?: string
  images: string[]
  avgRating: number
  totalReviews: number
  provider?: {
    businessName: string
  }
}

type Props = {
  session: unknown
  packages: Package[]
  allDestinations: Destination[]
  heroImages?: string[]
}

const DEFAULT_FEATURED_PACKAGES = [
  {
    id: "fp-1",
    title: "Kashmir Paradise on Earth",
    slug: "kashmir-paradise-on-earth",
    description: "Srinagar Dal Lake Shikara ride, Gulmarg gondola, and pristine Pahalgam valleys.",
    country: "India",
    destination: "Kashmir",
    category: "HONEYMOON",
    durationDays: 6,
    pricePerPerson: 26999,
    originalPrice: 34999,
    images: ["https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=800&q=80"],
    avgRating: 4.9,
    totalReviews: 320,
    badge: "🔥 Most Booked",
  },
  {
    id: "fp-2",
    title: "Himalayan Adventure",
    slug: "himalayan-adventure",
    description: "Rohtang Pass snow trails, Solang paragliding, and Kasol pine riverside camps.",
    country: "India",
    destination: "Manali & Kasol",
    category: "ADVENTURE",
    durationDays: 7,
    pricePerPerson: 22999,
    originalPrice: 29999,
    images: ["https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80"],
    avgRating: 4.9,
    totalReviews: 290,
    badge: "⚡ Selling Fast",
  },
  {
    id: "fp-3",
    title: "Spiti Valley & Chandra Taal Odyssey",
    slug: "spiti-valley-chandra-taal",
    description: "High altitude monasteries, Key Gompa, and starlit camping at Chandra Taal Lake.",
    country: "India",
    destination: "Spiti Valley",
    category: "ADVENTURE",
    durationDays: 8,
    pricePerPerson: 28499,
    originalPrice: 36999,
    images: ["https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=800&q=80"],
    avgRating: 4.8,
    totalReviews: 185,
    badge: "💎 Best Value",
  },
  {
    id: "fp-4",
    title: "Maldives Family Resort Vacation",
    slug: "maldives-family-resort-vacation",
    description: "Private beach villa with all-inclusive meals, water slides, and coral reef snorkeling.",
    country: "Maldives",
    destination: "North Malé Atoll",
    category: "LUXURY",
    durationDays: 5,
    pricePerPerson: 64999,
    originalPrice: 84999,
    images: ["https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=800&q=80"],
    avgRating: 4.9,
    totalReviews: 210,
    badge: "🔥 Most Booked",
  },
  {
    id: "fp-5",
    title: "Kerala Backwaters & Hill Station Escape",
    slug: "kerala-backwaters-hill-station",
    description: "Munnar tea mist, Periyar wildlife sanctuary, and premium Alleppey houseboat.",
    country: "India",
    destination: "Munnar & Alleppey",
    category: "HONEYMOON",
    durationDays: 6,
    pricePerPerson: 24500,
    originalPrice: 31999,
    images: ["https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80"],
    avgRating: 4.9,
    totalReviews: 440,
    badge: "💎 Best Value",
  },
  {
    id: "fp-6",
    title: "Bali Tropical Explorer & Gili Island",
    slug: "bali-tropical-explorer-gili",
    description: "Ubud monkey forest, jungle swings, Nusa Penida Kelingking beach, and speedboats.",
    country: "Indonesia",
    destination: "Bali & Gili",
    category: "INTERNATIONAL",
    durationDays: 7,
    pricePerPerson: 42999,
    originalPrice: 54999,
    images: ["https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80"],
    avgRating: 4.8,
    totalReviews: 380,
    badge: "⚡ Selling Fast",
  },
  {
    id: "fp-7",
    title: "Royal Rajasthan Forts & Palaces Tour",
    slug: "royal-rajasthan-forts-palaces",
    description: "Jaipur Amber Fort, Jodhpur Blue City, and romantic Lake Pichola in Udaipur.",
    country: "India",
    destination: "Jaipur, Jodhpur & Udaipur",
    category: "HERITAGE",
    durationDays: 8,
    pricePerPerson: 36500,
    originalPrice: 47999,
    images: ["https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80"],
    avgRating: 4.9,
    totalReviews: 295,
    badge: "🔥 Most Booked",
  },
  {
    id: "fp-8",
    title: "Singapore & Malaysia Twin Delight Tour",
    slug: "singapore-malaysia-twin-delight",
    description: "Marina Bay Sands, Universal Studios, Sentosa cable car, and Kuala Lumpur Petronas.",
    country: "Singapore & Malaysia",
    destination: "Singapore & KL",
    category: "INTERNATIONAL",
    durationDays: 7,
    pricePerPerson: 59999,
    originalPrice: 76999,
    images: ["https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=800&q=80"],
    avgRating: 4.8,
    totalReviews: 260,
    badge: "💎 Best Value",
  },
]

export default function LandingPageClient({
  packages,
  allDestinations = [],
  heroImages = [],
}: Props) {
  const [searchState, setSearchState] = useState<SmartSearchState>({
    category: "Packages",
    destination: "",
    whenPreset: "",
    startDate: "",
    endDate: "",
    adults: 2,
    children: 0,
    guestsSelected: false,
  })
  const [isSearchSheetOpen, setIsSearchSheetOpen] = useState(false)
  const [searchSheetSection, setSearchSheetSection] =
    useState<SearchFocusSection>("where")

  const handleOpenSearchSheet = (section: SearchFocusSection = "where") => {
    setSearchSheetSection(section)
    setIsSearchSheetOpen(true)
  }

  // Scroll smoothly to in-page AI Planner if select-ai-planner-tab event fires
  useEffect(() => {
    const handleSelectTab = () => {
      const el = document.getElementById("ai-trip-planner-section")
      el?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
    window.addEventListener("select-ai-planner-tab", handleSelectTab)
    return () => {
      window.removeEventListener("select-ai-planner-tab", handleSelectTab)
    }
  }, [])

  return (
    <main className="w-full max-w-full overflow-x-hidden min-h-screen bg-[var(--bg)] text-[var(--text)] transition-colors pb-28 font-sans">
      {/* Floating Sticky Search Pill on Scroll */}
      <StickySearchPill
        searchState={searchState}
        onOpenSheet={handleOpenSearchSheet}
      />

      {/* ══════════════════════════════════════════════════════════════
          1. HERO SECTION & SMART BOOKING SEARCH ENGINE
      ══════════════════════════════════════════════════════════════ */}
      <HeroSearchEngine
        searchState={searchState}
        onUpdateState={setSearchState}
        onOpenSheet={handleOpenSearchSheet}
        heroImages={heroImages}
      />

      {/* Trust Badge & Promotional Flash Sale Carousel */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-1">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
          <span className="text-amber-500 tracking-wider" aria-hidden="true">
            ⭐⭐⭐⭐⭐
          </span>
          <span>4.9/5 Rated by 50,000+ Happy Travelers</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto md:px-6 lg:px-8">
        <FlashSaleBanner />
      </div>


      {/* ══════════════════════════════════════════════════════════════
          2. FAVOURITE TRIPS (2-Up Horizontal Slider)
      ══════════════════════════════════════════════════════════════ */}
      <FavouriteTrips />

      {/* ══════════════════════════════════════════════════════════════
          3. WEEKEND GETAWAYS (2-Up Horizontal Slider)
      ══════════════════════════════════════════════════════════════ */}
      <WeekendGetaways />

      {/* ══════════════════════════════════════════════════════════════
          4. POPULAR DESTINATIONS (Domestic / International Grid)
      ══════════════════════════════════════════════════════════════ */}
      <DestinationsSection />

      {/* ══════════════════════════════════════════════════════════════
          5. FEATURED HOLIDAY PACKAGES (2-Up Mobile, 4-Card Desktop Grid)
      ══════════════════════════════════════════════════════════════ */}
      <section
        id="featured-packages"
        aria-label="Featured Travel Packages"
        className="max-w-7xl mx-auto px-0 md:px-6 lg:px-8 my-6 sm:my-12 scroll-mt-20 overflow-hidden"
      >
        <div className="px-4 sm:px-6 md:px-0 mb-3 sm:mb-4">
          <div className="text-xs font-semibold tracking-wider uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1.5 mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>CURATED MULTI-DAY ITINERARIES</span>
          </div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Featured Holiday Packages
            </h2>
            <Link
              href="/packages"
              className="text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0 flex items-center gap-0.5"
            >
              <span>View all 120 packages</span>
              <span>→</span>
            </Link>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl font-normal leading-relaxed mb-6">
            All-inclusive packages with flights, top-rated hotels, transfers, sightseeing and 24/7 on-trip assistance
          </p>
        </div>

        {/* 2 cards per screen on mobile, 4-col on desktop (2 rows of 4 = 8 total) */}
        <div className="flex items-stretch md:grid md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 overflow-x-auto no-scrollbar scrollbar-hide snap-x snap-mandatory px-4 sm:px-6 md:px-0 pb-2 md:pb-0 scroll-pl-4 sm:scroll-pl-6 md:scroll-pl-0">
          {(packages && packages.length > 0 ? packages.slice(0, 8) : DEFAULT_FEATURED_PACKAGES).map((pkg: Package) => (
            <PackageCard
              key={pkg.id}
              id={pkg.id}
              title={pkg.title}
              slug={pkg.slug}
              destination={pkg.destination}
              image={
                pkg.images?.[0] ||
                "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80"
              }
              price={Number(pkg.pricePerPerson)}
              originalPrice={
                pkg.originalPrice ??
                Math.round(Number(pkg.pricePerPerson) * 1.25)
              }
              durationDays={pkg.durationDays}
              badge={pkg.badge}
              rating={pkg.avgRating}
              reviewsCount={pkg.totalReviews}
              variant="carousel"
              className="md:w-full md:min-w-0 md:shrink"
            />
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          6. WATCH BEFORE YOU WANDER (2-Up Horizontal Video Slider)
      ══════════════════════════════════════════════════════════════ */}
      <div id="video-previews" className="max-w-7xl mx-auto px-0 md:px-6 lg:px-8 my-6 sm:my-12 scroll-mt-20 overflow-hidden">
        <VideoSection />
      </div>

      {/* ══════════════════════════════════════════════════════════════
          7. AI TRIP PLANNER SECTION (In-Page Styled Section)
      ══════════════════════════════════════════════════════════════ */}
      <section
        id="ai-trip-planner-section"
        aria-label="AI Trip Planner"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-6 sm:my-12 scroll-mt-20"
      >
        <div className="rounded-2xl sm:rounded-3xl border border-blue-500/20 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-5 sm:p-8 lg:p-10 shadow-xl">
          <div className="mb-6">
            <div className="text-xs font-semibold tracking-wider uppercase text-amber-400 flex items-center gap-1.5 mb-1.5">
              <span>✨ ZERO-EFFORT VACATION PLANNING</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white mb-2">
              AI Trip Planner
            </h2>
            <p className="text-sm text-slate-300 max-w-2xl font-normal leading-relaxed">
              Tell us what you love, and our AI will build a personalized day-by-day itinerary in seconds.
            </p>
          </div>

          <AiPlannerForm />
        </div>
      </section>


      {/* ══════════════════════════════════════════════════════════════
          9. YOUR POCKET TRAVEL ASSISTANT (APP DOWNLOAD BANNER)
      ══════════════════════════════════════════════════════════════ */}
      <DownloadAppCTA />

      {/* ══════════════════════════════════════════════════════════════
          10. REVIEWS CAROUSEL & STATS STRIP (RIGHT ABOVE FOOTER)
      ══════════════════════════════════════════════════════════════ */}
      <ReviewsCarousel />
      <StatsStrip />

      {/* ══════════════════════════════════════════════════════════════
          FOOTER
      ══════════════════════════════════════════════════════════════ */}
      <footer className="border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 mt-16 pt-12 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-1.5 mb-3">
              <Image src="/logo-icon.png" alt="Travelytrip" width={28} height={28} className="h-7 w-auto object-contain" />
              <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                travelytrip<span className="text-blue-600">.</span>
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-sm font-normal">
              Travelytrip is your trusted holiday companion, handcrafting unforgettable journeys across 40+ destinations with curated stays, private transfers, and round-the-clock on-trip support.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Destinations</h4>
            <ul className="space-y-2.5 text-xs text-slate-500 dark:text-slate-400 font-normal">
              {(allDestinations.length > 0
                ? allDestinations.slice(0, 6).map((dest) => ({
                    label: dest.name,
                    query: dest.name,
                  }))
                : [
                    { label: "Kashmir", query: "Kashmir" },
                    { label: "Himachal Pradesh", query: "Himachal" },
                    { label: "Kerala", query: "Kerala" },
                    { label: "Bali", query: "Bali" },
                    { label: "Maldives", query: "Maldives" },
                    { label: "Switzerland", query: "Switzerland" },
                  ]
              ).map((item) => (
                <li key={item.label}>
                  <Link
                    href={`/packages?search=${encodeURIComponent(item.query)}`}
                    className="hover:text-blue-600 transition-colors"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Trip Themes</h4>
            <ul className="space-y-2.5 text-xs text-slate-500 dark:text-slate-400 font-normal">
              <li><Link href="/packages?category=Weekend" className="hover:text-blue-600 transition-colors">Weekend Escapes</Link></li>
              <li><Link href="/packages?category=Honeymoon" className="hover:text-blue-600 transition-colors">Honeymoon Specials</Link></li>
              <li><Link href="/packages?category=International" className="hover:text-blue-600 transition-colors">International Tours</Link></li>
              <li><Link href="/packages?category=Adventure" className="hover:text-blue-600 transition-colors">Adventure Trips</Link></li>
              <li><Link href="/packages?category=Family" className="hover:text-blue-600 transition-colors">Family Vacations</Link></li>
              <li><Link href="/packages?category=Heritage" className="hover:text-blue-600 transition-colors">Cultural Heritage</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Company & Help</h4>
            <ul className="space-y-2.5 text-xs text-slate-500 dark:text-slate-400 font-normal">
              <li><Link href="/about" className="hover:text-blue-600 transition-colors">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-blue-600 transition-colors">Contact & 24/7 Support</Link></li>
              <li><Link href="/about#faqs" className="hover:text-blue-600 transition-colors">FAQs</Link></li>
              <li><Link href="/refund" className="hover:text-blue-600 transition-colors">Cancellation Policy</Link></li>
              <li><Link href="/privacy" className="hover:text-blue-600 transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-blue-600 transition-colors">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-400 font-normal">
          © 2026 Travelytrip Technologies Inc. All rights reserved. Made with ❤️ for travelers worldwide.
        </div>
      </footer>

      <SmartSearchBottomSheet
        isOpen={isSearchSheetOpen}
        onClose={() => setIsSearchSheetOpen(false)}
        initialSection={searchSheetSection}
        searchState={searchState}
        onUpdateState={setSearchState}
      />
    </main>
  )
}
