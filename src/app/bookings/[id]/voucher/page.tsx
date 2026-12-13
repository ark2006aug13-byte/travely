import Link from "next/link"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { redirect, notFound } from "next/navigation"
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Phone,
  Mail,
  Building2,
  Users,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Receipt,
} from "lucide-react"
import { PrintVoucherButton } from "@/components/bookings/BookingActionsClient"

export const metadata = {
  title: "Booking E-Ticket & Voucher | Travelytrip",
}

export default async function BookingVoucherPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const { id } = await params

  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true, phone: true } },
      package: {
        include: {
          provider: {
            select: {
              id: true,
              userId: true,
              businessName: true,
              phone: true,
              email: true,
              baseCity: true,
              tourismLicenseNo: true,
            },
          },
        },
      },
      availableDate: true,
      bookingTravelers: true,
      payments: {
        where: { status: "SUCCESS" },
        orderBy: { createdAt: "asc" },
      },
    },
  })

  if (!booking) notFound()

  const isOwner = booking.userId === session.user.id
  const isProviderOwner = booking.package.provider.userId === session.user.id
  const isAdmin =
    session.user.role === "ADMIN" || session.user.role === "SUPER_ADMIN"

  if (!isOwner && !isProviderOwner && !isAdmin) {
    notFound()
  }

  const formatDate = (date: Date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })
  const formatPrice = (val: unknown) => `₹${Number(val || 0).toLocaleString("en-IN")}`

  const isVerifiedTicket =
    booking.status === "CONFIRMED" || booking.status === "COMPLETED"

  const departureDate = booking.customDate ?? booking.availableDate.startDate
  const returnDate = booking.customDate
    ? new Date(
        new Date(booking.customDate).getTime() +
          Math.max(1, booking.package.durationDays || 1) * 24 * 60 * 60 * 1000
      )
    : booking.availableDate.endDate

  const baseFare = Number(booking.package.pricePerPerson) * booking.travelers
  const platformFee = Math.round(baseFare * 0.02)
  const totalAmount = Number(booking.totalAmount)
  const paidAmount = Number(booking.paidAmount)
  const balanceDue = Number(booking.balanceDue)
  const gstAmount = Number(booking.gstAmount)
  const tcsAmount = Number(booking.tcsAmount)
  const couponDiscount = Number(booking.couponDiscount)
  const bankOfferDiscount = Number(booking.bankOfferDiscount)
  const walletApplied = Number(booking.walletApplied)
  const fullPaySavings = Math.max(
    0,
    Math.round(
      baseFare +
        platformFee +
        gstAmount +
        tcsAmount -
        couponDiscount -
        bankOfferDiscount -
        walletApplied -
        totalAmount
    )
  )

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-16 px-4 sm:px-6 print:pt-4 print:bg-white">
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Top Action Bar (hidden on print) */}
        <div className="flex items-center justify-between gap-4 print:hidden">
          <Link
            href={isProviderOwner ? "/provider/bookings" : "/bookings"}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Bookings</span>
          </Link>
          <PrintVoucherButton />
        </div>

        {/* Printable Voucher Sheet */}
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden print:border-slate-300 print:rounded-none">
          {/* Brand Header */}
          <div className="p-6 sm:p-8 bg-slate-900 text-white flex flex-wrap items-start justify-between gap-4">
            <div>
              <p
                className={`text-xs font-bold uppercase tracking-widest ${
                  isVerifiedTicket ? "text-blue-400" : "text-amber-400"
                }`}
              >
                {isVerifiedTicket
                  ? "Travelytrip Verified E-Ticket & Receipt"
                  : `Booking Summary (${booking.status})`}
              </p>
              <h1 className="text-2xl font-extrabold font-heading mt-1">
                {booking.package.title}
              </h1>
              <p className="text-xs text-slate-300 mt-1 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                {booking.package.destination}, {booking.package.country} ·{" "}
                {booking.package.durationDays} Days
              </p>
            </div>
            <div className="text-left sm:text-right">
              {isVerifiedTicket ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {booking.status}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-xs font-bold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {booking.status}
                </span>
              )}
              <p className="text-xs text-slate-300 font-sans tabular-nums mt-2">Ref: {booking.id}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Issued {formatDate(booking.createdAt)}
              </p>
            </div>
          </div>

          {!isVerifiedTicket && (
            <div className="px-6 sm:px-8 py-3.5 bg-amber-500/10 border-b border-amber-500/30 flex items-center gap-2.5 text-xs text-amber-700 dark:text-amber-300 font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                {booking.status === "PENDING"
                  ? "Not a confirmed travel ticket: payment is still pending for this booking."
                  : `Not a valid travel voucher: this booking has been ${booking.status.toLowerCase()}.`}
              </span>
            </div>
          )}

          <div className="p-6 sm:p-8 space-y-6">
            {/* Key Trip Schedule */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Check-in / Departure
                </p>
                <p className="text-xs sm:text-sm font-bold text-[var(--text)] mt-1">
                  {formatDate(departureDate)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                  <Clock className="w-3 h-3" /> Return Date
                </p>
                <p className="text-xs sm:text-sm font-bold text-[var(--text)] mt-1">
                  {formatDate(returnDate)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                  <Users className="w-3 h-3" /> Group Size
                </p>
                <p className="text-xs sm:text-sm font-bold text-[var(--text)] mt-1">
                  {booking.travelers} Traveler{booking.travelers > 1 ? "s" : ""}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]">
                <p className="text-[11px] text-[var(--text-muted)]">Payment Plan</p>
                <p className="text-xs sm:text-sm font-bold text-[var(--text)] mt-1">
                  {booking.planType === "lock999" ? "Flexi Lock @ ₹999" : "Full Payment"}
                </p>
              </div>
            </div>

            {/* Lead Traveler & Manifest */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-[var(--text)] font-heading uppercase tracking-wider">
                Travelers Manifest
              </h2>
              <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>Primary Contact:</strong> {booking.user.name || "Traveler"} (
                  {booking.user.email})
                </span>
                {booking.user.phone && <span>Phone: {booking.user.phone}</span>}
              </div>

              {booking.bookingTravelers.length > 0 ? (
                <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--surface-2)] border-b border-[var(--border)] text-[var(--text-muted)]">
                      <tr>
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">Full Name</th>
                        <th className="py-2.5 px-3">Age / Gender</th>
                        <th className="py-2.5 px-3">Govt. ID</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {booking.bookingTravelers.map((t, idx) => (
                        <tr key={t.id}>
                          <td className="py-2.5 px-3 text-[var(--text-muted)]">{idx + 1}</td>
                          <td className="py-2.5 px-3 font-semibold text-[var(--text)]">
                            {t.fullName}
                          </td>
                          <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                            {t.age ?? "—"} {t.gender ? `· ${t.gender}` : ""}
                          </td>
                          <td className="py-2.5 px-3 font-sans tabular-nums text-[var(--text-secondary)]">
                            {t.idType ? `${t.idType}: ${t.idNumber || "Provided"}` : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  Booked for {booking.travelers} guest{booking.travelers > 1 ? "s" : ""}. Carry valid
                  govt. photo ID at check-in.
                </p>
              )}
            </div>

            {/* Payment, GST & Balance Summary */}
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-[var(--text)] font-heading uppercase tracking-wider flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[var(--accent)]" />
                <span>Payment &amp; Tax Summary</span>
              </h2>
              <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[var(--text-secondary)]">
                    Base Package Fare ({booking.travelers} ×{" "}
                    {formatPrice(booking.package.pricePerPerson)})
                  </span>
                  <span className="text-[var(--text)]">{formatPrice(baseFare)}</span>
                </div>
                {fullPaySavings > 0 && (
                  <div className="flex justify-between text-[var(--success)]">
                    <span>Full Payment Savings</span>
                    <span>-{formatPrice(fullPaySavings)}</span>
                  </div>
                )}
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-[var(--success)]">
                    <span>Coupon Discount Applied</span>
                    <span>-{formatPrice(couponDiscount)}</span>
                  </div>
                )}
                {bankOfferDiscount > 0 && (
                  <div className="flex justify-between text-[var(--success)]">
                    <span>Bank Offer Discount</span>
                    <span>-{formatPrice(bankOfferDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Platform Fee (2%)</span>
                  <span className="text-[var(--text-secondary)]">{formatPrice(platformFee)}</span>
                </div>
                {gstAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">GST (5%)</span>
                    <span className="text-[var(--text-secondary)]">{formatPrice(gstAmount)}</span>
                  </div>
                )}
                {tcsAmount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">TCS (5%)</span>
                    <span className="text-[var(--text-secondary)]">{formatPrice(tcsAmount)}</span>
                  </div>
                )}
                {walletApplied > 0 && (
                  <div className="flex justify-between text-[var(--success)]">
                    <span>Travelytrip Wallet Applied</span>
                    <span>-{formatPrice(walletApplied)}</span>
                  </div>
                )}

                <div className="pt-2 border-t border-[var(--border)] flex justify-between font-semibold">
                  <span className="text-[var(--text)]">Net Booking Total</span>
                  <span className="text-[var(--text)]">{formatPrice(totalAmount)}</span>
                </div>

                <div className="pt-2 border-t border-[var(--border)] flex justify-between text-sm font-bold">
                  <span className="text-[var(--text)]">Total Paid Online</span>
                  <span className="text-[var(--success)]">{formatPrice(paidAmount)}</span>
                </div>

                {balanceDue > 0 && (
                  <div className="flex justify-between text-sm font-bold text-[var(--warning)]">
                    <span>
                      Remaining Balance Due
                      {booking.balanceDueDate
                        ? ` (by ${formatDate(booking.balanceDueDate)})`
                        : ""}
                    </span>
                    <span>{formatPrice(balanceDue)}</span>
                  </div>
                )}

                {booking.payments.length > 0 && (
                  <div className="pt-2 border-t border-[var(--border)] space-y-1">
                    <p className="text-[11px] font-semibold text-[var(--text-muted)]">
                      Verified Payment Transactions:
                    </p>
                    {booking.payments.map((p) => (
                      <div
                        key={p.id}
                        className="flex justify-between text-[11px] text-[var(--text-secondary)] font-sans tabular-nums"
                      >
                        <span>
                          {p.gateway} · {p.gatewayPaymentId || p.gatewayOrderId || p.id}
                        </span>
                        <span>{formatPrice(p.amount)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Direct Operator Emergency Contact */}
            <div className="p-4 rounded-2xl border border-[color:var(--accent-border)] bg-[var(--accent-soft)] space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--text)]">
                <Building2 className="w-4 h-4 text-[var(--accent)]" />
                <span>Direct Operator &amp; Emergency Contact</span>
              </div>
              <p className="text-sm font-bold text-[var(--text)] font-heading">
                {booking.package.provider.businessName}
                {booking.package.provider.baseCity
                  ? ` (${booking.package.provider.baseCity})`
                  : ""}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs">
                {booking.package.provider.phone && (
                  <a
                    href={`tel:${booking.package.provider.phone}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent)] hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{booking.package.provider.phone}</span>
                  </a>
                )}
                {booking.package.provider.email && (
                  <a
                    href={`mailto:${booking.package.provider.email}`}
                    className="inline-flex items-center gap-1.5 text-[var(--text-secondary)] hover:text-[var(--accent)]"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>{booking.package.provider.email}</span>
                  </a>
                )}
                {booking.package.provider.tourismLicenseNo && (
                  <span className="text-[11px] text-[var(--text-muted)]">
                    License: {booking.package.provider.tourismLicenseNo}
                  </span>
                )}
              </div>
            </div>

            {/* Cancellation Policy */}
            <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] text-xs text-[var(--text-secondary)] space-y-1">
              <p className="font-bold text-[var(--text)]">Cancellation &amp; Refund Policy</p>
              <ul className="list-disc pl-4 space-y-0.5">
                <li>7+ days prior to departure: 100% refund of cash paid &amp; debited wallet credits.</li>
                <li>
                  3 to 7 days prior: 50% refund of cash paid (₹999 Flexi Lock deposit retained if only lock deposit paid) + 100% wallet credits.
                </li>
                <li>Under 72 hours prior to departure: Non-refundable.</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
