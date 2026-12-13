"use client"

import React, { useState, useEffect, useRef } from "react"
import Image from "next/image"
import { Play, X, MapPin } from "lucide-react"

export interface TravelVideo {
  id: string
  title: string
  destination: string
  duration: string
  youtubeId: string
  thumbnailUrl: string
}

export const TRAVEL_VIDEOS: TravelVideo[] = [
  {
    id: "vid-1",
    title: "Sunrise Hot Air Balloon in Cappadocia",
    destination: "Cappadocia, Turkey",
    duration: "1:42 min",
    youtubeId: "L_LUpnjgPso",
    thumbnailUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80",
  },
  {
    id: "vid-2",
    title: "Overwater Villa Tour - Maldives",
    destination: "North Malé Atoll, Maldives",
    duration: "2:15 min",
    youtubeId: "Y4v7_q6JdCY",
    thumbnailUrl: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1000&q=80",
  },
  {
    id: "vid-3",
    title: "Scuba Diving at Havelock Island",
    destination: "Andaman Islands, India",
    duration: "1:58 min",
    youtubeId: "1La4QzGeaaQ",
    thumbnailUrl: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1000&q=80",
  },
  {
    id: "vid-4",
    title: "Ganga Aarti Experience - Varanasi",
    destination: "Varanasi Ghats, India",
    duration: "1:20 min",
    youtubeId: "lV5aM493T3I",
    thumbnailUrl: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1000&q=80",
  },
]

export default function VideoSection() {
  const [activeVideo, setActiveVideo] = useState<TravelVideo | null>(null)
  const lastActiveElementRef = useRef<HTMLElement | null>(null)

  // Handle ESC key and focus management
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && activeVideo) {
        setActiveVideo(null)
        lastActiveElementRef.current?.focus()
      }
    }

    if (activeVideo) {
      document.body.style.overflow = "hidden"
      window.addEventListener("keydown", handleKeyDown)
    } else {
      document.body.style.overflow = ""
    }

    return () => {
      document.body.style.overflow = ""
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [activeVideo])

  const openVideo = (video: TravelVideo, triggerElem: HTMLElement) => {
    lastActiveElementRef.current = triggerElem
    setActiveVideo(video)
  }

  const closeVideo = () => {
    setActiveVideo(null)
    lastActiveElementRef.current?.focus()
  }

  return (
    <section className="space-y-4">
      {/* Section Header */}
      <div className="mb-4 sm:mb-6 px-4 sm:px-6 md:px-0">
        <div className="text-xs font-semibold tracking-wider uppercase text-amber-600 dark:text-amber-400 flex items-center gap-1.5 mb-1.5">
          <span>🎬 VIDEO REELS & GUIDES</span>
        </div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Watch Before You Wander
          </h2>
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(
                new CustomEvent("open-travely-ai", {
                  detail: { message: "Show me video recommendations and custom itineraries for top vacation spots!" },
                })
              )
            }}
            className="text-xs sm:text-sm font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5 cursor-pointer shrink-0"
          >
            <span>Explore all reels</span>
            <span>→</span>
          </button>
        </div>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-2xl font-normal leading-relaxed">
          Get a real preview of experiences, stays and hidden gems captured by our community
        </p>
      </div>

      {/* 2x2 Grid on Mobile, 4-Col Desktop */}
      <div className="grid grid-cols-2 gap-3 md:grid md:grid-cols-2 lg:grid-cols-4 md:gap-6 px-4 sm:px-6 md:px-0 pb-3 md:pb-0">
        {TRAVEL_VIDEOS.slice(0, 4).map((video) => (
          <div
            key={video.id}
            role="button"
            tabIndex={0}
            onClick={(e) => openVideo(video, e.currentTarget)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                openVideo(video, e.currentTarget)
              }
            }}
            aria-label={`Play preview video: ${video.title}`}
            className="group relative rounded-2xl overflow-hidden aspect-[4/5] md:aspect-video bg-slate-900 cursor-pointer shadow-md hover:shadow-xl transition-all focus:outline-none focus:ring-4 focus:ring-blue-500/40"
          >
            {/* Lazy Thumbnail Image */}
            <Image
              src={video.thumbnailUrl}
              alt={video.title}
              fill
              unoptimized
              loading="lazy"
              onError={(e) => {
                e.currentTarget.src =
                  "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80"
              }}
              className="object-cover opacity-85 group-hover:scale-105 group-hover:opacity-95 transition-all duration-500"
            />

            {/* Dark Readability Gradient Mask */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-black/20 pointer-events-none" />

            {/* Centered glassmorphic play button */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 md:w-16 md:h-16 rounded-full bg-white/80 md:bg-blue-600/90 text-blue-600 md:text-white flex items-center justify-center shadow-xl group-hover:scale-110 active:scale-95 transition-all duration-300 ring-2 md:ring-4 ring-white/30 backdrop-blur-sm">
                <Play className="w-3.5 h-3.5 md:w-7 md:h-7 fill-blue-600 md:fill-white translate-x-0.5" />
              </div>
            </div>

            {/* Top Badges */}
            <div className="absolute top-2 left-2 sm:top-3 sm:left-3 z-10 flex items-center gap-1.5">
              <span className="px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full text-[9px] sm:text-[10px] font-bold bg-black/60 backdrop-blur-md text-white border border-white/10 flex items-center gap-1">
                <MapPin className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-rose-400 shrink-0" />
                <span className="truncate max-w-[70px] sm:max-w-none">{video.destination}</span>
              </span>
            </div>

            {/* Top Duration Badge */}
            <div className="absolute top-2 right-2 sm:top-3 sm:right-3 z-10">
              <span className="text-[10px] bg-black/60 text-white px-2 py-0.5 rounded-md font-medium backdrop-blur-sm border border-white/10">
                {video.duration}
              </span>
            </div>

            {/* Bottom Meta Overlay */}
            <div className="absolute bottom-2 sm:bottom-3 inset-x-2 sm:inset-x-3.5 z-10 flex flex-col md:flex-row md:items-center md:justify-between text-white">
              <div className="min-w-0 pr-1">
                <p className="text-[10px] text-white/80 line-clamp-1 flex md:hidden items-center gap-1 mb-0.5">
                  <MapPin className="w-2.5 h-2.5 text-rose-400 shrink-0" />
                  <span>{video.destination}</span>
                </p>
                <h3 className="font-semibold text-xs md:text-base text-white truncate drop-shadow-sm group-hover:text-blue-200 transition-colors">
                  {video.title}
                </h3>
              </div>
              <span className="hidden md:inline-block px-2 py-0.5 rounded text-xs font-normal bg-black/70 backdrop-blur-sm text-slate-200 shrink-0 ml-2">
                {video.duration}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* ── YOUTUBE MODAL (Loads iframe ONLY on click — Facade Pattern) ── */}
      {activeVideo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Playing ${activeVideo.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
          onClick={closeVideo}
        >
          <div
            className="relative w-full max-w-4xl bg-black rounded-2xl overflow-hidden shadow-2xl border border-slate-800 animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header Bar */}
            <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800 text-white">
              <div className="min-w-0 pr-4">
                <h4 className="text-sm font-bold truncate">{activeVideo.title}</h4>
                <p className="text-[11px] text-slate-400">{activeVideo.destination}</p>
              </div>
              <button
                type="button"
                onClick={closeVideo}
                aria-label="Close video player"
                className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* YouTube Iframe Mounted on Click */}
            <div className="relative aspect-video w-full bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
