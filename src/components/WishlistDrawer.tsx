"use client"

import React, { useEffect } from "react"
import Link from "next/link"
import Image from "next/image"
import { Heart, X, Trash2, Sparkles, ArrowRight, MapPin, Clock } from "lucide-react"
import { useWishlist } from "@/context/CartWishlistContext"

export default function WishlistDrawer() {
  const {
    wishlistItems,
    isWishlistOpen,
    setIsWishlistOpen,
    removeFromWishlist,
    clearWishlist,
    toastMessage,
  } = useWishlist()

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isWishlistOpen) {
        setIsWishlistOpen(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isWishlistOpen, setIsWishlistOpen])

  // Prevent background scrolling when drawer is open
  useEffect(() => {
    if (isWishlistOpen) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = ""
    }
    return () => {
      document.body.style.overflow = ""
    }
  }, [isWishlistOpen])

  const handlePlanWithAI = () => {
    setIsWishlistOpen(false)
    const tripTitles = wishlistItems.map((item) => item.title).join(", ")
    window.dispatchEvent(
      new CustomEvent("open-travely-ai", {
        detail: {
          destination: wishlistItems[0]?.destination || wishlistItems[0]?.location || "My Wishlist",
          prompt: `Help me compare and plan an itinerary for my saved wishlist trips: ${tripTitles}. Which one offers the best experience and value?`,
        },
      })
    )
  }

  return (
    <>
      {/* Non-intrusive Toast Notification Pill */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-[60] flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-2xl text-xs font-bold border border-slate-700/40 dark:border-slate-200 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Heart className="w-4 h-4 fill-rose-500 text-rose-500 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Backdrop */}
      {isWishlistOpen && (
        <div
          role="presentation"
          onClick={() => setIsWishlistOpen(false)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs transition-opacity duration-300 animate-in fade-in"
        />
      )}

      {/* Slide-over Drawer — mounted only when open so closed empty-wishlist text never clutters other pages */}
      {isWishlistOpen && (
      <aside
        role="dialog"
        aria-label="Saved Trips Wishlist"
        aria-modal="true"
        className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white dark:bg-slate-900 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col justify-between transition-transform duration-300 ease-in-out translate-x-0"
      >
        {/* Drawer Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-500">
              <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white font-heading">
                  Saved Trips
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400">
                  {wishlistItems.length} {wishlistItems.length === 1 ? "Trip" : "Trips"}
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Your personalized travel bucket list</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {wishlistItems.length > 0 && (
              <button
                type="button"
                onClick={clearWishlist}
                className="text-[11px] font-bold text-slate-500 hover:text-rose-600 transition cursor-pointer px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Clear all
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsWishlistOpen(false)}
              aria-label="Close saved trips drawer"
              className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {wishlistItems.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 py-16">
              <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900/40 flex items-center justify-center text-rose-500 mb-4 shadow-xs">
                <Heart className="w-8 h-8 text-rose-400" />
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                Your wishlist is empty
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mb-6">
                Explore our trending destinations and packages to save your dream vacations.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsWishlistOpen(false)
                  const el = document.getElementById("favourite-trips")
                  if (el) {
                    el.scrollIntoView({ behavior: "smooth" })
                  } else {
                    window.location.href = "/packages"
                  }
                }}
                className="px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <span>Explore Favourite Trips</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            wishlistItems.map((item) => {
              const displayPrice = item.price ?? item.pricePerPerson ?? 0
              const formattedPrice =
                typeof displayPrice === "number"
                  ? `₹${displayPrice.toLocaleString("en-IN")}`
                  : displayPrice.toString().startsWith("₹")
                  ? displayPrice
                  : `₹${displayPrice}`

              const formattedOriginal = item.originalPrice
                ? typeof item.originalPrice === "number"
                  ? `₹${item.originalPrice.toLocaleString("en-IN")}`
                  : item.originalPrice.toString().startsWith("₹")
                  ? item.originalPrice
                  : `₹${item.originalPrice}`
                : null

              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-3 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:bg-slate-100/60 dark:hover:bg-slate-800/80 transition-all group"
                >
                  <Image
                    src={item.image}
                    alt={item.title}
                    width={80}
                    height={80}
                    unoptimized
                    onError={(e) => {
                      e.currentTarget.src =
                        "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80"
                    }}
                    className="w-20 h-20 rounded-xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                  />
                  <div className="min-w-0 flex-1 flex flex-col justify-between h-20">
                    <div>
                      <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-500 dark:text-slate-400 mb-0.5">
                        <span className="flex items-center gap-0.5 truncate">
                          <MapPin className="w-2.5 h-2.5 text-blue-500 shrink-0" />
                          {item.location || item.destination || "Destination"}
                        </span>
                        {item.duration && (
                          <>
                            <span>•</span>
                            <span className="flex items-center gap-0.5 shrink-0">
                              <Clock className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                              {item.duration}
                            </span>
                          </>
                        )}
                      </div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate group-hover:text-blue-600 transition-colors">
                        {item.title}
                      </h4>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                          {formattedPrice}
                        </span>
                        {formattedOriginal && (
                          <span className="text-[10px] text-slate-400 line-through">
                            {formattedOriginal}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Link
                          href={`/packages/${item.slug}`}
                          onClick={() => setIsWishlistOpen(false)}
                          className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 text-[11px] font-bold flex items-center gap-1 transition"
                        >
                          <span>View</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeFromWishlist(item.id)}
                          aria-label={`Remove ${item.title} from wishlist`}
                          className="p-1.5 text-slate-400 hover:text-rose-500 transition cursor-pointer rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="Remove from saved trips"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Drawer Footer */}
        {wishlistItems.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Total Saved Trips</span>
              <span className="font-bold text-slate-900 dark:text-white">
                {wishlistItems.length} {wishlistItems.length === 1 ? "Trip" : "Trips"}
              </span>
            </div>

            <button
              type="button"
              onClick={handlePlanWithAI}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs shadow-md transition-all active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>✨ Compare / Plan Saved Trips with AI</span>
            </button>

            <Link
              href="/wishlist"
              onClick={() => setIsWishlistOpen(false)}
              className="block text-center text-[11px] font-semibold text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition pt-0.5"
            >
              Open Full Wishlist Page →
            </Link>
          </div>
        )}
      </aside>
      )}
    </>
  )
}
