"use client"

import { useMemo, useState } from "react"
import {
  MapPin,
  Calendar,
  Users,
  Wallet,
  Phone,
  Mail,
  Download,
  ChevronDown,
  ChevronUp,
  FileText,
} from "lucide-react"
import BookingActionButtons from "@/components/provider/BookingActionButtons"

export interface SerializedBookingTraveler {
  id: string
  fullName: string
  age: number | null
  gender: string | null
  idType: string | null
  idNumber: string | null
}

export interface SerializedProviderBooking {
  id: string
  status: string
  travelers: number
  totalAmount: number
  paidAmount: number
  planType: string
  depositAmount: number
  balanceDue: number
  balanceDueDateIso: string | null
  gstAmount: number
  tcsAmount: number
  notes: string | null
  startDateIso: string
  packageTitle: string
  packageImage: string | null
  packageDestination: string
  travelerName: string | null
  travelerEmail: string | null
  travelerPhone: string | null
  travelerImage: string | null
  bookingTravelers: SerializedBookingTraveler[]
}

const FILTER_TABS = [
  { label: "All", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Cancelled", value: "CANCELLED" },
] as const

const statusColors: Record<string, string> = {
  PENDING: "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]",
  CONFIRMED: "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]",
  REJECTED: "bg-[var(--danger-soft)] text-[var(--danger)] border-[color:var(--danger-border)]",
  COMPLETED: "bg-[var(--info-soft)] text-[var(--info)] border-[color:var(--info-border)]",
  CANCELLED: "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)]",
  REFUNDED: "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)]",
}

const formatPrice = (price: number) => `₹${Number(price).toLocaleString("en-IN")}`
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })

export default function ProviderBookingsClient({
  bookings,
}: {
  bookings: SerializedProviderBooking[]
}) {
  const [activeTab, setActiveTab] = useState<string>("ALL")
  const [expandedManifests, setExpandedManifests] = useState<Record<string, boolean>>({})

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: bookings.length }
    for (const b of bookings) {
      counts[b.status] = (counts[b.status] ?? 0) + 1
    }
    return counts
  }, [bookings])

  const filteredBookings = useMemo(() => {
    if (activeTab === "ALL") return bookings
    return bookings.filter((b) => b.status === activeTab)
  }, [activeTab, bookings])

  const pendingCount = statusCounts.PENDING ?? 0

  const exportUrl =
    activeTab === "ALL"
      ? "/api/provider/bookings/export"
      : `/api/provider/bookings/export?status=${encodeURIComponent(activeTab)}`

  const toggleManifest = (bookingId: string) => {
    setExpandedManifests((prev) => ({
      ...prev,
      [bookingId]: !prev[bookingId],
    }))
  }

  return (
    <div className="space-y-6">
      <div className="h-5" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text)] font-heading">Bookings</h1>
          <p className="text-[var(--text-secondary)] mt-1">
            {bookings.length} total
            {pendingCount > 0 && (
              <>
                {" · "}
                <span className="text-[var(--warning)]">{pendingCount} pending action</span>
              </>
            )}
          </p>
        </div>

        <a
          href={exportUrl}
          download="travely-manifest.csv"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:border-[color:var(--accent-border-strong)] text-[var(--text)] text-sm font-medium transition-colors self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-[var(--accent)]" />
          Download Manifest CSV
        </a>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter bookings by status">
        {FILTER_TABS.map((tab) => {
          const isActive = activeTab === tab.value
          const count = statusCounts[tab.value] ?? 0
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.value)}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
                isActive
                  ? "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]"
                  : "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]"
              }`}
            >
              {tab.label}
              <span className={`ml-1.5 text-xs ${isActive ? "opacity-80" : "text-[var(--text-muted)]"}`}>
                ({count})
              </span>
            </button>
          )
        })}
      </div>

      {filteredBookings.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-[var(--text-muted)] text-5xl mb-4">📋</p>
          <h3 className="text-[var(--text-secondary)] text-xl font-medium mb-2">
            {bookings.length === 0
              ? "No bookings yet"
              : `No ${activeTab.toLowerCase()} bookings`}
          </h3>
          <p className="text-[var(--text-muted)] text-sm">
            {bookings.length === 0
              ? "Bookings will appear here once travelers book your packages"
              : "Try selecting another status filter tab above."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const isLockPlan =
              booking.planType === "lock999" || booking.balanceDue > 0
            const isManifestOpen = Boolean(expandedManifests[booking.id])

            return (
              <div
                key={booking.id}
                className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-all"
              >
                <div className="flex flex-col sm:flex-row gap-4">
                  {/* Package image */}
                  <div className="w-full sm:w-16 h-16 rounded-xl overflow-hidden bg-[var(--surface-2)] flex-shrink-0">
                    {booking.packageImage && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={booking.packageImage} alt="" className="w-full h-full object-cover" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                      <div>
                        <h3 className="text-[var(--text)] font-semibold text-sm font-heading">
                          {booking.packageTitle}
                        </h3>
                        <p className="text-[var(--text-secondary)] text-xs flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3" /> {booking.packageDestination}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                        {/* Payment Plan Pill */}
                        <span
                          className={`px-2.5 py-1 rounded-full border text-xs font-medium ${
                            isLockPlan
                              ? "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]"
                              : "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]"
                          }`}
                        >
                          {isLockPlan
                            ? `₹${booking.depositAmount > 0 ? booking.depositAmount.toLocaleString("en-IN") : "999"} Locked · Balance ${formatPrice(booking.balanceDue)}`
                            : "Paid Full"}
                        </span>

                        <span
                          className={`px-2.5 py-1 rounded-full border text-xs font-medium ${
                            statusColors[booking.status] ?? statusColors.CANCELLED
                          }`}
                        >
                          {booking.status.charAt(0) + booking.status.slice(1).toLowerCase()}
                        </span>
                      </div>
                    </div>

                    {/* Lead Traveler Info */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-[var(--accent-soft-hover)] flex items-center justify-center overflow-hidden">
                          {booking.travelerImage ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={booking.travelerImage} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[var(--accent)] text-xs font-bold">
                              {booking.travelerName?.[0]?.toUpperCase() ?? "T"}
                            </span>
                          )}
                        </div>
                        <span className="text-[var(--text)] text-xs font-medium">
                          {booking.travelerName || "Traveler"}
                        </span>
                      </div>

                      {booking.travelerPhone && (
                        <a
                          href={`tel:${booking.travelerPhone}`}
                          className="inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:underline"
                        >
                          <Phone className="w-3 h-3" />
                          {booking.travelerPhone}
                        </a>
                      )}

                      {booking.travelerEmail && (
                        <a
                          href={`mailto:${booking.travelerEmail}`}
                          className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)] hover:text-[var(--accent)]"
                        >
                          <Mail className="w-3 h-3" />
                          {booking.travelerEmail}
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-[var(--text-secondary)] text-xs mb-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatDate(booking.startDateIso)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {booking.travelers} traveler{booking.travelers > 1 ? "s" : ""}
                      </span>
                      <span className="flex items-center gap-1 text-[var(--text)] font-medium">
                        <Wallet className="w-3 h-3 text-[var(--accent)]" />
                        Total {formatPrice(booking.totalAmount)} · Paid {formatPrice(booking.paidAmount)}
                      </span>
                      {booking.balanceDueDateIso && booking.balanceDue > 0 && (
                        <span className="text-[var(--warning)]">
                          Balance due by {formatDate(booking.balanceDueDateIso)}
                        </span>
                      )}
                      {(booking.gstAmount > 0 || booking.tcsAmount > 0) && (
                        <span className="text-[var(--text-muted)]">
                          GST {formatPrice(booking.gstAmount)} · TCS {formatPrice(booking.tcsAmount)}
                        </span>
                      )}
                    </div>

                    {booking.notes && (
                      <div className="mb-3 px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-secondary)] flex items-start gap-2">
                        <FileText className="w-3.5 h-3.5 text-[var(--text-muted)] mt-0.5 flex-shrink-0" />
                        <span>
                          <strong className="text-[var(--text)] font-medium">Special Requests:</strong>{" "}
                          {booking.notes}
                        </span>
                      </div>
                    )}

                    {/* Expandable Co-Traveler Passenger Manifest */}
                    {booking.bookingTravelers.length > 0 && (
                      <div className="mb-3">
                        <button
                          type="button"
                          onClick={() => toggleManifest(booking.id)}
                          aria-expanded={isManifestOpen}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] hover:border-[color:var(--accent-border-strong)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
                        >
                          <Users className="w-3.5 h-3.5 text-[var(--accent)]" />
                          Passenger Manifest ({booking.bookingTravelers.length})
                          {isManifestOpen ? (
                            <ChevronUp className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                          )}
                        </button>

                        {isManifestOpen && (
                          <div className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] overflow-x-auto">
                            <table className="w-full text-left text-xs">
                              <thead>
                                <tr className="border-b border-[var(--border)] text-[var(--text-muted)]">
                                  <th className="py-2 px-3 font-medium">#</th>
                                  <th className="py-2 px-3 font-medium">Full Name</th>
                                  <th className="py-2 px-3 font-medium">Age</th>
                                  <th className="py-2 px-3 font-medium">Gender</th>
                                  <th className="py-2 px-3 font-medium">ID Type</th>
                                  <th className="py-2 px-3 font-medium">ID Number</th>
                                </tr>
                              </thead>
                              <tbody>
                                {booking.bookingTravelers.map((t, index) => (
                                  <tr
                                    key={t.id}
                                    className="border-b last:border-b-0 border-[var(--border)] text-[var(--text)]"
                                  >
                                    <td className="py-2 px-3 text-[var(--text-muted)]">{index + 1}</td>
                                    <td className="py-2 px-3 font-medium">{t.fullName}</td>
                                    <td className="py-2 px-3 text-[var(--text-secondary)]">
                                      {t.age ?? "-"}
                                    </td>
                                    <td className="py-2 px-3 text-[var(--text-secondary)]">
                                      {t.gender || "-"}
                                    </td>
                                    <td className="py-2 px-3 text-[var(--text-secondary)]">
                                      {t.idType || "-"}
                                    </td>
                                    <td className="py-2 px-3 font-sans tabular-nums text-[var(--text-secondary)]">
                                      {t.idNumber || "-"}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Action buttons */}
                    <BookingActionButtons bookingId={booking.id} status={booking.status} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
