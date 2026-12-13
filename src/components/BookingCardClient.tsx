"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Calendar, Users, Check, Heart, ShoppingCart } from "lucide-react"
import { useCart, useWishlist } from "@/context/CartWishlistContext"

interface AvailableDate {
  id: string
  startDate: string | Date
  endDate: string | Date
  spotsLeft: number
  isAvailable: boolean
}

interface Package {
  id: string
  title: string
  slug: string
  pricePerPerson: number | string
  durationDays: number
  maxTravelers: number
  images: string[]
  availableDates: AvailableDate[]
  avgRating: number
  destination: string
}

interface BookingCardClientProps {
  pkg: Package
}

export default function BookingCardClient({ pkg }: BookingCardClientProps) {
  const router = useRouter()
  const { addToCart } = useCart()
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist()

  // Pre-select first date if available
  const [selectedDateId, setSelectedDateId] = useState<string>(
    pkg.availableDates?.[0]?.id ?? ""
  )
  const [travelers, setTravelers] = useState<number>(2)
  const [addedToCartToast, setAddedToCartToast] = useState(false)

  const selectedDate = pkg.availableDates.find((d) => d.id === selectedDateId)
  const isWishlisted = isInWishlist(pkg.id)

  const formatPrice = (price: number | string) =>
    `₹${Number(price).toLocaleString("en-IN")}`

  const formatDate = (date: string | Date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })

  const handleWishlistToggle = () => {
    if (isWishlisted) {
      removeFromWishlist(pkg.id)
    } else {
      const added = addToWishlist({
        id: pkg.id,
        title: pkg.title,
        slug: pkg.slug,
        image: pkg.images[0] ?? "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800&q=80",
        destination: pkg.destination,
        pricePerPerson: Number(pkg.pricePerPerson),
        durationDays: pkg.durationDays,
        avgRating: pkg.avgRating,
      })
      if (!added) {
        router.push(`/login?callbackUrl=/packages/${pkg.slug}`)
      }
    }
  }

  const handleAddToCart = () => {
    if (!selectedDate) return

    const added = addToCart({
      packageId: pkg.id,
      title: pkg.title,
      slug: pkg.slug,
      image: pkg.images[0] ?? "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800&q=80",
      destination: pkg.destination,
      pricePerPerson: Number(pkg.pricePerPerson),
      durationDays: pkg.durationDays,
      selectedDateId: selectedDate.id,
      startDate: new Date(selectedDate.startDate).toISOString(),
      endDate: new Date(selectedDate.endDate).toISOString(),
      travelers: travelers,
    })

    if (!added) {
      router.push(`/login?callbackUrl=/packages/${pkg.slug}`)
      return
    }

    setAddedToCartToast(true)
    setTimeout(() => setAddedToCartToast(false), 3000)
  }

  return (
    <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] space-y-5 shadow-[var(--shadow)] relative">
      
      {/* Price & Wishlist Header */}
      <div className="flex justify-between items-start">
        <div>
          <p className="text-[var(--text-secondary)] text-sm font-medium">Starting from</p>
          <p className="text-3xl font-bold text-[var(--text)] font-heading">
            {formatPrice(pkg.pricePerPerson)}
            <span className="text-[var(--text-muted)] text-base font-normal"> /person</span>
          </p>
        </div>
        
        <button
          onClick={handleWishlistToggle}
          className={`p-3 rounded-xl border transition-all cursor-pointer shadow-sm ${
            isWishlisted
              ? "bg-red-500/10 border-red-500/20 text-red-500 hover:bg-red-500/20"
              : "border-[var(--border)] hover:bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-red-500 hover:border-red-300"
          }`}
          title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart className={`w-5 h-5 ${isWishlisted ? "fill-red-500" : ""}`} />
        </button>
      </div>

      {/* Quick Info Grid */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
          <p className="text-[var(--text-muted)] text-xs mb-1 font-semibold uppercase tracking-wider">Duration</p>
          <p className="text-[var(--text)] text-sm font-bold">{pkg.durationDays} Days</p>
        </div>
        <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
          <p className="text-[var(--text-muted)] text-xs mb-1 font-semibold uppercase tracking-wider">Max Group</p>
          <p className="text-[var(--text)] text-sm font-bold">{pkg.maxTravelers} People</p>
        </div>
      </div>

      {/* Available Dates Selection */}
      {pkg.availableDates.length > 0 ? (
        <div>
          <p className="text-[var(--text-secondary)] text-xs font-bold uppercase tracking-wider mb-2.5 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[var(--accent)]" />
            1. Select Travel Date
          </p>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1 scrollbar-hide">
            {pkg.availableDates.map((date) => {
              const isSelected = date.id === selectedDateId
              return (
                <button
                  key={date.id}
                  onClick={() => setSelectedDateId(date.id)}
                  className={`w-full text-left flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm"
                      : "border-[var(--border)] bg-[var(--surface-2)] hover:bg-white text-[var(--text)]"
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold">{formatDate(date.startDate)}</p>
                    <p className="text-[10px] text-[var(--text-secondary)] font-medium">to {formatDate(date.endDate)}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-lg border ${
                    isSelected
                      ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                      : date.spotsLeft <= 3
                      ? "bg-red-500/10 text-red-500 border-red-500/10"
                      : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)]"
                  }`}>
                    {date.spotsLeft} spots
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl border border-dashed border-[var(--border)] text-center text-xs font-medium text-[var(--text-muted)]">
          No upcoming batches listed currently. Contact provider for custom dates.
        </div>
      )}

      {/* Travelers Selection Count */}
      {selectedDate && (
        <div className="space-y-2">
          <label className="text-[var(--text-secondary)] text-xs font-bold uppercase tracking-wider flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[var(--accent)]" />
              2. Number of Travelers
            </span>
            <span className="text-[var(--text-muted)] text-[10px]">Max Batch: {selectedDate.spotsLeft}</span>
          </label>
          
          <div className="flex items-center gap-3">
            <button
              disabled={travelers <= 1}
              onClick={() => setTravelers((prev) => prev - 1)}
              className="w-10 h-10 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center font-bold hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed select-none cursor-pointer"
            >
              -
            </button>
            <div className="flex-1 h-10 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-center font-bold text-sm text-[var(--text)]">
              {travelers}
            </div>
            <button
              disabled={travelers >= selectedDate.spotsLeft}
              onClick={() => setTravelers((prev) => prev + 1)}
              className="w-10 h-10 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center font-bold hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed select-none cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      )}

      {/* Total summary */}
      {selectedDate && (
        <div className="pt-2 border-t border-[var(--border)] flex justify-between items-baseline text-sm font-semibold">
          <span className="text-[var(--text-secondary)]">Subtotal ({travelers} travelers)</span>
          <span className="text-lg font-bold text-[var(--text)]">{formatPrice(Number(pkg.pricePerPerson) * travelers)}</span>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-2 pt-2">
        <button
          onClick={handleAddToCart}
          disabled={!selectedDate}
          className="w-full py-4 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-soft)] hover:bg-[var(--accent)] text-[var(--accent)] hover:text-white font-semibold text-center transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ShoppingCart className="w-4 h-4" />
          Add to Cart
        </button>

        <Link
          href={
            selectedDate
              ? `/packages/${pkg.slug}/book?dateId=${selectedDate.id}&travelers=${travelers}`
              : "#"
          }
          className={`block w-full py-4 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] font-semibold text-center transition-all duration-200 shadow-[var(--shadow)] hover:shadow-[var(--shadow-lg)] hover:-translate-y-0.5 active:translate-y-0 ${
            !selectedDate ? "pointer-events-none opacity-50" : ""
          }`}
        >
          Book Now
        </Link>
      </div>

      <p className="text-[var(--text-muted)] text-[10px] text-center font-medium">
        Razorpay / Stripe Secure Payments. Free cancellations 7 days prior.
      </p>

      {/* Cart Toast Message */}
      {addedToCartToast && (
        <div className="absolute inset-x-4 -top-12 bg-green-500 text-white rounded-xl py-3 px-4 flex items-center justify-between text-xs font-bold shadow-lg animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-1.5">
            <Check className="w-4 h-4" />
            <span>Successfully added to Cart!</span>
          </div>
          <Link href="/cart" className="underline hover:text-green-100">
            View Cart
          </Link>
        </div>
      )}

      {/* Trust Signals */}
      <div className="pt-2 border-t border-[var(--border)] space-y-2">
        {[
          "Free cancellation up to 7 days before",
          "Secure payment via Razorpay / Stripe",
          "24/7 customer support",
        ].map((item) => (
          <div key={item} className="flex items-center gap-2 text-[var(--text-muted)] text-xs font-medium">
            <Check className="w-3 h-3 text-[var(--accent)] flex-shrink-0" />
            {item}
          </div>
        ))}
      </div>

    </div>
  )
}
