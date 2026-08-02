"use client"

import { useState, useEffect, Suspense } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { useSession } from "next-auth/react"
import Link from "next/link"
import { ArrowLeft, Calendar, Users, Clock, MapPin, Star, Loader2, Check, Tag } from "lucide-react"

type AvailableDate = {
  id: string
  startDate: string
  endDate: string
  spotsLeft: number
}

type Package = {
  id: string
  title: string
  slug: string
  destination: string
  country: string
  durationDays: number
  pricePerPerson: number
  maxTravelers: number
  images: string[]
  avgRating: number
  inclusions: string[]
  availableDates: AvailableDate[]
  provider: { businessName: string }
}

function BookingPageContent() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data: session, status } = useSession()
  const slug = params.slug as string

  const dateIdParam = searchParams ? searchParams.get("dateId") : null
  const travelersParam = searchParams ? searchParams.get("travelers") : null

  const [pkg, setPkg] = useState<Package | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedDate, setSelectedDate] = useState<AvailableDate | null>(null)
  const [travelers, setTravelers] = useState(1)
  const [notes, setNotes] = useState("")
  const [isBooking, setIsBooking] = useState(false)
  const [error, setError] = useState("")

  // Promo, bank offer, wallet states
  const [couponInput, setCouponInput] = useState("")
  const [appliedCoupon, setAppliedCoupon] = useState("")
  const [promoError, setPromoError] = useState("")
  const [promoSuccess, setPromoSuccess] = useState("")
  const [bankOffers, setBankOffers] = useState<any[]>([])
  const [selectedBankOfferId, setSelectedBankOfferId] = useState("")
  const [applyWallet, setApplyWallet] = useState(false)
  const [walletBalance, setWalletBalance] = useState(0)
  const [availableCoupons, setAvailableCoupons] = useState<any[]>([])

  useEffect(() => {
    if (status === "unauthenticated") {
      const dateQuery = dateIdParam ? `&dateId=${dateIdParam}` : ""
      const travelersQuery = travelersParam ? `&travelers=${travelersParam}` : ""
      router.push(`/login?callbackUrl=/packages/${slug}/book?${dateQuery}${travelersQuery}`)
    }
  }, [status, router, slug, dateIdParam, travelersParam])

  useEffect(() => {
    async function fetchPackage() {
      const res = await fetch(`/api/packages/${slug}`)
      const data = await res.json()
      setPkg(data)
      setLoading(false)
    }
    fetchPackage()
  }, [slug])

  // Fetch Wallet Balance
  useEffect(() => {
    async function getWallet() {
      try {
        const res = await fetch("/api/user/wallet")
        if (res.ok) {
          const data = await res.json()
          setWalletBalance(data.balance)
        }
      } catch (err) {
        console.error("Wallet loading error:", err)
      }
    }
    if (status === "authenticated") {
      getWallet()
    }
  }, [status])

  // Fetch Available Coupons for this Package
  useEffect(() => {
    async function getAvailableCoupons() {
      if (!pkg) return
      try {
        const res = await fetch(`/api/coupons/available?packageId=${pkg.id}`)
        if (res.ok) {
          const data = await res.json()
          setAvailableCoupons(data.coupons || [])
        }
      } catch (err) {
        console.error("Coupons loading error:", err)
      }
    }
    getAvailableCoupons()
  }, [pkg])

  // Pre-fill selectedDate and travelers count from query parameters
  useEffect(() => {
    if (pkg) {
      if (dateIdParam) {
        const match = pkg.availableDates.find((d) => d.id === dateIdParam)
        if (match) setSelectedDate(match)
      } else if (pkg.availableDates.length > 0 && !selectedDate) {
        setSelectedDate(pkg.availableDates[0])
      }

      if (travelersParam) {
        const val = parseInt(travelersParam, 10)
        if (!isNaN(val) && val > 0) setTravelers(val)
      }
    }
  }, [pkg, dateIdParam, travelersParam])

  // Run dynamic calculation on checkout modifiers
  useEffect(() => {
    async function calculatePricing() {
      if (!pkg) return
      try {
        const res = await fetch("/api/coupons/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: appliedCoupon || undefined,
            packageId: pkg.id,
            travelers,
            pricePerPerson: pkg.pricePerPerson,
            bankOfferId: selectedBankOfferId || undefined,
            applyWallet
          })
        })
        const data = await res.json()
        if (res.ok) {
          setBreakdown(data.breakdown)
          if (data.bankOffers) {
            setBankOffers(data.bankOffers)
          }
        }
      } catch (err) {
        console.error("Pricing breakdown calculation error:", err)
      }
    }
    calculatePricing()
  }, [pkg, travelers, appliedCoupon, selectedBankOfferId, applyWallet])

  const handleApplyCoupon = async () => {
    if (!pkg) return
    setPromoError("")
    setPromoSuccess("")
    
    if (!couponInput) {
      setAppliedCoupon("")
      return
    }

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponInput,
          packageId: pkg.id,
          travelers,
          pricePerPerson: pkg.pricePerPerson
        })
      })

      const data = await res.json()
      if (!res.ok) {
        setPromoError(data.error || "Invalid coupon code")
      } else {
        setAppliedCoupon(couponInput.toUpperCase())
        setPromoSuccess(`Coupon "${couponInput.toUpperCase()}" applied successfully!`)
      }
    } catch (err) {
      setPromoError("Failed to validate coupon code.")
    }
  }

  const handleRemoveCoupon = () => {
    setAppliedCoupon("")
    setCouponInput("")
    setPromoSuccess("")
    setPromoError("")
  }

  const handleSelectCoupon = (code: string) => {
    setCouponInput(code)
    setAppliedCoupon(code)
    setPromoSuccess(`Coupon "${code}" applied successfully!`)
    setPromoError("")
  }

  const [breakdown, setBreakdown] = useState({
    basePrice: 0,
    promoDiscount: 0,
    bankOfferDiscount: 0,
    walletOffset: 0,
    platformFee: 0,
    grandTotal: 0
  })

  const formatPrice = (price: number) =>
    `₹${price.toLocaleString("en-IN")}`

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric", month: "short", year: "numeric",
    })

  const handleBooking = async () => {
    if (!selectedDate) {
      setError("Please select a travel date")
      return
    }
    if (!pkg) return

    setError("")
    setIsBooking(true)

    try {
      // Step 1: Create booking
      const bookingRes = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: pkg.id,
          availableDateId: selectedDate.id,
          travelers,
          notes,
          totalAmount: breakdown.grandTotal,
          couponCode: appliedCoupon || undefined,
          bankOfferId: selectedBankOfferId || undefined,
          applyWallet
        }),
      })

      const bookingData = await bookingRes.json()

      if (!bookingRes.ok) {
        setError(bookingData.error || "Failed to create booking")
        setIsBooking(false)
        return
      }

      // Step 2: Create Razorpay order
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: bookingData.bookingId,
          amount: breakdown.grandTotal,
        }),
      })

      const orderData = await orderRes.json()

      if (!orderRes.ok) {
        setError(orderData.error || "Payment initialization failed")
        setIsBooking(false)
        return
      }

      const checkoutAccent =
        getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#0575e6"

      // Step 3: Open Razorpay checkout
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Travely",
        description: pkg.title,
        order_id: orderData.orderId,
        prefill: {
          name: session?.user?.name,
          email: session?.user?.email,
        },
        theme: { color: checkoutAccent },
        handler: async (response: any) => {
          // Step 4: Verify payment
          const verifyRes = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              bookingId: bookingData.bookingId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          })

          if (verifyRes.ok) {
            router.push(`/bookings/${bookingData.bookingId}/confirmation`)
          } else {
            setError("Payment verification failed. Contact support.")
            setIsBooking(false)
          }
        },
        modal: {
          ondismiss: () => setIsBooking(false),
        },
      }

      // Load Razorpay script and open
      const rzp = new (window as any).Razorpay(options)
      rzp.open()

    } catch {
      setError("Something went wrong. Please try again.")
      setIsBooking(false)
    }
  }

  if (loading || status === "loading") {
    return (
      <div className="min-h-screen bg-[var(--bg)] pt-24 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin" />
      </div>
    )
  }

  if (!pkg) return null

  return (
    <>
      {/* Razorpay Script */}
      <script src="https://checkout.razorpay.com/v1/checkout.js" async />

      <div className="min-h-screen bg-[var(--bg)] pt-24">
        <div className="max-w-5xl mx-auto px-6 py-8">

          {/* Back */}
          <Link href={`/packages/${slug}`}
            className="inline-flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-secondary)] text-sm mb-8 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to package
          </Link>

          <h1 className="text-3xl font-bold text-[var(--text)] font-heading mb-8">
            Complete your booking
          </h1>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">

            {/* ── Left: Booking Form ── */}
            <div className="lg:col-span-3 space-y-6">

              {/* Package Summary */}
              <div className="flex gap-4 p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <div className="w-20 h-20 rounded-xl overflow-hidden flex-shrink-0 bg-[var(--surface-2)]">
                  {pkg.images[0] && (
                    <img src={pkg.images[0]} alt={pkg.title} className="w-full h-full object-cover" />
                  )}
                </div>
                <div>
                  <h2 className="text-[var(--text)] font-semibold font-heading mb-1">{pkg.title}</h2>
                  <div className="flex items-center gap-3 text-[var(--text-secondary)] text-xs">
                    <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{pkg.destination}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{pkg.durationDays} days</span>
                    <span className="flex items-center gap-1"><Star className="w-3 h-3 text-[var(--warning)] fill-[var(--warning)]" />{pkg.avgRating}</span>
                  </div>
                  <p className="text-[var(--text-muted)] text-xs mt-1">{pkg.provider.businessName}</p>
                </div>
              </div>

              {/* Select Date */}
              <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <h3 className="text-[var(--text)] font-semibold mb-4 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[var(--accent)]" />
                  Select Travel Date
                </h3>
                {pkg.availableDates.length === 0 ? (
                  <p className="text-[var(--text-secondary)] text-sm">No dates available currently.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {pkg.availableDates.map((date) => (
                      <button
                        key={date.id}
                        onClick={() => setSelectedDate(date)}
                        className={`p-4 rounded-xl border text-left transition-all ${
                          selectedDate?.id === date.id
                            ? "border-[color:var(--accent)] bg-[var(--accent-soft)]"
                            : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border)]"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-[var(--text)] text-sm font-medium">{formatDate(date.startDate)}</p>
                          {selectedDate?.id === date.id && (
                            <Check className="w-4 h-4 text-[var(--accent)]" />
                          )}
                        </div>
                        <p className="text-[var(--text-muted)] text-xs">to {formatDate(date.endDate)}</p>
                        <p className={`text-xs mt-2 font-medium ${
                          date.spotsLeft <= 3 ? "text-[var(--danger)]" : "text-[var(--accent)]"
                        }`}>
                          {date.spotsLeft} spots left
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Travelers */}
              <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <h3 className="text-[var(--text)] font-semibold mb-4 flex items-center gap-2">
                  <Users className="w-4 h-4 text-[var(--accent)]" />
                  Number of Travelers
                </h3>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setTravelers(Math.max(1, travelers - 1))}
                    className="w-10 h-10 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors flex items-center justify-center text-xl"
                  >
                    −
                  </button>
                  <span className="text-[var(--text)] text-2xl font-bold w-8 text-center">{travelers}</span>
                  <button
                    onClick={() => setTravelers(Math.min(
                      selectedDate ? selectedDate.spotsLeft : pkg.maxTravelers,
                      travelers + 1
                    ))}
                    className="w-10 h-10 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors flex items-center justify-center text-xl"
                  >
                    +
                  </button>
                  <span className="text-[var(--text-secondary)] text-sm">
                    (max {selectedDate ? selectedDate.spotsLeft : pkg.maxTravelers})
                  </span>
                </div>
              </div>

              {/* Special Requests */}
              <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
                <h3 className="text-[var(--text)] font-semibold mb-4">Special Requests (optional)</h3>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any dietary requirements, special occasions, or other requests..."
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm resize-none"
                />
              </div>

              {error && (
                <div className="px-4 py-3 rounded-xl bg-[var(--danger-soft)] border border-[color:var(--danger-border)] text-[var(--danger)] text-sm">
                  {error}
                </div>
              )}
            </div>

            {/* ── Right: Price Summary & Discount Box ── */}
            <div className="lg:col-span-2 space-y-6">
              
              {/* Discount Entry */}
              <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
                <h3 className="text-[var(--text)] font-semibold font-heading flex items-center gap-1.5 text-sm">
                  <Tag className="w-4 h-4 text-[var(--accent)]" /> Offers & Promotions
                </h3>

                {/* Promo Code Input */}
                <div className="space-y-2">
                  <label className="text-[11px] text-[var(--text-secondary)] font-semibold uppercase">Coupon Code</label>
                  {!appliedCoupon ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="E.g. TRAVELY500"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        className="flex-1 px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="px-4 py-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between p-3 rounded-xl bg-green-500/10 border border-green-500/20 text-xs">
                      <span className="font-mono font-bold text-green-600">{appliedCoupon}</span>
                      <button
                        type="button"
                        onClick={handleRemoveCoupon}
                        className="text-red-500 hover:text-red-600 font-semibold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  {promoError && <p className="text-[10px] text-[var(--danger)] font-medium">{promoError}</p>}
                  {promoSuccess && <p className="text-[10px] text-green-600 font-medium">{promoSuccess}</p>}
                </div>

                {/* List of Available Vouchers inside checkout page */}
                {availableCoupons.length > 0 && !appliedCoupon && (
                  <div className="space-y-2 pt-2 border-t border-[var(--border)]">
                    <label className="text-[10px] text-[var(--text-secondary)] font-bold uppercase tracking-wider">Applicable Coupons</label>
                    <div className="grid grid-cols-1 gap-2">
                      {availableCoupons.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleSelectCoupon(c.code)}
                          className="w-full p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[var(--accent)] hover:bg-[var(--surface-3)] transition-all text-left flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div>
                            <span className="px-1.5 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[9px] font-mono font-bold">
                              {c.code}
                            </span>
                            <p className="text-[10px] font-bold text-[var(--text)] mt-1">{c.title}</p>
                          </div>
                          <span className="text-[9px] font-bold text-green-600">
                            Apply
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bank Offers Dropdown */}
                {bankOffers.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-[var(--text-secondary)] font-semibold uppercase">Bank Offers</label>
                    <select
                      value={selectedBankOfferId}
                      onChange={(e) => setSelectedBankOfferId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                    >
                      <option value="">Select a Bank Offer</option>
                      {bankOffers.map((offer) => (
                        <option key={offer.id} value={offer.id}>
                          {offer.bankName} - {offer.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Wallet Applied */}
                {walletBalance > 0 && (
                  <div className="pt-2 border-t border-[var(--border)]">
                    <label className="flex items-center gap-2.5 text-xs text-[var(--text)] font-semibold cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={applyWallet}
                        onChange={(e) => setApplyWallet(e.target.checked)}
                        className="w-4 h-4 rounded border-[var(--border)] accent-[var(--accent)]"
                      />
                      Use Wallet Balance (₹{walletBalance.toLocaleString("en-IN")})
                    </label>
                  </div>
                )}
              </div>

              {/* Price Summary */}
              <div className="sticky top-28 p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] space-y-5">
                <h3 className="text-[var(--text)] font-semibold font-heading">Price Summary</h3>

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--text-secondary)]">
                      {formatPrice(pkg.pricePerPerson)} × {travelers} traveler{travelers > 1 ? "s" : ""}
                    </span>
                    <span className="text-[var(--text)]">{formatPrice(breakdown.basePrice)}</span>
                  </div>

                  {breakdown.promoDiscount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Promo Discount</span>
                      <span>-{formatPrice(breakdown.promoDiscount)}</span>
                    </div>
                  )}

                  {breakdown.bankOfferDiscount > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Bank Offer Discount</span>
                      <span>-{formatPrice(breakdown.bankOfferDiscount)}</span>
                    </div>
                  )}

                  {breakdown.walletOffset > 0 && (
                    <div className="flex justify-between text-sm text-green-600">
                      <span>Wallet Offset</span>
                      <span>-{formatPrice(breakdown.walletOffset)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--text-secondary)]">Platform fee (2%)</span>
                    <span className="text-[var(--text)]">{formatPrice(breakdown.platformFee)}</span>
                  </div>

                  <div className="pt-3 border-t border-[var(--border)] flex justify-between">
                    <span className="text-[var(--text)] font-semibold">Total</span>
                    <span className="text-[var(--text)] font-bold text-xl">{formatPrice(breakdown.grandTotal)}</span>
                  </div>
                </div>

                {/* Selected date summary */}
                {selectedDate && (
                  <div className="p-3 rounded-xl bg-[var(--accent-soft)] border border-[color:var(--accent-border)]">
                    <p className="text-[var(--accent)] text-xs font-medium mb-1">Selected dates</p>
                    <p className="text-[var(--text)] text-sm">{formatDate(selectedDate.startDate)} → {formatDate(selectedDate.endDate)}</p>
                  </div>
                )}

                {/* What's included */}
                <div className="space-y-2">
                  <p className="text-[var(--text-secondary)] text-xs font-medium uppercase tracking-wider">Includes</p>
                  {pkg.inclusions.slice(0, 4).map((item) => (
                    <div key={item} className="flex items-center gap-2 text-[var(--text-secondary)] text-xs">
                      <Check className="w-3 h-3 text-[var(--accent)] flex-shrink-0" />
                      {item}
                    </div>
                  ))}
                </div>

                <button
                  onClick={handleBooking}
                  disabled={isBooking || !selectedDate}
                  className="w-full py-4 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isBooking ? (
                    <><Loader2 className="w-4 h-4 animate-spin" />Processing...</>
                  ) : (
                    `Pay ${formatPrice(breakdown.grandTotal)}`
                  )}
                </button>

                <p className="text-[var(--text-muted)] text-xs text-center">
                  Secured by Razorpay. Test mode active.
                </p>
              </div>

            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default function BookingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[var(--bg)] pt-24 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin" />
      </div>
    }>
      <BookingPageContent />
    </Suspense>
  )
}
