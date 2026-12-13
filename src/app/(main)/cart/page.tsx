"use client"

import { useCart } from "@/context/CartWishlistContext"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { useEffect } from "react"
import { ShoppingBag, ArrowRight, Trash2, Calendar, ShieldCheck, ArrowLeft } from "lucide-react"

export default function CartPage() {
  const { status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=" + encodeURIComponent(window.location.pathname))
    }
  }, [status, router])

  const { cart, removeFromCart, updateCartTravelers } = useCart()

  const subtotal = cart.reduce((sum, item) => sum + item.pricePerPerson * item.travelers, 0)
  const platformFee = Math.round(subtotal * 0.02)
  const grandTotal = subtotal + platformFee

  const formatPrice = (price: number) =>
    `₹${price.toLocaleString("en-IN")}`

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })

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
            <h1 className="text-3xl font-extrabold text-[var(--text)] font-heading">Your Booking Cart</h1>
            <p className="text-[var(--text-secondary)] text-sm mt-1">Review your planned packages and finalize bookings.</p>
          </div>
          <Link
            href="/packages"
            className="inline-flex items-center gap-2 text-sm text-[var(--accent)] hover:text-[var(--accent-hover)] font-bold transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Continue Browsing
          </Link>
        </div>

        {cart.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            
            {/* Cart Items List */}
            <div className="lg:col-span-2 space-y-6">
              {cart.map((item) => {
                const totalItemPrice = item.pricePerPerson * item.travelers
                return (
                  <div
                    key={item.id}
                    className="p-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)] hover:shadow-md transition-all duration-300 flex flex-col md:flex-row gap-5 relative group"
                  >
                    {/* Item Image */}
                    <div className="w-full md:w-44 h-32 rounded-2xl overflow-hidden bg-[var(--surface-2)] flex-shrink-0 relative">
                      <Image src={item.image} alt={item.title} fill sizes="(max-width: 768px) 100vw, 176px" unoptimized className="object-cover" />
                      <div className="absolute top-2 left-2 px-2.5 py-1 rounded-lg bg-black/60 text-white text-[10px] font-bold">
                        {item.durationDays} Days
                      </div>
                    </div>

                    {/* Item Details */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start gap-4">
                          <h3 className="text-lg font-bold text-[var(--text)] font-heading leading-snug group-hover:text-[var(--accent)] transition-colors">
                            <Link href={`/packages/${item.slug}`}>
                              {item.title}
                            </Link>
                          </h3>
                          
                          <button
                            onClick={() => removeFromCart(item.id)}
                            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                            title="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        
                        <p className="text-xs text-[var(--text-secondary)] font-medium mt-1">
                          📍 {item.destination}
                        </p>
                      </div>

                      {/* Travel Date & Travelers count */}
                      <div className="mt-4 pt-4 border-t border-[var(--border)] flex flex-wrap gap-4 items-center justify-between">
                        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] font-medium">
                          <Calendar className="w-4 h-4 text-[var(--accent)]" />
                          <span>{formatDate(item.startDate)} to {formatDate(item.endDate)}</span>
                        </div>

                        {/* Quantity Counter */}
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[var(--text-muted)] font-semibold uppercase tracking-wider mr-1">Travelers:</span>
                          <button
                            disabled={item.travelers <= 1}
                            onClick={() => updateCartTravelers(item.id, item.travelers - 1)}
                            className="w-7 h-7 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center font-bold text-xs hover:bg-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed select-none cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-6 text-center text-xs font-bold text-[var(--text)]">{item.travelers}</span>
                          <button
                            onClick={() => updateCartTravelers(item.id, item.travelers + 1)}
                            className="w-7 h-7 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center font-bold text-xs hover:bg-white transition-colors select-none cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Pricing details and Checkout Trigger */}
                    <div className="md:w-44 flex flex-col justify-between items-end border-t md:border-t-0 md:border-l border-[var(--border)] pt-4 md:pt-0 md:pl-5">
                      <div className="text-right">
                        <p className="text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-wider">Per Person</p>
                        <p className="text-sm font-bold text-[var(--text-secondary)]">{formatPrice(item.pricePerPerson)}</p>
                        
                        <p className="text-[var(--text-muted)] text-[10px] font-bold uppercase tracking-wider mt-2">Subtotal</p>
                        <p className="text-base font-bold text-[var(--text)]">{formatPrice(totalItemPrice)}</p>
                      </div>

                      <Link
                        href={`/packages/${item.slug}/book?dateId=${item.selectedDateId}&travelers=${item.travelers}`}
                        className="w-full mt-4 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold text-center transition-all shadow-[var(--shadow-sm)] hover:-translate-y-0.5"
                      >
                        Book Item
                      </Link>
                    </div>

                  </div>
                )
              })}
            </div>

            {/* Cart Summary Panel */}
            <div className="lg:col-span-1">
              <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow)] space-y-6 sticky top-28">
                <h3 className="text-lg font-bold text-[var(--text)] font-heading border-b border-[var(--border)] pb-3">Cart Summary</h3>

                {/* Calculations details */}
                <div className="space-y-3.5 text-sm">
                  {cart.map((item) => (
                    <div key={item.id} className="flex justify-between items-start text-xs">
                      <span className="text-[var(--text-secondary)] line-clamp-1 max-w-[180px]">{item.title}</span>
                      <span className="text-[var(--text)] font-semibold">{formatPrice(item.pricePerPerson * item.travelers)}</span>
                    </div>
                  ))}

                  <div className="pt-3 border-t border-[var(--border)] flex justify-between">
                    <span className="text-[var(--text-secondary)]">Items Subtotal</span>
                    <span className="text-[var(--text)] font-semibold">{formatPrice(subtotal)}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span className="text-[var(--text-secondary)] flex items-center gap-1">
                      Platform Fee (2%)
                      <span className="text-[10px] text-[var(--text-muted)] font-bold">Razorpay</span>
                    </span>
                    <span className="text-[var(--text)] font-semibold">{formatPrice(platformFee)}</span>
                  </div>
                  
                  <div className="pt-3 border-t border-[var(--border)] flex justify-between items-baseline">
                    <span className="text-[var(--text)] font-bold">Total Amount</span>
                    <span className="text-2xl font-black text-[var(--accent)]">{formatPrice(grandTotal)}</span>
                  </div>
                </div>

                {/* Safe Signals */}
                <div className="p-3.5 rounded-2xl bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-[var(--accent)] flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold text-[var(--text)]">Razorpay Secure Checkout</p>
                    <p className="text-[10px] text-[var(--text-secondary)] leading-relaxed mt-0.5">
                      Your payments are completely protected. Complete each package checkout securely.
                    </p>
                  </div>
                </div>

                <div className="pt-1">
                  <p className="text-[var(--text-muted)] text-[10px] text-center font-medium">
                    Please finalize individual bookings in your cart. Travel arrangements are processed per provider.
                  </p>
                </div>
              </div>
            </div>

          </div>
        ) : (
          /* Empty Cart State */
          <div className="max-w-md mx-auto text-center py-20 px-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-sm)]">
            <div className="w-16 h-16 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center mx-auto mb-6">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-[var(--text)] font-heading">Your cart is empty</h2>
            <p className="text-[var(--text-secondary)] text-sm mt-2 max-w-xs mx-auto">
              Start planning your next adventure! Browse our handpicked, premium packages.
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
