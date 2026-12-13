"use client"

import React, { useState, useRef } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import PackageCard from "@/components/ui/PackageCard"

interface TripItem {
  id: string
  title: string
  slug: string
  destination: string
  country: string
  days: number
  price: number
  originalPrice?: number
  image: string
  rating: number
  reviewsCount: number
  itinerary: string
  badge: string
  tags: string[]
}

const DEFAULT_FAVOURITES: TripItem[] = [
  {
    id: "cmpycivfk0001lk0y1yake5bz",
    title: "Rishikesh Himalayan Camp & White Water Rafting",
    slug: "rishkesh-wandrers-1780508054425",
    destination: "Rishikesh",
    country: "India",
    days: 3,
    price: 7999,
    originalPrice: 10999,
    image:
      "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80",
    rating: 4.9,
    reviewsCount: 240,
    itinerary: "River Rafting, Camping & Bonfire",
    badge: "🔥 Bestseller",
    tags: ["🔥 Under ₹15k", "⚡ Weekend Getaway", "⛰️ Adventure"],
  },
  {
    id: "cmpr9l9u2000710y1tatgnl7q",
    title: "Kerala Backwaters & Tea Plantations",
    slug: "kerala-backwaters-beach-escape",
    destination: "Munnar & Alleppey",
    country: "India",
    days: 5,
    price: 18999,
    originalPrice: 24999,
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80",
    rating: 4.9,
    reviewsCount: 310,
    itinerary: "Houseboat, Tea Estate & Spices",
    badge: "⭐ Popular",
    tags: ["💍 Honeymoon"],
  },
  {
    id: "cmwda2wfh003u12es4g77h5a1",
    title: "Bali Tropical Cascades & Rice Terraces",
    slug: "bali-tropical-paradise-7-days",
    destination: "Ubud & Seminyak",
    country: "Indonesia",
    days: 7,
    price: 34999,
    originalPrice: 44999,
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=800&q=80",
    rating: 4.8,
    reviewsCount: 420,
    itinerary: "Waterfall, Temples & Beach Club",
    badge: "🔥 Bestseller",
    tags: ["🏝️ International", "💍 Honeymoon"],
  },
  {
    id: "cmwda2z1n004612es3fs2o8jr",
    title: "Maldives Overwater Lagoon Retreat",
    slug: "maldives-paradise-island-escape",
    destination: "North Malé Atoll",
    country: "Maldives",
    days: 5,
    price: 49999,
    originalPrice: 64999,
    image:
      "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=800&q=80",
    rating: 4.9,
    reviewsCount: 195,
    itinerary: "Water Villa, Snorkel & Sunset Cruise",
    badge: "✨ Luxury Stay",
    tags: ["🏝️ International", "💍 Honeymoon"],
  },
]

const CATEGORY_PILLS = [
  "All Trips",
  "🔥 Under ₹15k",
  "⚡ Weekend Getaway",
  "🏝️ International",
  "💍 Honeymoon",
  "⛰️ Adventure",
]

export default function FavouriteTrips() {
  const [activeCategory, setActiveCategory] = useState("All Trips")
  const carouselRef = useRef<HTMLDivElement>(null)

  const scrollLeft = () => {
    carouselRef.current?.scrollBy({ left: -600, behavior: "smooth" })
  }

  const scrollRight = () => {
    carouselRef.current?.scrollBy({ left: 600, behavior: "smooth" })
  }

  const filteredTrips =
    activeCategory === "All Trips"
      ? DEFAULT_FAVOURITES
      : DEFAULT_FAVOURITES.filter((t) => t.tags.includes(activeCategory))

  const displayTrips =
    filteredTrips.length > 0 ? filteredTrips : DEFAULT_FAVOURITES

  return (
    <section
      id="favourite-trips"
      aria-label="Favourite Trips"
      className="max-w-7xl mx-auto px-0 md:px-6 lg:px-8 my-6 sm:my-10 scroll-mt-20 overflow-hidden"
    >
      {/* Clean Section Header */}
      <div className="px-4 sm:px-6 md:px-0 mb-3 sm:mb-4">
        <div className="text-xs font-semibold tracking-wider uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1.5 mb-1.5">
          <span>🔥 HANDPICKED FOR YOU</span>
        </div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Favourite Trips
          </h2>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/packages"
              className="text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap"
            >
              View all 48 →
            </Link>
            {/* Carousel Arrows: Hidden on Mobile, smoothly scrolls on Desktop */}
            <div className="hidden md:flex items-center gap-1.5 ml-1">
              <button
                type="button"
                onClick={scrollLeft}
                aria-label="Previous trip"
                className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-2xs cursor-pointer active:scale-95"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={scrollRight}
                aria-label="Next trip"
                className="w-8 h-8 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-2xs cursor-pointer active:scale-95"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl font-normal leading-relaxed mb-4 sm:mb-6">
          Handcrafted itineraries with 4.8+ star hotels, private transfers and curated activities
        </p>
      </div>

      {/* Category Filter Pills */}
      <div className="px-4 sm:px-6 md:px-0 flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide no-scrollbar mb-4 sm:mb-5">
        {CATEGORY_PILLS.map((pill) => {
          const isActive = activeCategory === pill
          return (
            <button
              key={pill}
              type="button"
              onClick={() => setActiveCategory(pill)}
              className={`shrink-0 font-medium text-xs md:text-sm px-4 py-2 rounded-full transition-colors cursor-pointer active:scale-95 whitespace-nowrap ${
                isActive
                  ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700"
              }`}
            >
              {pill}
            </button>
          )
        })}
      </div>

      {/* Horizontal Snap Carousel */}
      <div
        ref={carouselRef}
        className="flex items-stretch gap-3 md:gap-5 overflow-x-auto no-scrollbar scrollbar-hide snap-x snap-mandatory px-4 sm:px-6 md:px-0 pb-2 md:pb-1 scroll-pl-4 sm:scroll-pl-6 md:scroll-pl-0"
      >
        {displayTrips.map((trip) => (
          <PackageCard
            key={trip.id}
            variant="carousel"
            className="lg:w-[calc(25%-15px)] lg:min-w-0"
            id={trip.id}
            title={trip.title}
            slug={trip.slug}
            destination={trip.destination}
            image={trip.image}
            price={trip.price}
            originalPrice={trip.originalPrice}
            durationDays={trip.days}
            subtitle={trip.itinerary}
            badge={trip.badge}
            rating={trip.rating}
            reviewsCount={trip.reviewsCount}
          />
        ))}
      </div>
    </section>
  )
}
