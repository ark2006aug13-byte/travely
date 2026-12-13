"use client"

import Image from "next/image"
import { MapPin, Clock, Star, Building2 } from "lucide-react"
import type { CheckoutPackage } from "./types"

interface PackageSummaryCardProps {
  pkg: CheckoutPackage
}

export default function PackageSummaryCard({ pkg }: PackageSummaryCardProps) {
  const coverImage = pkg.images?.[0]

  return (
    <div className="p-4 sm:p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs flex flex-col sm:flex-row sm:items-center gap-4">
      <div className="relative w-full sm:w-24 h-36 sm:h-24 rounded-xl overflow-hidden flex-shrink-0 bg-[var(--surface-2)]">
        {coverImage ? (
          <Image
            src={coverImage}
            alt={pkg.title}
            fill
            sizes="(max-width: 640px) 100vw, 96px"
            unoptimized
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
            No image
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-1.5">
        <h2 className="text-lg font-bold text-[var(--text)] font-heading leading-snug line-clamp-2">
          {pkg.title}
        </h2>

        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-[var(--accent)]" />
            {pkg.destination}
            {pkg.country ? `, ${pkg.country}` : ""}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
            {pkg.durationDays} {pkg.durationDays === 1 ? "Day" : "Days"}
          </span>
          {Number(pkg.avgRating) > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-[var(--text)]">
              <Star className="w-3.5 h-3.5 text-[var(--warning)] fill-[var(--warning)]" />
              {Number(pkg.avgRating).toFixed(1)}
            </span>
          )}
        </div>

        <p className="text-xs text-[var(--text-muted)] inline-flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5" />
          <span>Operated by {pkg.provider.businessName}</span>
        </p>
      </div>
    </div>
  )
}
