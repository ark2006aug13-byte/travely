"use client"

import React, { useState } from "react"
import PackageCard from "@/components/ui/PackageCard"

interface GetawayItem {
  id: string
  title: string
  destination: string
  originCity: string
  driveTimeHours: number
  driveTimeText: string
  durationText: string
  days: number
  price: number
  originalPrice: number
  rating: number
  reviewsCount: number
  image: string
  slug: string
  itinerary: string
  badge: string
}

const GETAWAY_ITEMS: GetawayItem[] = [
  // From Delhi (4 items for perfect 4-card row — all real seeded DB packages)
  {
    id: "cmpycivfk0001lk0y1yake5bz",
    title: "Rishikesh River Camp & Rafting",
    destination: "Rishikesh",
    originCity: "Delhi",
    driveTimeHours: 5,
    driveTimeText: "5h drive",
    durationText: "3D / 2N",
    days: 3,
    price: 7999,
    originalPrice: 10999,
    rating: 4.9,
    reviewsCount: 240,
    image:
      "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=1000&q=80",
    slug: "rishkesh-wandrers-1780508054425",
    itinerary: "Riverside Swiss Tent • 16km Ganga Rafting",
    badge: "🔥 Most Booked",
  },
  {
    id: "cmwda341w004q12es5qj75bjm",
    title: "Neemrana Heritage Palace Retreat",
    destination: "Neemrana",
    originCity: "Delhi",
    driveTimeHours: 2,
    driveTimeText: "2h drive",
    durationText: "2D / 1N",
    days: 2,
    price: 5499,
    originalPrice: 7999,
    rating: 4.9,
    reviewsCount: 180,
    image:
      "https://images.unsplash.com/photo-1590073844006-33379778ae09?auto=format&fit=crop&w=1000&q=80",
    slug: "neemrana-heritage-palace-retreat",
    itinerary: "15th-Century Fort Stay • Ziplining",
    badge: "💎 Best Value",
  },
  {
    id: "cmpr9liqf004710y1f84ox2xz",
    title: "Jim Corbett Wildlife Tiger Safari",
    destination: "Jim Corbett",
    originCity: "Delhi",
    driveTimeHours: 5.5,
    driveTimeText: "5.5h drive",
    durationText: "3D / 2N",
    days: 3,
    price: 9999,
    originalPrice: 12999,
    rating: 4.8,
    reviewsCount: 156,
    image:
      "https://images.unsplash.com/photo-1549366021-9f761d450615?w=800&q=80",
    slug: "jim-corbett-wildlife-safari",
    itinerary: "Jungle Lodge • Guided 4x4 Jeep Safari",
    badge: "⚡ Selling Fast",
  },
  {
    id: "cmwda363c004w12ese5wux8mk",
    title: "Mussoorie Cloud End Forest Resort",
    destination: "Mussoorie",
    originCity: "Delhi",
    driveTimeHours: 6,
    driveTimeText: "6h drive",
    durationText: "2D / 1N",
    days: 2,
    price: 4999,
    originalPrice: 6999,
    rating: 4.7,
    reviewsCount: 112,
    image:
      "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80",
    slug: "mussoorie-cloud-end-forest-resort",
    itinerary: "Pine Forest Cottage • Doon Valley Views",
    badge: "🔥 Most Booked",
  },

  // From Mumbai (4 items — weekend & short-haul escapes backed by real seeded DB packages)
  {
    id: "cmpr9lk2c004t10y10agdej8m",
    title: "Goa Beachfront Resort & Sunset Cruise",
    destination: "Goa",
    originCity: "Mumbai",
    driveTimeHours: 1.5,
    driveTimeText: "1.5h flight",
    durationText: "4D / 3N",
    days: 4,
    price: 11999,
    originalPrice: 15499,
    rating: 4.7,
    reviewsCount: 290,
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&q=80",
    slug: "goa-beach-party-package",
    itinerary: "Beachfront Resort • Sunset Mandovi Cruise",
    badge: "🔥 Most Booked",
  },
  {
    id: "cmpr9l9u2000710y1tatgnl7q",
    title: "Kerala Backwaters & Tea Plantations",
    destination: "Munnar & Alleppey",
    originCity: "Mumbai",
    driveTimeHours: 2,
    driveTimeText: "2h flight",
    durationText: "5D / 4N",
    days: 5,
    price: 18999,
    originalPrice: 24999,
    rating: 4.9,
    reviewsCount: 310,
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80",
    slug: "kerala-backwaters-beach-escape",
    itinerary: "Private Houseboat • Munnar Tea Estates",
    badge: "⚡ Selling Fast",
  },
  {
    id: "cmpr9lbkg000v10y1yte6hbc2",
    title: "Rajasthan Royal Heritage Escape",
    destination: "Jaipur & Jodhpur",
    originCity: "Mumbai",
    driveTimeHours: 1.8,
    driveTimeText: "1.8h flight",
    durationText: "6D / 5N",
    days: 6,
    price: 21999,
    originalPrice: 27999,
    rating: 4.8,
    reviewsCount: 189,
    image:
      "https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800&q=80",
    slug: "rajasthan-royal-heritage-tour",
    itinerary: "Regal Havelis • Amber Fort & Desert Safari",
    badge: "💎 Best Value",
  },
  {
    id: "cmwda3223004i12es9mz4zqk6",
    title: "Varanasi Ghats & Ganga Aarti Retreat",
    destination: "Varanasi",
    originCity: "Mumbai",
    driveTimeHours: 2.2,
    driveTimeText: "2.2h flight",
    durationText: "3D / 2N",
    days: 3,
    price: 6499,
    originalPrice: 8999,
    rating: 4.9,
    reviewsCount: 165,
    image:
      "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80",
    slug: "varanasi-ghats-ganga-aarti-spiritual",
    itinerary: "Evening Maha Aarti • Sunrise Boat Tour",
    badge: "⚡ Selling Fast",
  },

  // From Bengaluru (4 items — short weekend & coastal escapes backed by real seeded DB packages)
  {
    id: "cmpr9l9u2000710y1tatgnl7q",
    title: "Kerala Backwaters & Munnar Mist",
    destination: "Kerala",
    originCity: "Bengaluru",
    driveTimeHours: 5.5,
    driveTimeText: "5.5h drive",
    durationText: "5D / 4N",
    days: 5,
    price: 18999,
    originalPrice: 24999,
    rating: 4.9,
    reviewsCount: 310,
    image:
      "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=800&q=80",
    slug: "kerala-backwaters-beach-escape",
    itinerary: "Tea Plantations • Private Houseboat Cruise",
    badge: "💎 Best Value",
  },
  {
    id: "cmpr9lk2c004t10y10agdej8m",
    title: "Goa Sun, Sand & Sunset Escape",
    destination: "Goa",
    originCity: "Bengaluru",
    driveTimeHours: 1.3,
    driveTimeText: "1.3h flight",
    durationText: "4D / 3N",
    days: 4,
    price: 11999,
    originalPrice: 14999,
    rating: 4.7,
    reviewsCount: 290,
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800&q=80",
    slug: "goa-beach-party-package",
    itinerary: "Calangute Beaches • Portuguese Old Quarter",
    badge: "🔥 Most Booked",
  },
  {
    id: "cmwda341w004q12es5qj75bjm",
    title: "Neemrana Royal Fort Palace Weekend",
    destination: "Neemrana",
    originCity: "Bengaluru",
    driveTimeHours: 3,
    driveTimeText: "3h total",
    durationText: "2D / 1N",
    days: 2,
    price: 5499,
    originalPrice: 7999,
    rating: 4.9,
    reviewsCount: 180,
    image:
      "https://images.unsplash.com/photo-1590073844006-33379778ae09?auto=format&fit=crop&w=1000&q=80",
    slug: "neemrana-heritage-palace-retreat",
    itinerary: "Heritage Ramparts • Vintage Staycation",
    badge: "💎 Best Value",
  },
  {
    id: "cmpycivfk0001lk0y1yake5bz",
    title: "Rishikesh River Camp & Adventure Break",
    destination: "Rishikesh",
    originCity: "Bengaluru",
    driveTimeHours: 3.5,
    driveTimeText: "3.5h total",
    durationText: "3D / 2N",
    days: 3,
    price: 7999,
    originalPrice: 10999,
    rating: 4.9,
    reviewsCount: 240,
    image:
      "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80",
    slug: "rishkesh-wandrers-1780508054425",
    itinerary: "Luxury River Camp • 16km Ganga Rafting",
    badge: "⚡ Selling Fast",
  },
]

type TimeFilter = "ALL" | "<2h" | "<4h" | "<6h"

const TIME_CHIPS: { label: string; value: TimeFilter }[] = [
  { label: "All", value: "ALL" },
  { label: "Under 2h", value: "<2h" },
  { label: "Under 4h", value: "<4h" },
  { label: "Under 6h", value: "<6h" },
]

export default function WeekendGetaways() {
  const [selectedCity, setSelectedCity] = useState("Delhi")
  const [timeFilter, setTimeFilter] = useState<TimeFilter>("ALL")

  const filteredItems = GETAWAY_ITEMS.filter((item) => {
    if (item.originCity !== selectedCity) return false
    if (timeFilter === "<2h") return item.driveTimeHours <= 2
    if (timeFilter === "<4h") return item.driveTimeHours <= 4
    if (timeFilter === "<6h") return item.driveTimeHours <= 6
    return true
  })

  return (
    <section
      id="weekend-getaways"
      aria-label="Weekend Getaways"
      className="max-w-7xl mx-auto px-0 md:px-6 lg:px-8 my-6 sm:my-12 scroll-mt-20 overflow-hidden"
    >
      {/* Header with Origin Selector & Time Chips */}
      <div className="px-4 sm:px-6 md:px-0 flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4 sm:mb-6">
        <div>
          <div className="text-xs font-semibold tracking-wider uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1.5 mb-1.5">
            <span>⚡ SHORT BREAKS & ESCAPES</span>
          </div>
          <h2 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-1.5">
            Weekend Getaways
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-2xl font-normal leading-relaxed">
            Quick 2-3 day road trips and escapes from your city with everything pre-arranged
          </p>
        </div>

        {/* Filter Controls: City Dropdown + Travel Time Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              aria-label="Select origin city"
              className="appearance-none pl-3.5 pr-8 py-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs md:text-sm font-medium text-slate-800 dark:text-slate-200 shadow-sm cursor-pointer focus:outline-none focus:border-blue-500"
            >
              <option value="Delhi">From Delhi (NCR) ▾</option>
              <option value="Mumbai">From Mumbai ▾</option>
              <option value="Bengaluru">From Bengaluru ▾</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-hide no-scrollbar">
            {TIME_CHIPS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => setTimeFilter(chip.value)}
                className={`font-medium text-xs md:text-sm px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full transition-colors cursor-pointer whitespace-nowrap active:scale-95 ${
                  timeFilter === chip.value
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm"
                    : "bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700"
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cards: Mobile Snap Scroll (2-up compact cards), Desktop 4-col Grid */}
      <div className="flex items-stretch md:grid md:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 overflow-x-auto no-scrollbar scrollbar-hide snap-x snap-mandatory px-4 sm:px-6 md:px-0 pb-2 md:pb-1 scroll-pl-4 sm:scroll-pl-6 md:scroll-pl-0">
        {filteredItems.length === 0 ? (
          <div className="w-full md:col-span-2 lg:col-span-4 py-12 text-center text-slate-500 text-xs">
            No weekend getaways found for this duration. Try selecting another filter!
          </div>
        ) : (
          filteredItems.map((item) => (
            <PackageCard
              key={item.id}
              variant="carousel"
              className="md:w-full md:min-w-0 md:shrink"
              id={item.id}
              title={item.title}
              slug={item.slug}
              destination={item.destination}
              image={item.image}
              price={item.price}
              originalPrice={item.originalPrice}
              durationDays={item.days}
              durationLabel={item.durationText}
              subtitle={`${item.durationText} • ${item.driveTimeText} • ${item.itinerary}`}
              badge={item.badge}
              rating={item.rating}
              reviewsCount={item.reviewsCount}
            />
          ))
        )}
      </div>
    </section>
  )
}
