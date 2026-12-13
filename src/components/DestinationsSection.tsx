"use client"

import React, { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"

interface DestinationItem {
  id: string
  name: string
  country: string
  image: string
  category: "DOMESTIC" | "INTERNATIONAL"
  tag: string
  startingPrice: number
  tripsCount: number
}

const DESTINATIONS: DestinationItem[] = [
  // Domestic
  {
    id: "dest-kerala",
    name: "Kerala",
    country: "India",
    image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=600&q=80",
    category: "DOMESTIC",
    tag: "God's Own Country",
    startingPrice: 14999,
    tripsCount: 24,
  },
  {
    id: "dest-rajasthan",
    name: "Rajasthan",
    country: "India",
    image: "https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=600&q=80",
    category: "DOMESTIC",
    tag: "Royal Forts & Palaces",
    startingPrice: 18499,
    tripsCount: 31,
  },
  {
    id: "dest-himachal",
    name: "Himachal Pradesh",
    country: "India",
    image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=600&q=80",
    category: "DOMESTIC",
    tag: "Snow Valleys",
    startingPrice: 9999,
    tripsCount: 28,
  },
  {
    id: "dest-uttarakhand",
    name: "Uttarakhand",
    country: "India",
    image: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80",
    category: "DOMESTIC",
    tag: "Spiritual & Rafting",
    startingPrice: 7999,
    tripsCount: 19,
  },
  {
    id: "dest-goa",
    name: "Goa",
    country: "India",
    image: "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=600&q=80",
    category: "DOMESTIC",
    tag: "Sun, Sand & Parties",
    startingPrice: 11499,
    tripsCount: 35,
  },
  {
    id: "dest-kashmir",
    name: "Kashmir",
    country: "India",
    image: "https://images.unsplash.com/photo-1595815771614-ade9d652a65d?auto=format&fit=crop&w=600&q=80",
    category: "DOMESTIC",
    tag: "Paradise on Earth",
    startingPrice: 21999,
    tripsCount: 16,
  },

  // International
  {
    id: "dest-switzerland",
    name: "Switzerland",
    country: "Europe",
    image: "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=600&q=80",
    category: "INTERNATIONAL",
    tag: "Alpine Majesty",
    startingPrice: 89999,
    tripsCount: 14,
  },
  {
    id: "dest-maldives",
    name: "Maldives",
    country: "Indian Ocean",
    image: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=600&q=80",
    category: "INTERNATIONAL",
    tag: "Overwater Luxury",
    startingPrice: 49999,
    tripsCount: 22,
  },
  {
    id: "dest-bali",
    name: "Bali",
    country: "Indonesia",
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=600&q=80",
    category: "INTERNATIONAL",
    tag: "Tropical Serenity",
    startingPrice: 34999,
    tripsCount: 30,
  },
  {
    id: "dest-dubai",
    name: "Dubai",
    country: "UAE",
    image: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?auto=format&fit=crop&w=600&q=80",
    category: "INTERNATIONAL",
    tag: "Desert & Skyscrapers",
    startingPrice: 39999,
    tripsCount: 26,
  },
  {
    id: "dest-thailand",
    name: "Thailand",
    country: "Southeast Asia",
    image: "https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=600&q=80",
    category: "INTERNATIONAL",
    tag: "Islands & Temples",
    startingPrice: 27999,
    tripsCount: 34,
  },
  {
    id: "dest-vietnam",
    name: "Vietnam",
    country: "Southeast Asia",
    image: "https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=600&q=80",
    category: "INTERNATIONAL",
    tag: "Halong Bay & Culture",
    startingPrice: 31999,
    tripsCount: 19,
  },
]

export default function DestinationsSection() {
  const [geoTab, setGeoTab] = useState<"DOMESTIC" | "INTERNATIONAL">("DOMESTIC")
  const [loadedImages, setLoadedImages] = useState<Record<string, boolean>>({})
  const router = useRouter()

  const handleImageLoad = (id: string) => {
    setLoadedImages((prev) => ({ ...prev, [id]: true }))
  }

  const items = DESTINATIONS.filter((d) => d.category === geoTab)

  return (
    <section
      aria-label="Popular Destinations"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-6 sm:my-12 scroll-mt-20"
    >
      {/* Header with Domestic vs International Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4 sm:mb-6">
        <div>
          <div className="text-xs font-semibold tracking-wider uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1.5 mb-1.5">
            <span>📍 TOP RATED DESTINATIONS</span>
          </div>
          <div className="flex items-center justify-between sm:justify-start gap-4 mb-1">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Popular Destinations
            </h2>
            <Link
              href="/destinations"
              className="hidden sm:inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline shrink-0"
            >
              <span>View all destinations</span>
              <span>→</span>
            </Link>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl font-normal leading-relaxed">
            From tropical beaches to snow-capped peaks, discover India and beyond
          </p>
        </div>

        {/* Domestic / International Pill Switcher */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setGeoTab("DOMESTIC")}
            className={`font-medium text-xs md:text-sm px-4 py-2 rounded-full transition-colors cursor-pointer ${
              geoTab === "DOMESTIC"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700"
            }`}
          >
            India
          </button>
          <button
            type="button"
            onClick={() => setGeoTab("INTERNATIONAL")}
            className={`font-medium text-xs md:text-sm px-4 py-2 rounded-full transition-colors cursor-pointer ${
              geoTab === "INTERNATIONAL"
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                : "bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700"
            }`}
          >
            International
          </button>
        </div>
      </div>

      {/* Responsive Grid (Mobile limited to first 4 cards, Desktop displays full 6 cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {items.map((dest, idx) => {
          const isLoaded = loadedImages[dest.id]
          const isHiddenOnMobile = idx >= 4

          return (
            <Link
              key={dest.id}
              href={`/packages?search=${encodeURIComponent(dest.name)}`}
              onMouseEnter={() => {
                // Hover prefetch for instantaneous navigation
                router.prefetch(`/packages?search=${encodeURIComponent(dest.name)}`)
              }}
              className={`group relative rounded-2xl overflow-hidden aspect-[4/5] bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 ${
                isHiddenOnMobile ? "hidden md:block" : "block"
              }`}
            >
              {/* Shimmer Skeleton Placeholder while image is loading */}
              {!isLoaded && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-slate-200 via-slate-100 to-slate-200 dark:from-slate-800 dark:via-slate-700 dark:to-slate-800 animate-pulse"
                />
              )}

              {/* Destination Photo with loading="lazy" for high LCP score */}
              <Image
                src={dest.image}
                alt={dest.name}
                fill
                unoptimized
                loading="lazy"
                onLoad={() => handleImageLoad(dest.id)}
                onError={(e) => {
                  e.currentTarget.src =
                    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80"
                  handleImageLoad(dest.id)
                }}
                className={`object-cover group-hover:scale-108 transition-transform duration-700 ${
                  isLoaded ? "opacity-100" : "opacity-0"
                }`}
              />

              {/* Gradient Mask for legibility */}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent pointer-events-none" />

              {/* Top Tag: Package Count */}
              <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-black/60 backdrop-blur-sm text-white">
                {dest.tripsCount} Packages
              </span>

              {/* Bottom Information */}
              <div className="absolute bottom-3 inset-x-3 text-white pointer-events-none">
                <p className="text-xs font-medium text-white/80 truncate mb-0.5">
                  {dest.tag}
                </p>
                <h3 className="text-lg font-bold text-white tracking-normal leading-tight">
                  {dest.name}
                </h3>
                <div className="mt-1.5 flex items-center">
                  <span className="bg-white/20 backdrop-blur-md text-white text-xs px-2.5 py-1 rounded-lg font-medium">
                    From ₹{dest.startingPrice.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </Link>
          )
        })}
      </div>

      {/* Mobile "View All Destinations" Action Button */}
      <div className="mt-4 text-center md:hidden">
        <Link
          href="/destinations"
          className="inline-flex items-center justify-center gap-1.5 w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold text-blue-600 dark:text-blue-400 shadow-xs active:scale-95 transition"
        >
          <span>View all destinations</span>
          <span>→</span>
        </Link>
      </div>
    </section>
  )
}
