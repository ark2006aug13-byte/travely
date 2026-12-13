"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import {
  type CouponInfo,
  type PackageDetailInput,
  computePackagePricing,
  getDepartureBatches,
  getPackageGalleryImages,
  getSpecialistInfo,
} from "@/lib/packageDetailData"
import { PackageDetailHero } from "@/components/packages/detail/PackageDetailHero"
import { PackagePhotoLightbox } from "@/components/packages/detail/PackagePhotoLightbox"
import { PackageItinerarySection } from "@/components/packages/detail/PackageItinerarySection"
import { PackageInclusionsAndStays } from "@/components/packages/detail/PackageInclusionsAndStays"
import {
  PackageReviewsSection,
  type PackageFaqItem,
  type ReviewExtraMeta,
} from "@/components/packages/detail/PackageReviewsSection"
import {
  type BookingPaymentOption,
  type ProviderTrustSummary,
  PackageCustomizerCard,
  resolveDepartureSelection,
} from "@/components/packages/detail/PackageCustomizerCard"
import { PackageStickyBookingBar } from "@/components/packages/detail/PackageStickyBookingBar"
import { PackageDetailModals } from "@/components/packages/detail/PackageDetailModals"

export interface PackageDetailsClientProps {
  pkg: PackageDetailInput
  coupons?: CouponInfo[]
  providerTrust?: ProviderTrustSummary
  faqs?: PackageFaqItem[]
  reviewMetaById?: Record<string, ReviewExtraMeta>
}

/**
 * Orchestrates the modular, mobile-first (`max-w-[430px]`) and desktop-responsive
 * Package Detail experience on `/packages/[slug]`.
 */
export default function PackageDetailsClient({
  pkg,
  providerTrust,
  faqs,
  reviewMetaById,
}: PackageDetailsClientProps) {
  const batches = useMemo(() => getDepartureBatches(pkg), [pkg])
  const pricing = useMemo(
    () => computePackagePricing(pkg.pricePerPerson, pkg.originalPrice),
    [pkg.pricePerPerson, pkg.originalPrice]
  )
  const gallery = useMemo(() => getPackageGalleryImages(pkg), [pkg])
  const specialist = useMemo(() => getSpecialistInfo(pkg), [pkg])

  const defaultBatch = batches.find((b) => !b.isCustom) ?? batches[0]
  const [selectedBatch, setSelectedBatch] = useState<string>(defaultBatch?.id ?? "custom")
  const [customDate, setCustomDate] = useState<string>(defaultBatch?.dateIso ?? "")
  const [travelers, setTravelers] = useState<number>(2)
  const [paymentOption, setPaymentOption] = useState<BookingPaymentOption>("lock")

  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [lightboxIndex, setLightboxIndex] = useState(0)
  const [quoteOpen, setQuoteOpen] = useState(false)
  const [specialistOpen, setSpecialistOpen] = useState(false)
  const [isCustomizerHighlighted, setIsCustomizerHighlighted] = useState(false)

  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current)
      }
    }
  }, [])

  const resolvedDeparture = useMemo(
    () => resolveDepartureSelection(batches, selectedBatch, customDate),
    [batches, selectedBatch, customDate]
  )

  const handleOpenLightbox = (initialIdx = 0) => {
    setLightboxIndex(initialIdx)
    setLightboxOpen(true)
  }

  const handleBookNowScroll = () => {
    const target = document.getElementById("booking-customizer")
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" })
    }
    setIsCustomizerHighlighted(true)
    if (highlightTimerRef.current) {
      clearTimeout(highlightTimerRef.current)
    }
    highlightTimerRef.current = setTimeout(() => {
      setIsCustomizerHighlighted(false)
    }, 1600)
  }

  return (
    <div id="package-detail-root" className="w-full max-w-[430px] lg:max-w-7xl mx-auto lg:px-4 pb-28 lg:pb-16">
      {/* Top Compact Back Bar, 16:11 Hero Card, 3x2 Spec Strip & Sticky Jump-Tabs */}
      <PackageDetailHero pkg={pkg} onOpenLightbox={handleOpenLightbox} />

      {/* Main Responsive Flow: 1-Col Mobile (max-w-[430px]) / 12-Col Desktop */}
      <div className="mt-6 lg:mt-8 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start lg:px-4">
        <div className="lg:col-span-8 space-y-8 lg:space-y-10">
          {/* Overview, Destination Highlights & Single Day-by-Day Accordion */}
          <PackageItinerarySection pkg={pkg} />

          {/* Handpicked Stays & Single Consolidated Inclusions / Exclusions */}
          <PackageInclusionsAndStays pkg={pkg} />

          {/* Mobile Inline Trip Customizer & Specialist Help Card */}
          <div className="px-4 lg:hidden">
            <PackageCustomizerCard
              pkg={pkg}
              selectedBatch={selectedBatch}
              onSelectBatch={setSelectedBatch}
              customDate={customDate}
              onCustomDateChange={setCustomDate}
              travelers={travelers}
              onTravelersChange={setTravelers}
              paymentOption={paymentOption}
              onPaymentOptionChange={setPaymentOption}
              onOpenQuote={() => setQuoteOpen(true)}
              onOpenSpecialistChat={() => setSpecialistOpen(true)}
              batches={batches}
              pricing={pricing}
              specialist={specialist}
              providerTrust={providerTrust}
              sectionId="booking-customizer"
              isHighlighted={isCustomizerHighlighted}
            />
          </div>

          {/* Verified Reviews, Provider Score & Q&A */}
          <PackageReviewsSection
            pkg={pkg}
            providerTrust={providerTrust}
            faqs={faqs}
            reviewMetaById={reviewMetaById}
          />
        </div>

        {/* Desktop Sticky Trip Customizer Sidebar */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-32">
          <PackageCustomizerCard
            pkg={pkg}
            selectedBatch={selectedBatch}
            onSelectBatch={setSelectedBatch}
            customDate={customDate}
            onCustomDateChange={setCustomDate}
            travelers={travelers}
            onTravelersChange={setTravelers}
            paymentOption={paymentOption}
            onPaymentOptionChange={setPaymentOption}
            onOpenQuote={() => setQuoteOpen(true)}
            onOpenSpecialistChat={() => setSpecialistOpen(true)}
            batches={batches}
            pricing={pricing}
            specialist={specialist}
            providerTrust={providerTrust}
          />
        </aside>
      </div>

      {/* Mobile Unobstructed Sticky Bottom Conversion Bar (z-50) */}
      <PackageStickyBookingBar
        pkg={pkg}
        pricing={pricing}
        onOpenQuote={() => setQuoteOpen(true)}
        onBookNow={handleBookNowScroll}
      />

      {/* Fullscreen Photo Gallery Lightbox (z-[110]) */}
      <PackagePhotoLightbox
        isOpen={lightboxOpen}
        images={gallery.images}
        title={pkg.title}
        activeIndex={lightboxIndex}
        fallbackImage={gallery.fallbackImage}
        onIndexChange={setLightboxIndex}
        onClose={() => setLightboxOpen(false)}
      />

      {/* Quote Request & Specialist Chat Drawers (z-[100]) */}
      <PackageDetailModals
        pkg={pkg}
        quoteOpen={quoteOpen}
        onCloseQuote={() => setQuoteOpen(false)}
        specialistOpen={specialistOpen}
        onCloseSpecialist={() => setSpecialistOpen(false)}
        onOpenQuote={() => setQuoteOpen(true)}
        selectedBatchLabel={resolvedDeparture.displayLabel}
        effectiveDate={resolvedDeparture.effectiveDate}
        travelers={travelers}
        paymentOption={paymentOption}
        specialist={specialist}
      />
    </div>
  )
}
