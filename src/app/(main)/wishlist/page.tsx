"use client"

import { useWishlist } from "@/context/CartWishlistContext"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { useEffect } from "react"
import { Heart, ArrowRight, Trash2, Star, ArrowLeft } from "lucide-react"

export default function WishlistPage() {
  const { status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=" + encodeURIComponent(window.location.pathname))
    }
  }, [status, router])

  const { wishlist, removeFromWishlist } = useWishlist()

  const formatPrice = (price: number) =>
    `₹${price.toLocaleString("en-IN")}`

  if (status === "loading" || status === "unauthenticated") {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center pt-24">
        <div className="text-[var(--text-secondary)] text-sm animate-pulse">
          Verifying session status...
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-32 pb-20">
      <div className="max-w-7xl mx-auto px-6">

        {/* Header */}
        <div className="mb-10 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-extrabold text-[var(--text)] font-heading">My Saved Trips</h1>
            <p className="text-[var(--text-secondary)] text-sm mt-1">Keep track of your dream vacations and book whenever you are ready.</p>
          </div>
          <Link
            href="/packages"
            className="inline-flex items-center gap-2 text-sm text-[var(--accent)] hover:text-[var(--accent-hover)] font-bold transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Find More Packages
          </Link>
        </div>

        {wishlist.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {wishlist.map((pkg) => (
              <div
                key={pkg.id}
                className="group rounded-3xl overflow-hidden border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent-border-strong)] hover:shadow-lg transition-all duration-300 flex flex-col h-full relative"
              >
                
                {/* Image */}
                <div className="relative h-48 overflow-hidden bg-[var(--surface-2)] shrink-0">
                  <Image
                    src={pkg.image}
                    alt={pkg.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    unoptimized
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  
                  {/* Remove Button Overlay */}
                  <button
                    onClick={() => removeFromWishlist(pkg.id)}
                    className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-red-500 flex items-center justify-center shadow-md transition-all active:scale-95 cursor-pointer"
                    title="Remove from Wishlist"
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </button>

                  {/* Rating Badge */}
                  <div className="absolute top-4 left-4 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/60 text-white text-[10px] font-bold">
                    <Star className="w-3 h-3 text-[var(--warning)] fill-[var(--warning)]" />
                    <span>{(pkg.avgRating ?? 4.8).toFixed(1)}</span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 flex flex-col flex-grow justify-between">
                  <div className="space-y-2">
                    <p className="text-[var(--text-muted)] text-[10px] font-extrabold uppercase tracking-wider">
                      📍 {pkg.destination}
                    </p>
                    <h3 className="text-[var(--text)] font-bold text-base line-clamp-2 font-heading leading-snug group-hover:text-[var(--accent)] transition-colors">
                      <Link href={`/packages/${pkg.slug}`}>
                        {pkg.title}
                      </Link>
                    </h3>
                  </div>

                  <div className="mt-5 pt-4 border-t border-[var(--border)] flex items-center justify-between">
                    <div>
                      <p className="text-[var(--text-muted)] text-[9px] font-bold uppercase tracking-wider">Starting from</p>
                      <p className="text-[var(--text)] font-bold text-base leading-none mt-0.5">
                        {formatPrice(Number(pkg.pricePerPerson ?? pkg.price ?? 0))}
                      </p>
                    </div>

                    <Link
                      href={`/packages/${pkg.slug}`}
                      className="px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition-all shadow-[var(--shadow-sm)] hover:-translate-y-0.5"
                    >
                      View & Book
                    </Link>
                  </div>
                </div>

              </div>
            ))}
          </div>
        ) : (
          /* Empty State */
          <div className="max-w-md mx-auto text-center py-20 px-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
            <div className="w-16 h-16 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-6">
              <Heart className="w-8 h-8 fill-red-500" />
            </div>
            <h2 className="text-xl font-bold text-[var(--text)] font-heading">Your wishlist is empty</h2>
            <p className="text-[var(--text-secondary)] text-sm mt-2 max-w-xs mx-auto">
              Save your favorite trips here so you can find them easily later.
            </p>
            <Link
              href="/packages"
              className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-bold transition-all shadow-[var(--shadow)] hover:-translate-y-0.5"
            >
              Explore Packages
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

      </div>
    </div>
  )
}
