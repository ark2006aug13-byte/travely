"use client"

import React, { useState, useEffect, useRef } from "react"
import Image from "next/image"
import { Star, ChevronLeft, ChevronRight, Quote } from "lucide-react"

interface ReviewCard {
  id: string
  name: string
  location: string
  avatar: string
  trip: string
  stars: number
  quote: string
  date: string
}

const REVIEWS_DATA: ReviewCard[] = [
  {
    id: "rev-1",
    name: "Priya & Rohit Sharma",
    location: "New Delhi, India",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80",
    trip: "Booked: Swiss Alps Scenic Rail • June 2024",
    stars: 5,
    quote:
      "Travelytrip made our anniversary trip to Switzerland completely seamless and stress-free! The scenic train routes, boutique mountain chalets, and 24/7 concierge support made it the best vacation of our lives. 10/10 recommend to everyone!",
    date: "✔ Verified Traveler",
  },
  {
    id: "rev-2",
    name: "Rohit & Megha Kapoor",
    location: "Mumbai, India",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80",
    trip: "Maldives Overwater Retreat • 5 Days",
    stars: 5,
    quote:
      "Our honeymoon was pure perfection! The private speedboat pickup, sunset dolphin cruise, and complimentary candlelit beach dinner were beyond what we dreamed of. Thank you Travelytrip!",
    date: "Verified Booking • Sep 2026",
  },
  {
    id: "rev-3",
    name: "Aditya & Friends",
    location: "Bengaluru, India",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80",
    trip: "Rishikesh Himalayan Adventure • 3 Days",
    stars: 5,
    quote:
      "Grade IV river rafting, luxury cliffside tents, and evening bonfires by the Ganges. The local tour guides were exceptionally knowledgeable and safety precautions were top tier.",
    date: "Verified Booking • Oct 2026",
  },
  {
    id: "rev-4",
    name: "Dr. Arvind Swaminathan",
    location: "Chennai, India",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80",
    trip: "Kerala Backwaters & Houseboat • 5 Days",
    stars: 5,
    quote:
      "Traveling with senior parents can be stressful, but the custom chauffeur and ground support provided by Travelytrip were outstanding. Truly a five-star hospitality experience.",
    date: "Verified Booking • Aug 2026",
  },
]

export default function ReviewsCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPaused, setIsPaused] = useState(false)
  const touchStartXRef = useRef<number | null>(null)
  const touchEndXRef = useRef<number | null>(null)

  // Auto-advance every 5 seconds, pause on hover
  useEffect(() => {
    if (isPaused) return

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % REVIEWS_DATA.length)
    }, 5000)

    return () => clearInterval(timer)
  }, [isPaused])

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? REVIEWS_DATA.length - 1 : prev - 1))
  }

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % REVIEWS_DATA.length)
  }

  // Mobile Touch Swipe Handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX
    touchEndXRef.current = null
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndXRef.current = e.touches[0].clientX
  }

  const handleTouchEnd = () => {
    if (!touchStartXRef.current || !touchEndXRef.current) return
    const diff = touchStartXRef.current - touchEndXRef.current
    const threshold = 50 // minimum distance to count as swipe

    if (diff > threshold) {
      // Swiped left -> next
      handleNext()
    } else if (diff < -threshold) {
      // Swiped right -> prev
      handlePrev()
    }

    touchStartXRef.current = null
    touchEndXRef.current = null
  }

  const activeReview = REVIEWS_DATA[currentIndex]

  return (
    <section
      aria-label="Traveler Reviews"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 my-6 sm:my-12"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Section Header */}
      <div className="flex items-end justify-between mb-4 sm:mb-6">
        <div>
          <div className="text-xs font-semibold tracking-wider uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1.5 mb-1.5">
            <span>⭐ REAL TRAVELERS, REAL MEMORIES</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
            Memories That Last a Lifetime
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl font-normal leading-relaxed">
            Read honest experiences from travelers who explored the world through Travelytrip
          </p>
        </div>

        {/* Carousel Arrow Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous review"
            className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-2xs cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next review"
            className="w-9 h-9 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition shadow-2xs cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Review Card Showcase */}
      <div
        className="relative bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-100 dark:border-slate-800 p-6 sm:p-10 shadow-sm min-h-[260px] flex flex-col justify-between"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <Quote className="absolute top-6 right-6 w-12 h-12 text-slate-200 dark:text-slate-800 -z-0" />

        {/* Review Content */}
        <div className="relative z-10">
          {/* Star Rating */}
          <div className="flex items-center gap-1 mb-4" aria-label={`${activeReview.stars} out of 5 stars`}>
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className="w-4 h-4 fill-amber-400 text-amber-400"
              />
            ))}
            <span className="ml-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
              5.0 / 5.0
            </span>
          </div>

          {/* Quote Body */}
          <p className="text-base md:text-lg font-normal text-slate-700 dark:text-slate-200 italic leading-relaxed">
            &ldquo;{activeReview.quote}&rdquo;
          </p>
        </div>

        {/* Reviewer Details Footer */}
        <div className="relative z-10 flex items-center justify-between pt-6 border-t border-slate-100 dark:border-slate-800 mt-6 flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <Image
              src={activeReview.avatar}
              alt={activeReview.name}
              width={48}
              height={48}
              unoptimized
              className="w-12 h-12 rounded-full object-cover border-2 border-white dark:border-slate-800 shadow-xs"
            />
            <div>
              <h4 className="font-semibold text-sm text-slate-900 dark:text-white">
                {activeReview.name}
              </h4>
              <p className="text-xs text-slate-500 font-normal">
                {activeReview.trip}
              </p>
              <p className="text-[11px] text-slate-400">
                {activeReview.location}
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="inline-block px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px] font-semibold border border-emerald-200/60 dark:border-emerald-900/40">
              {activeReview.date}
            </span>
          </div>
        </div>

        {/* Carousel Dots */}
        <div className="flex items-center justify-center gap-1.5 mt-6 pt-2">
          {REVIEWS_DATA.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setCurrentIndex(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                currentIndex === i
                  ? "w-7 bg-blue-600 dark:bg-blue-400"
                  : "w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
