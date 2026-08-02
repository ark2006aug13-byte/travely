"use client"

import { useState } from "react"
import Link from "next/link"
import {
  MapPin, Clock, Users, Calendar, Utensils, Car,
  Heart, ShoppingCart, Star, ArrowLeft, ChevronLeft,
  ChevronRight, Check, X, Shield, Mail, Phone, Info, HelpCircle, Tag
} from "lucide-react"
import BookingCardClient from "./BookingCardClient"
import ShareButton from "./ShareButton"

interface AvailableDate {
  id: string
  startDate: string
  endDate: string
  spotsLeft: number
  isAvailable: boolean
}

interface ItineraryDay {
  id: string
  day: number
  title: string
  description: string
  meals: string[]
  activities: string[]
}

interface Review {
  id: string
  rating: number
  title: string | null
  body: string
  createdAt: string
  user: {
    name: string | null
    image: string | null
  }
}

interface Provider {
  id: string
  businessName: string
  description: string | null
  phone: string | null
  email: string | null
  website: string | null
  status: string
}

interface Package {
  id: string
  title: string
  slug: string
  description: string
  country: string
  destination: string
  category: string
  durationDays: number
  pricePerPerson: number
  maxTravelers: number
  images: string[]
  inclusions: string[]
  exclusions: string[]
  avgRating: number
  totalReviews: number
  provider: Provider
  itinerary: ItineraryDay[]
  availableDates: AvailableDate[]
  reviews: Review[]
}

interface CouponInfo {
  id: string
  code: string
  title: string
  description: string | null
  fundedBy: string
  discountType: "FLAT" | "PERCENTAGE"
  discountValue: number
  maxDiscountCap: number | null
  minBookingValue: number
}

export default function PackageDetailsClient({ pkg, coupons }: { pkg: Package; coupons?: CouponInfo[] }) {
  const [activeImageIdx, setActiveImageIdx] = useState(0)
  const [activeTab, setActiveTab] = useState<"overview" | "itinerary" | "inclusions" | "exclusions" | "info" | "reviews">("overview")

  const handlePrevImage = () => {
    setActiveImageIdx((prev) => (prev === 0 ? pkg.images.length - 1 : prev - 1))
  }

  const handleNextImage = () => {
    setActiveImageIdx((prev) => (prev === pkg.images.length - 1 ? 0 : prev + 1))
  }

  const formatPrice = (price: number) =>
    `₹${price.toLocaleString("en-IN")}`

  return (
    <div className="max-w-[90rem] mx-auto px-6 md:px-10 py-6">
      
      {/* ── Breadcrumb & Action Row ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)] font-medium">
          <Link href="/" className="hover:text-[var(--accent)] transition-colors">Home</Link>
          <ChevronRight className="w-3 h-3 text-[var(--text-muted)]" />
          <Link href="/packages" className="hover:text-[var(--accent)] transition-colors">Packages</Link>
          <ChevronRight className="w-3 h-3 text-[var(--text-muted)]" />
          <span className="text-[var(--text-muted)] truncate max-w-[150px] sm:max-w-[200px]">{pkg.destination}</span>
          <ChevronRight className="w-3 h-3 text-[var(--text-muted)]" />
          <span className="text-[var(--text-muted)] truncate max-w-[150px] sm:max-w-[200px]">{pkg.title}</span>
        </div>
        <div className="flex items-center gap-3">
          <ShareButton title={pkg.title} description={pkg.description} />
        </div>
      </div>

      {/* ── Gallery Image Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        
        {/* Large Cover (col-span-2) */}
        <div className="lg:col-span-2 relative h-[300px] sm:h-[400px] md:h-[480px] rounded-3xl overflow-hidden group shadow-md">
          <img
            src={pkg.images[activeImageIdx] || "https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=800&q=80"}
            alt={pkg.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent" />

          {/* Bestseller Badge */}
          <div className="absolute top-4 left-4 z-10 px-3.5 py-1.5 rounded-xl bg-orange-600/90 backdrop-blur-sm text-white text-xs font-bold font-heading uppercase tracking-wider shadow-sm">
            Bestseller
          </div>

          {/* Left/Right Carousel Controls */}
          {pkg.images.length > 1 && (
            <>
              <button
                onClick={handlePrevImage}
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-sm transition-all active:scale-90"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                onClick={handleNextImage}
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-sm transition-all active:scale-90"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          {/* Title Overlay info */}
          <div className="absolute bottom-6 left-6 text-white space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold font-heading text-white drop-shadow-md">
              {pkg.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-white/90 text-sm font-medium">
              <span className="flex items-center gap-1">📍 {pkg.destination}, {pkg.country}</span>
              <span>•</span>
              <span className="flex items-center gap-1">⭐ {pkg.avgRating.toFixed(1)} ({pkg.totalReviews} reviews)</span>
            </div>
          </div>

          {/* Photos count */}
          <div className="absolute bottom-6 right-6 px-3.5 py-2 rounded-xl bg-black/60 backdrop-blur-md text-white text-xs font-medium flex items-center gap-1.5 shadow-sm">
            <span>📷</span>
            <span>View all photos ({pkg.images.length})</span>
          </div>
        </div>

        {/* Vertical Stack of 3 Small Images (Only on large screens) */}
        <div className="hidden lg:flex flex-col gap-4 h-[480px]">
          {pkg.images.slice(1, 4).map((img, idx) => (
            <div key={idx} className="flex-1 rounded-3xl overflow-hidden shadow-sm relative group cursor-pointer" onClick={() => setActiveImageIdx(idx + 1)}>
              <img
                src={img}
                alt=""
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors" />
            </div>
          ))}
          {pkg.images.length < 4 && (
            <div className="flex-1 rounded-3xl bg-[var(--surface-2)] border border-[var(--border)] border-dashed flex items-center justify-center text-xs text-[var(--text-muted)] font-medium">
              No extra photos
            </div>
          )}
        </div>
      </div>

      {/* ── Key Details Horizontal Strip ── */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4 p-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] mb-10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Calendar className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Duration</p>
            <p className="text-xs font-bold text-[var(--text)]">{pkg.durationDays - 1}N / {pkg.durationDays}D</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Clock className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Trip Type</p>
            <p className="text-xs font-bold text-[var(--text)] capitalize">{pkg.category.toLowerCase()}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Users className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Group Size</p>
            <p className="text-xs font-bold text-[var(--text)]">2 - {pkg.maxTravelers} Pax</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Star className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Best Time</p>
            <p className="text-xs font-bold text-[var(--text)]">Oct - Apr</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Utensils className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Meals</p>
            <p className="text-xs font-bold text-[var(--text)]">Breakfast Inc.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]"><Car className="w-5 h-5" /></div>
          <div>
            <p className="text-[10px] text-[var(--text-muted)] font-bold uppercase tracking-wider">Transfers</p>
            <p className="text-xs font-bold text-[var(--text)]">Airport Pickups</p>
          </div>
        </div>
      </div>

      {/* ── Main Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        
        {/* Left Column (Details / Info) */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Tab Selector Buttons */}
          <div className="flex border-b border-[var(--border)] overflow-x-auto scrollbar-hide gap-6 text-sm font-medium">
            {(["overview", "itinerary", "inclusions", "exclusions", "info", "reviews"] as const).map((tab) => {
              const isSelected = activeTab === tab
              const labels = {
                overview: "Overview",
                itinerary: "Itinerary",
                inclusions: "Inclusions",
                exclusions: "Exclusions",
                info: "Important Info",
                reviews: `Reviews (${pkg.totalReviews})`
              }
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`pb-4 border-b-2 font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? "border-[var(--accent)] text-[var(--accent)] font-bold"
                      : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text)]"
                  }`}
                >
                  {labels[tab]}
                </button>
              )
            })}
          </div>

          {/* Tab Contents */}
          <div className="pt-2">
            {activeTab === "overview" && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-[var(--text)] font-heading">Experience the Magic</h2>
                <p className="text-[var(--text-secondary)] leading-relaxed whitespace-pre-line text-sm">{pkg.description}</p>
                
                {/* Highlight Badges */}
                <div className="flex flex-wrap gap-2.5 pt-2">
                  {["Private Transfers", "Handpicked Hotels", "Expert Local Guide", "24/7 Support"].map((pill) => (
                    <span key={pill} className="px-3.5 py-1.5 rounded-full bg-[var(--surface-2)] text-[var(--text-secondary)] text-xs font-semibold border border-[var(--border)]">
                      {pill}
                    </span>
                  ))}
                </div>

                {/* Highlights Strip */}
                <div className="pt-6 border-t border-[var(--border)] space-y-4">
                  <h3 className="text-base font-bold text-[var(--text)] font-heading">Highlights</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      "Visit Uluwatu Temple & Kecak Dance",
                      "Explore stunning rice terraces",
                      "Water sports & beach time",
                      "Shopping at local markets",
                      "Sunset dinner cruise (Optional)"
                    ].map((h, i) => (
                      <div key={i} className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)]">
                        <span className="w-5 h-5 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-[10px] text-[var(--accent)] font-bold">✓</span>
                        <span>{h}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Horizontal Itinerary Cards */}
                {pkg.itinerary.length > 0 && (
                  <div className="pt-6 border-t border-[var(--border)]">
                    <h3 className="text-base font-bold text-[var(--text)] font-heading mb-4">Itinerary Overview</h3>
                    <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
                      {pkg.itinerary.map((day, idx) => (
                        <div key={day.id} className="flex items-center flex-shrink-0">
                          <div className="w-[200px] p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] space-y-2">
                            <p className="text-[10px] font-bold text-[var(--accent)]">Day {day.day}</p>
                            <h4 className="text-xs font-bold text-[var(--text)] truncate">{day.title}</h4>
                            <p className="text-[10px] text-[var(--text-secondary)] line-clamp-2 leading-relaxed">{day.description}</p>
                          </div>
                          {idx < pkg.itinerary.length - 1 && (
                            <ChevronRight className="w-4 h-4 text-[var(--text-muted)] flex-shrink-0" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "itinerary" && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-[var(--text)] font-heading mb-4">Day-by-Day Itinerary</h2>
                {pkg.itinerary.length > 0 ? (
                  <div className="space-y-6 relative before:absolute before:left-4 before:top-4 before:bottom-4 before:w-[2px] before:bg-[var(--border)]">
                    {pkg.itinerary.map((day) => (
                      <div key={day.id} className="flex gap-6 relative pl-8">
                        <div className="absolute left-2.5 top-1.5 w-3 h-3 rounded-full bg-[var(--accent)] border-2 border-white dark:border-black flex-shrink-0" />
                        <div className="pb-2">
                          <h3 className="text-base font-bold text-[var(--text)] font-heading">
                            Day {day.day}: {day.title}
                          </h3>
                          <p className="text-[var(--text-secondary)] text-sm leading-relaxed mt-2">{day.description}</p>
                          
                          {/* Meals/Activities detail row */}
                          <div className="flex flex-wrap gap-2 mt-3">
                            {day.meals.map((meal) => (
                              <span key={meal} className="px-2.5 py-1 rounded-full bg-orange-500/10 text-orange-600 text-[10px] font-bold">
                                🍽 {meal}
                              </span>
                            ))}
                            {day.activities.map((act) => (
                              <span key={act} className="px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-600 text-[10px] font-bold">
                                🎯 {act}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-secondary)]">No itinerary details available.</p>
                )}
              </div>
            )}

            {activeTab === "inclusions" && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-[var(--text)] font-heading mb-2">What's Included</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {pkg.inclusions.map((item, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] bg-[var(--surface-2)] p-3 rounded-xl border border-[var(--border)]">
                      <span className="w-5 h-5 rounded-full bg-green-500/15 flex items-center justify-center text-green-600 font-bold flex-shrink-0">✓</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "exclusions" && (
              <div className="space-y-4">
                <h2 className="text-2xl font-bold text-[var(--text)] font-heading mb-2">What's Not Included</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {pkg.exclusions.map((item, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] bg-[var(--surface-2)] p-3 rounded-xl border border-[var(--border)]">
                      <span className="w-5 h-5 rounded-full bg-red-500/15 flex items-center justify-center text-red-500 font-bold flex-shrink-0">✗</span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {activeTab === "info" && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-[var(--text)] font-heading mb-2">Important Information</h2>
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/10 text-xs text-blue-600 leading-relaxed flex items-start gap-2.5">
                    <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>Please read all visa, cancellation, and insurance policies thoroughly before finalizing booking payments.</span>
                  </div>
                  <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
                    <h3 className="font-bold text-sm text-[var(--text)]">Cancellation & Refund Policy</h3>
                    <p>• Cancel up to 7 days before travel date for full refund.</p>
                    <p>• Cancellations requested within 3-7 days of travel date receive 50% refund.</p>
                    <p>• No refund issued for cancellations within 72 hours of travel.</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-[var(--text)] font-heading mb-4">Reviews & Ratings</h2>
                {pkg.reviews.length > 0 ? (
                  <div className="space-y-4">
                    {pkg.reviews.map((rev) => (
                      <div key={rev.id} className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[var(--accent-soft)] flex items-center justify-center overflow-hidden font-bold text-[var(--accent)] text-xs">
                            {rev.user.image ? <img src={rev.user.image} className="w-full h-full object-cover" /> : rev.user.name?.[0]}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-[var(--text)]">{rev.user.name}</p>
                            <div className="flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star key={i} className={`w-3 h-3 ${i < rev.rating ? "text-amber-500 fill-amber-500" : "text-[var(--border-strong)]"}`} />
                              ))}
                            </div>
                          </div>
                        </div>
                        {rev.title && <h4 className="text-xs font-bold text-[var(--text)]">{rev.title}</h4>}
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{rev.body}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-secondary)]">No reviews submitted yet for this package.</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column (Sidebar Widgets) */}
        <div className="space-y-6 lg:col-span-1">
          
          {/* Booking Checkout Card widget */}
          <div className="sticky top-28 space-y-6">
            <BookingCardClient pkg={pkg} />

            {/* Available Coupons Widget */}
            {coupons && coupons.length > 0 && (
              <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] space-y-4 shadow-sm">
                <h3 className="font-bold text-base text-[var(--text)] font-heading flex items-center gap-2">
                  <Tag className="w-4 h-4 text-[var(--accent)] animate-pulse" /> Available Offers
                </h3>
                <div className="grid grid-cols-1 gap-3.5">
                  {coupons.map((coupon) => (
                    <div key={coupon.id} className="p-3.5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] space-y-1.5 hover:border-[var(--accent)] transition-all">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded bg-[var(--accent-soft)] text-[var(--accent)] text-[10px] font-mono font-bold">
                          {coupon.code}
                        </span>
                        <span className="text-[9px] text-[var(--text-muted)] font-semibold uppercase">
                          {coupon.discountType === "PERCENTAGE" ? `${coupon.discountValue}% OFF` : `₹${coupon.discountValue} OFF`}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[var(--text)]">{coupon.title}</p>
                      <p className="text-[10px] text-[var(--text-secondary)] leading-normal">{coupon.description}</p>
                      <p className="text-[9px] text-[var(--text-muted)] font-semibold pt-1">
                        Min spend: ₹{coupon.minBookingValue.toLocaleString()}
                        {coupon.maxDiscountCap ? ` | Max Discount: ₹${coupon.maxDiscountCap}` : ""}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* What's Included Card */}
            <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] space-y-4 shadow-sm">
              <h3 className="font-bold text-base text-[var(--text)] font-heading">What's Included</h3>
              <div className="space-y-3">
                {[
                  "Nights accommodation in 4★ hotel",
                  "Daily breakfast and dining options",
                  "Airport transfers (Private car)",
                  "All sightseeing tours as per itinerary",
                  "English speaking expert tour guide",
                  "All applicable local utility taxes"
                ].map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                    <span className="text-[var(--accent)] mt-0.5 flex-shrink-0">✓</span>
                    <span>{idx === 0 ? `${pkg.durationDays - 1} ${item}` : item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Need Help Booking Card */}
            <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] space-y-4 shadow-sm">
              <h3 className="font-bold text-base text-[var(--text)] font-heading">Need help booking?</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Contact our customer support team or reach out to the package provider directly.
              </p>
              
              {/* Agent details */}
              <div className="flex items-center gap-3">
                <div className="flex -space-x-2">
                  <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&h=80&fit=crop" className="w-8 h-8 rounded-full border-2 border-[var(--surface)] object-cover" />
                  <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=80&h=80&fit=crop" className="w-8 h-8 rounded-full border-2 border-[var(--surface)] object-cover" />
                </div>
                <div className="text-[10px] text-[var(--text-muted)] font-medium">Our travel experts are available 24/7</div>
              </div>

              {/* Provider Compulsory support channels */}
              <div className="space-y-2 pt-2">
                {pkg.provider.phone && (
                  <a
                    href={`tel:${pkg.provider.phone}`}
                    className="flex items-center justify-center gap-2.5 w-full py-3 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition-all shadow-[var(--shadow-sm)]"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Call Provider: {pkg.provider.phone}</span>
                  </a>
                )}
                {pkg.provider.email && (
                  <a
                    href={`mailto:${pkg.provider.email}`}
                    className="flex items-center justify-center gap-2.5 w-full py-3 rounded-2xl border border-[var(--border)] hover:bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text)] text-xs font-bold transition-all"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Email Support: {pkg.provider.email}</span>
                  </a>
                )}
              </div>
            </div>

            {/* Why book with Travely */}
            <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] space-y-4 shadow-sm">
              <h3 className="font-bold text-sm text-[var(--text)] font-heading">Why book with Travely?</h3>
              <div className="space-y-3.5">
                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-xs text-[var(--accent)] flex-shrink-0">✓</span>
                  <div>
                    <h4 className="text-xs font-bold text-[var(--text)]">Best Price Guarantee</h4>
                    <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">Find it cheaper? We will match the difference.</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-xs text-[var(--accent)] flex-shrink-0">✓</span>
                  <div>
                    <h4 className="text-xs font-bold text-[var(--text)]">Trusted by 1M+ Travelers</h4>
                    <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">4.8/5 average rating across 50K+ ratings.</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-xs text-[var(--accent)] flex-shrink-0">✓</span>
                  <div>
                    <h4 className="text-xs font-bold text-[var(--text)]">Secure Payments</h4>
                    <p className="text-[10px] text-[var(--text-secondary)] mt-0.5">Your bookings are 100% safe and encrypted.</p>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  )
}
