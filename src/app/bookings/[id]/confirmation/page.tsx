// src/app/bookings/[id]/confirmation/page.tsx

import Link from "next/link"
import Image from "next/image"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { redirect, notFound } from "next/navigation"
import {
  Check,
  MapPin,
  Clock,
  Calendar,
  Users,
  ArrowRight,
  XCircle,
  AlertCircle,
  FileText,
} from "lucide-react"
import BookingActionsClient from "@/components/bookings/BookingActionsClient"

export default async function ConfirmationPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const { id } = await params

  const booking = await prisma.booking.findFirst({
    where: { id, userId: session.user.id },
    include: {
      package: {
        include: {
          provider: {
            select: {
              businessName: true,
              phone: true,
              email: true,
              baseCity: true,
            },
          },
        },
      },
      availableDate: true,
      disputes: {
        orderBy: { createdAt: "desc" },
      },
    },
  })

  if (!booking) notFound()

  const formatDate = (date: Date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    })

  const formatPrice = (price: unknown) => `₹${Number(price).toLocaleString("en-IN")}`

  const paidAmount = Number(booking.paidAmount)
  const totalAmount = Number(booking.totalAmount)
  const balanceDue = Number(booking.balanceDue)
  const departureDate = booking.customDate ?? booking.availableDate.startDate
  const isConfirmedOrCompleted =
    booking.status === "CONFIRMED" || booking.status === "COMPLETED"
  const walletPaid = booking.walletDebited ? Number(booking.walletApplied) : 0
  const isWalletOnlyConfirmed =
    isConfirmedOrCompleted && paidAmount === 0 && walletPaid > 0 && totalAmount === 0

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-16 flex items-center justify-center px-6">
      <div className="max-w-lg w-full space-y-6">
        {/* Status Icon & Header */}
        <div className="text-center space-y-4">
          {isConfirmedOrCompleted ? (
            <>
              <div className="w-20 h-20 rounded-full bg-[var(--accent-soft)] border-2 border-[color:var(--accent-border-strong)] flex items-center justify-center mx-auto">
                <Check className="w-10 h-10 text-[var(--accent)]" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-[var(--text)] font-heading mb-2">
                  Booking Confirmed!
                </h1>
                <p className="text-[var(--text-secondary)]">
                  Your adventure is booked. Your e-ticket &amp; operator contact are ready below.
                </p>
              </div>
            </>
          ) : booking.status === "PENDING" ? (
            <>
              <div className="w-20 h-20 rounded-full bg-amber-500/10 border-2 border-amber-500/30 flex items-center justify-center mx-auto">
                <AlertCircle className="w-10 h-10 text-amber-500" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-[var(--text)] font-heading mb-2">
                  Booking Pending
                </h1>
                <p className="text-[var(--text-secondary)]">
                  Awaiting payment confirmation. Please complete payment to confirm your spot.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="w-20 h-20 rounded-full bg-red-500/10 border-2 border-red-500/30 flex items-center justify-center mx-auto">
                <XCircle className="w-10 h-10 text-red-500" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-[var(--text)] font-heading mb-2">
                  Booking {booking.status === "CANCELLED" ? "Cancelled" : "Rejected"}
                </h1>
                <p className="text-[var(--text-secondary)]">
                  This booking is {booking.status.toLowerCase()}. Any applicable refund has been
                  credited.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Booking Details */}
        <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
          <div className="flex gap-4">
            {booking.package.images[0] && (
              <Image
                src={booking.package.images[0]}
                alt={booking.package.title}
                width={64}
                height={64}
                unoptimized
                className="w-16 h-16 rounded-xl object-cover flex-shrink-0"
              />
            )}
            <div>
              <h2 className="text-[var(--text)] font-semibold font-heading">
                {booking.package.title}
              </h2>
              <div className="flex items-center gap-1 text-[var(--text-secondary)] text-xs mt-1">
                <MapPin className="w-3 h-3" />
                {booking.package.destination}, {booking.package.country}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[var(--border)]">
            <div className="p-3 rounded-xl bg-[var(--surface-2)]">
              <p className="text-[var(--text-muted)] text-xs mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Travel Date
              </p>
              <p className="text-[var(--text)] text-sm font-medium">
                {formatDate(departureDate)}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--surface-2)]">
              <p className="text-[var(--text-muted)] text-xs mb-1 flex items-center gap-1">
                <Users className="w-3 h-3" /> Travelers
              </p>
              <p className="text-[var(--text)] text-sm font-medium">
                {booking.travelers} person{booking.travelers > 1 ? "s" : ""}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--surface-2)]">
              <p className="text-[var(--text-muted)] text-xs mb-1 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Duration
              </p>
              <p className="text-[var(--text)] text-sm font-medium">
                {booking.package.durationDays} days
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--surface-2)]">
              <p className="text-[var(--text-muted)] text-xs mb-1">
                {balanceDue > 0 ? "Paid Now" : "Total Paid"}
              </p>
              <p className="text-[var(--text)] text-sm font-medium">
                {isWalletOnlyConfirmed
                  ? `${formatPrice(walletPaid)} (Wallet)`
                  : formatPrice(paidAmount)}
              </p>
              {balanceDue > 0 && (
                <p className="text-[11px] text-[var(--warning)] mt-0.5">
                  Balance: {formatPrice(balanceDue)}
                </p>
              )}
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between">
            <span className="text-[var(--text-muted)] text-xs">Booking ID</span>
            <span className="text-[var(--text-secondary)] text-xs font-sans tabular-nums">
              {booking.id.slice(0, 16)}...
            </span>
          </div>
        </div>

        {/* Direct Operator Contact + Balance Pay + Voucher Link */}
        {isConfirmedOrCompleted && (
          <div className="p-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)]">
            <BookingActionsClient
              booking={{
                id: booking.id,
                status: booking.status,
                planType: booking.planType,
                totalAmount,
                paidAmount,
                balanceDue,
                balanceDueDate: booking.balanceDueDate
                  ? booking.balanceDueDate.toISOString()
                  : null,
                packageTitle: booking.package.title,
                packageSlug: booking.package.slug,
                departureDate: departureDate.toISOString(),
              }}
              provider={booking.package.provider}
              disputes={booking.disputes.map((d) => ({
                id: d.id,
                referenceCode: d.referenceCode,
                category: d.category,
                status: d.status,
                createdAt: d.createdAt.toISOString(),
                resolutionNotes: d.resolutionNotes,
                refundAmount: d.refundAmount !== null ? Number(d.refundAmount) : null,
              }))}
              user={{ name: session.user.name, email: session.user.email }}
              variant="confirmation"
            />
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-3">
          {isConfirmedOrCompleted && (
            <Link
              href={`/bookings/${booking.id}/voucher`}
              className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl border border-[color:var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] font-semibold transition-colors hover:opacity-90"
            >
              <FileText className="w-4 h-4" />
              View E-Ticket &amp; Receipt
            </Link>
          )}
          <Link
            href="/bookings"
            className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] font-semibold transition-colors"
          >
            View My Bookings
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/packages"
            className="flex items-center justify-center w-full py-3.5 rounded-2xl border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)] hover:border-[var(--border-strong)] transition-colors text-sm"
          >
            Explore More Packages
          </Link>
        </div>
      </div>
    </div>
  )
}
