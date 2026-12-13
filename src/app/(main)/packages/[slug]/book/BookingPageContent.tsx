"use client"

import { useState, useEffect, useRef } from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { useSession } from "next-auth/react"
import Link from "next/link"
import Script from "next/script"
import { Loader2 } from "lucide-react"

import CheckoutHeaderProgress from "@/components/checkout/CheckoutHeaderProgress"
import PackageSummaryCard from "@/components/checkout/PackageSummaryCard"
import DateAndTravelersSection from "@/components/checkout/DateAndTravelersSection"
import PaymentPlanSection from "@/components/checkout/PaymentPlanSection"
import TravelerManifestSection from "@/components/checkout/TravelerManifestSection"
import OffersPromotionsSection from "@/components/checkout/OffersPromotionsSection"
import PriceSummarySidebar from "@/components/checkout/PriceSummarySidebar"
import {
  AvailableCouponItem,
  AvailableDate,
  BankOfferItem,
  CheckoutBreakdown,
  CheckoutPackage,
  CheckoutPlanType,
  INITIAL_BREAKDOWN,
  TravelerManifestEntry,
} from "@/components/checkout/types"

type RazorpayResponse = {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}

type WindowWithRazorpay = Window & {
  Razorpay?: new (options: Record<string, unknown>) => { open: () => void }
}

export default function BookingPageContent() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data: session, status } = useSession()
  const slug = params.slug as string

  const dateIdParam = searchParams ? searchParams.get("dateId") : null
  const dateParam = searchParams ? searchParams.get("date") : null
  const travelersParam = searchParams ? searchParams.get("travelers") : null
  const planParam = searchParams ? searchParams.get("plan") : null

  const [pkg, setPkg] = useState<CheckoutPackage | null>(null)
  const [loading, setLoading] = useState(true)
  const [packageError, setPackageError] = useState("")
  const [selectedDate, setSelectedDate] = useState<AvailableDate | null>(null)
  const [isCustomDate, setIsCustomDate] = useState(dateIdParam === "flexible")
  const [customDate, setCustomDate] = useState(dateParam || "")
  const [travelers, setTravelers] = useState(1)
  const [planType, setPlanType] = useState<CheckoutPlanType>(
    planParam === "lock999" ? "lock999" : "full"
  )
  const [notes, setNotes] = useState("")
  const [isBooking, setIsBooking] = useState(false)
  const [error, setError] = useState("")
  const [fieldErrors, setFieldErrors] = useState<
    Record<number, { fullName?: string; age?: string }>
  >({})

  // Traveler manifest state
  const [travelersManifest, setTravelersManifest] = useState<TravelerManifestEntry[]>([
    { fullName: "", age: "", gender: "", idType: "", idNumber: "" },
  ])

  // Promo, bank offer, wallet states
  const [couponInput, setCouponInput] = useState("")
  const [appliedCoupon, setAppliedCoupon] = useState("")
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false)
  const [promoError, setPromoError] = useState("")
  const [promoSuccess, setPromoSuccess] = useState("")
  const [bankOffers, setBankOffers] = useState<BankOfferItem[]>([])
  const [selectedBankOfferId, setSelectedBankOfferId] = useState("")
  const [applyWallet, setApplyWallet] = useState(false)
  const [walletBalance, setWalletBalance] = useState(0)
  const [availableCoupons, setAvailableCoupons] = useState<AvailableCouponItem[]>([])
  const [breakdown, setBreakdown] = useState<CheckoutBreakdown>(INITIAL_BREAKDOWN)
  const [isUpdatingPricing, setIsUpdatingPricing] = useState(false)

  const syncTravelersCount = (nextCount: number) => {
    setTravelers(nextCount)
    setFieldErrors((prev) => {
      const next: Record<number, { fullName?: string; age?: string }> = {}
      for (let i = 0; i < nextCount; i++) {
        if (prev[i]) next[i] = prev[i]
      }
      return next
    })
    setTravelersManifest((prev) => {
      if (prev.length === nextCount) return prev
      if (prev.length < nextCount) {
        const additions = Array.from({ length: nextCount - prev.length }, () => ({
          fullName: "",
          age: "",
          gender: "",
          idType: "",
          idNumber: "",
        }))
        return [...prev, ...additions]
      }
      return prev.slice(0, nextCount)
    })
  }

  // Pre-fill Lead Traveler name from session when available
  const sessionUserName = session?.user?.name ?? ""
  const [prevSessionUserName, setPrevSessionUserName] = useState("")
  if (sessionUserName && sessionUserName !== prevSessionUserName) {
    setPrevSessionUserName(sessionUserName)
    if (travelersManifest.length > 0 && !travelersManifest[0].fullName.trim()) {
      const copy = [...travelersManifest]
      copy[0] = { ...copy[0], fullName: sessionUserName }
      setTravelersManifest(copy)
    }
  }

  useEffect(() => {
    if (status === "unauthenticated") {
      const queryParts = []
      if (dateIdParam) queryParts.push(`dateId=${encodeURIComponent(dateIdParam)}`)
      if (dateParam) queryParts.push(`date=${encodeURIComponent(dateParam)}`)
      if (travelersParam) queryParts.push(`travelers=${encodeURIComponent(travelersParam)}`)
      if (planParam) queryParts.push(`plan=${encodeURIComponent(planParam)}`)
      const queryString = queryParts.length > 0 ? `?${queryParts.join("&")}` : ""
      const targetUrl = `/packages/${slug}/book${queryString}`
      router.push(`/login?callbackUrl=${encodeURIComponent(targetUrl)}`)
    }
  }, [status, router, slug, dateIdParam, dateParam, travelersParam, planParam])

  useEffect(() => {
    async function fetchPackage() {
      try {
        const res = await fetch(`/api/packages/${slug}`)
        if (!res.ok) {
          setPackageError("Package not found or unavailable.")
          return
        }
        const data: CheckoutPackage = await res.json()
        setPkg(data)

        const defaultFlexibleDate = () =>
          new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)

        if (dateIdParam === "flexible" || data.availableDates.length === 0) {
          setIsCustomDate(true)
          if (data.availableDates.length > 0) {
            setSelectedDate(data.availableDates[0])
            if (!dateParam && !customDate) {
              setCustomDate(data.availableDates[0].startDate.slice(0, 10))
            }
          } else if (!dateParam && !customDate) {
            setCustomDate(defaultFlexibleDate())
          }
        } else if (dateIdParam) {
          const match = data.availableDates.find((d) => d.id === dateIdParam)
          if (match) {
            setSelectedDate(match)
            if (dateParam && dateParam.slice(0, 10) !== match.startDate.slice(0, 10)) {
              setIsCustomDate(true)
              setCustomDate(dateParam.slice(0, 10))
            } else {
              setIsCustomDate(false)
            }
          } else {
            setSelectedDate(data.availableDates[0])
          }
        } else {
          setSelectedDate(data.availableDates[0])
        }

        if (dateParam) {
          setCustomDate(dateParam.slice(0, 10))
        }

        if (travelersParam) {
          const val = parseInt(travelersParam, 10)
          if (!isNaN(val) && val > 0) {
            syncTravelersCount(Math.min(data.maxTravelers || 12, val))
          }
        }

        if (planParam === "lock999" || planParam === "full") {
          setPlanType(planParam)
        }
      } catch {
        setPackageError("Failed to load package. Please check your connection and retry.")
      } finally {
        setLoading(false)
      }
    }
    fetchPackage()
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // Run dynamic calculation on checkout modifiers
  const pricingRequestId = useRef(0)
  useEffect(() => {
    async function calculatePricing() {
      if (!pkg) return
      const requestId = ++pricingRequestId.current
      setIsUpdatingPricing(true)
      const departureStartDate =
        isCustomDate && customDate
          ? customDate
          : selectedDate?.startDate || undefined

      try {
        const res = await fetch("/api/coupons/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: appliedCoupon || undefined,
            packageId: pkg.id,
            travelers,
            bankOfferId: selectedBankOfferId || undefined,
            applyWallet,
            planType,
            includeTaxes: true,
            departureStartDate,
          }),
        })
        if (requestId !== pricingRequestId.current) return
        const data = await res.json()
        if (res.ok && data.breakdown) {
          setBreakdown({
            ...INITIAL_BREAKDOWN,
            ...data.breakdown,
          })
          if (data.bankOffers) {
            setBankOffers(data.bankOffers)
          }
        } else if (appliedCoupon) {
          setPromoError(data.error || "Coupon is no longer valid for this selection")
          setAppliedCoupon("")
          setPromoSuccess("")
        }
      } catch (err) {
        console.error("Pricing breakdown calculation error:", err)
      } finally {
        if (requestId === pricingRequestId.current) {
          setIsUpdatingPricing(false)
        }
      }
    }
    calculatePricing()
  }, [
    pkg,
    travelers,
    appliedCoupon,
    selectedBankOfferId,
    applyWallet,
    planType,
    isCustomDate,
    customDate,
    selectedDate?.startDate,
  ])

  const validateAndApplyCouponCode = async (rawCode: string) => {
    if (!pkg) return
    const code = rawCode.trim().toUpperCase()
    setPromoError("")
    setPromoSuccess("")

    if (!code) {
      setAppliedCoupon("")
      return
    }

    setIsApplyingCoupon(true)
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          packageId: pkg.id,
          travelers,
          bankOfferId: selectedBankOfferId || undefined,
          applyWallet,
          planType,
          includeTaxes: true,
          departureStartDate:
            isCustomDate && customDate ? customDate : selectedDate?.startDate,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setPromoError(data.error || "Invalid coupon code")
      } else {
        setCouponInput(code)
        setAppliedCoupon(code)
        setPromoSuccess(`Coupon "${code}" applied successfully!`)
      }
    } catch {
      setPromoError("Failed to validate coupon code.")
    } finally {
      setIsApplyingCoupon(false)
    }
  }

  const handleApplyCoupon = () => validateAndApplyCouponCode(couponInput)
  const handleSelectCoupon = (code: string) => validateAndApplyCouponCode(code)

  const handleRemoveCoupon = () => {
    setAppliedCoupon("")
    setCouponInput("")
    setPromoSuccess("")
    setPromoError("")
  }

  const updateTravelerField = (
    index: number,
    field: keyof TravelerManifestEntry,
    value: string
  ) => {
    setTravelersManifest((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    )
    if (field === "fullName" || field === "age") {
      setFieldErrors((prev) => {
        if (!prev[index]?.[field]) return prev
        return {
          ...prev,
          [index]: { ...prev[index], [field]: undefined },
        }
      })
    }
  }

  const validateCheckoutForm = (): boolean => {
    if (!selectedDate && !(isCustomDate && customDate)) {
      setError("Please select a travel date")
      return false
    }
    if (isCustomDate && !customDate) {
      setError("Please choose your preferred flexible departure date")
      return false
    }

    const nextFieldErrors: Record<number, { fullName?: string; age?: string }> = {}
    let firstInvalidFieldId: string | null = null

    travelersManifest.slice(0, travelers).forEach((t, index) => {
      const errs: { fullName?: string; age?: string } = {}
      if (!t.fullName.trim() || t.fullName.trim().length < 2) {
        errs.fullName = "Please enter traveler's full name (min 2 characters)"
        if (!firstInvalidFieldId) firstInvalidFieldId = `traveler-${index}-name`
      }
      if (t.age.trim()) {
        const parsedAge = Number(t.age)
        if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120) {
          errs.age = "Enter a valid age (1–120)"
          if (!firstInvalidFieldId) firstInvalidFieldId = `traveler-${index}-age`
        }
      }
      if (Object.keys(errs).length > 0) {
        nextFieldErrors[index] = errs
      }
    })

    setFieldErrors(nextFieldErrors)

    if (firstInvalidFieldId) {
      setError("Please fill in the highlighted traveler details.")
      const targetId = firstInvalidFieldId
      requestAnimationFrame(() => {
        const el = document.getElementById(targetId)
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY - 120
          window.scrollTo({ top: Math.max(0, top), behavior: "smooth" })
          el.focus({ preventScroll: true })
        }
      })
      return false
    }

    return true
  }

  const handleBooking = async () => {
    if (isBooking || !pkg) return
    if (!validateCheckoutForm()) return

    setError("")
    setIsBooking(true)

    try {
      // Step 1: Create booking
      const bookingRes = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageId: pkg.id,
          availableDateId: selectedDate ? selectedDate.id : "flexible",
          customDate: isCustomDate && customDate ? customDate : null,
          travelers,
          planType,
          notes,
          totalAmount: breakdown.grandTotal,
          couponCode: appliedCoupon || undefined,
          bankOfferId: selectedBankOfferId || undefined,
          applyWallet,
          travelersManifest: travelersManifest.slice(0, travelers).map((t) => ({
            fullName: t.fullName.trim(),
            age: t.age ? parseInt(t.age, 10) : null,
            gender: t.gender || null,
            idType: t.idType || null,
            idNumber: t.idNumber.trim() || null,
          })),
        }),
      })

      const bookingData = await bookingRes.json()

      if (!bookingRes.ok) {
        setError(bookingData.error || "Failed to create booking")
        setIsBooking(false)
        return
      }

      const chargeAmount =
        typeof bookingData.payableNow === "number"
          ? bookingData.payableNow
          : breakdown.payableNow

      // Step 2: Create Razorpay order
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: bookingData.bookingId,
          amount: chargeAmount,
        }),
      })

      const orderData = await orderRes.json()

      if (!orderRes.ok) {
        setError(orderData.error || "Payment initialization failed")
        setIsBooking(false)
        return
      }

      // If zeroAmount, verify and confirm directly without Razorpay
      if (orderData.zeroAmount) {
        const verifyRes = await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookingId: bookingData.bookingId,
            isZeroAmount: true,
          }),
        })

        if (verifyRes.ok) {
          router.push(`/bookings/${bookingData.bookingId}/confirmation`)
        } else {
          const errData = await verifyRes.json()
          setError(errData.error || "Checkout confirmation failed. Contact support.")
          setIsBooking(false)
        }
        return
      }

      const checkoutAccent =
        getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#0053e6"

      // Step 3: Open Razorpay checkout
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "Travelytrip",
        description:
          planType === "lock999" ? `${pkg.title} (Flexi Lock Deposit)` : pkg.title,
        order_id: orderData.orderId,
        prefill: {
          name: session?.user?.name,
          email: session?.user?.email,
        },
        theme: { color: checkoutAccent },
        handler: async (response: RazorpayResponse) => {
          const verifyRes = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              bookingId: bookingData.bookingId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              isZeroAmount: false,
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

      const RazorpayCtor = (window as WindowWithRazorpay).Razorpay
      if (!RazorpayCtor) {
        setError("Payment gateway is still loading. Please try again.")
        setIsBooking(false)
        return
      }
      const rzp = new RazorpayCtor(options)
      rzp.open()
    } catch {
      setError("Something went wrong. Please try again.")
      setIsBooking(false)
    }
  }

  if (packageError) {
    return (
      <div className="min-h-screen bg-[var(--bg)] pt-24 flex flex-col items-center justify-center gap-4 text-center px-6 font-sans">
        <p className="text-[var(--text)] font-semibold">{packageError}</p>
        <Link
          href="/packages"
          className="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--on-accent)] font-semibold text-sm"
        >
          Browse packages
        </Link>
      </div>
    )
  }

  if (loading || status === "loading") {
    return (
      <div className="min-h-screen bg-[var(--bg)] pt-24 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin" />
      </div>
    )
  }

  if (!pkg) return null

  const basePrice = Number(pkg.pricePerPerson) * travelers
  const isInternational = Boolean(
    pkg.country && pkg.country.trim().toLowerCase() !== "india"
  )
  const canSubmit = Boolean(selectedDate || (isCustomDate && customDate))

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />

      <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] font-sans pt-2 sm:pt-4 pb-28 lg:pb-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          {/* Header, 3-Step Indicator & Page Intro */}
          <CheckoutHeaderProgress packageSlug={slug} currentStep={2} />

          {/* Main 2-Column Responsive Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            {/* Left Main Column (Booking Details, Plans, Travelers, Offers) */}
            <div className="lg:col-span-7 space-y-5">
              <PackageSummaryCard pkg={pkg} />

              <DateAndTravelersSection
                availableDates={pkg.availableDates}
                selectedDate={selectedDate}
                isCustomDate={isCustomDate}
                customDate={customDate}
                travelers={travelers}
                maxTravelers={pkg.maxTravelers}
                onSelectDate={(date) => {
                  setSelectedDate(date)
                  setIsCustomDate(false)
                  if (travelers > date.spotsLeft) {
                    syncTravelersCount(Math.max(1, date.spotsLeft))
                  }
                }}
                onSelectCustomDateMode={() => {
                  setIsCustomDate(true)
                  if (!selectedDate && pkg.availableDates.length > 0) {
                    setSelectedDate(pkg.availableDates[0])
                  }
                  if (!customDate) {
                    setCustomDate(
                      pkg.availableDates[0]?.startDate.slice(0, 10) ||
                        new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
                          .toISOString()
                          .slice(0, 10)
                    )
                  }
                }}
                onChangeCustomDate={setCustomDate}
                onChangeTravelers={syncTravelersCount}
              />

              <PaymentPlanSection
                planType={planType}
                breakdown={breakdown}
                basePrice={basePrice}
                isInternational={isInternational}
                hasAppliedCoupon={Boolean(appliedCoupon)}
                onSelectPlan={setPlanType}
              />

              <TravelerManifestSection
                travelers={travelers}
                travelersManifest={travelersManifest}
                fieldErrors={fieldErrors}
                notes={notes}
                onUpdateField={updateTravelerField}
                onChangeNotes={setNotes}
              />

              <OffersPromotionsSection
                couponInput={couponInput}
                appliedCoupon={appliedCoupon}
                isApplyingCoupon={isApplyingCoupon}
                promoError={promoError}
                promoSuccess={promoSuccess}
                availableCoupons={availableCoupons}
                bankOffers={bankOffers}
                selectedBankOfferId={selectedBankOfferId}
                walletBalance={walletBalance}
                applyWallet={applyWallet}
                onChangeCouponInput={setCouponInput}
                onApplyCoupon={handleApplyCoupon}
                onRemoveCoupon={handleRemoveCoupon}
                onSelectCoupon={handleSelectCoupon}
                onSelectBankOffer={setSelectedBankOfferId}
                onToggleWallet={setApplyWallet}
              />
            </div>

            {/* Right Sticky Column (Price Summary, Inclusions & Primary CTA) */}
            <div className="lg:col-span-5 lg:sticky lg:top-20 self-start">
              <PriceSummarySidebar
                pricePerPerson={Number(pkg.pricePerPerson)}
                travelers={travelers}
                planType={planType}
                breakdown={breakdown}
                isUpdatingPricing={isUpdatingPricing || breakdown.planType !== planType}
                selectedDate={selectedDate}
                isCustomDate={isCustomDate}
                customDate={customDate}
                inclusions={pkg.inclusions || []}
                isBooking={isBooking}
                canSubmit={canSubmit}
                error={error}
                onSubmitBooking={handleBooking}
              />
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
