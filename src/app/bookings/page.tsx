import Link from "next/link"
import Image from "next/image"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { MapPin, Clock, Calendar, Users, ArrowRight, Package, MessageSquare } from "lucide-react"
import ReviewForm from "@/components/ReviewForm"
import BookingActionsClient from "@/components/bookings/BookingActionsClient"
import { syncCompletedBookingsForUser } from "@/lib/autoCompleteBookings"

const statusColors: Record<string, string> = {
  PENDING: "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]",
  CONFIRMED: "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]",
  REJECTED: "bg-[var(--danger-soft)] text-[var(--danger)] border-[color:var(--danger-border)]",
  COMPLETED: "bg-[var(--info-soft)] text-[var(--info)] border-[color:var(--info-border)]",
  CANCELLED: "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)]",
  REFUNDED: "bg-[var(--surface-2)] text-[var(--text)] border-[var(--border-strong)]",
}

export default async function BookingsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  // Automatically transition elapsed CONFIRMED trips to COMPLETED and unlock reviews
  await syncCompletedBookingsForUser(session.user.id).catch(() => null)

  const bookings = await prisma.booking.findMany({
    where: { userId: session.user.id },
    include: {
      package: {
        select: {
          id: true,
          title: true,
          slug: true,
          images: true,
          destination: true,
          country: true,
          durationDays: true,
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
      review: true,
      platformReview: true,
      disputes: {
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  const formatDate = (date: Date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })

  const formatPrice = (price: unknown) => `₹${Number(price).toLocaleString("en-IN")}`

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-[var(--text)] font-heading mb-2">
            My Bookings
          </h1>
          <p className="text-[var(--text-secondary)]">
            {bookings.length} booking{bookings.length !== 1 ? "s" : ""}
          </p>
        </div>

        {bookings.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-[var(--surface-2)] flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-[var(--text-muted)]" />
            </div>
            <h3 className="text-[var(--text-secondary)] text-xl font-medium mb-2">
              No bookings yet
            </h3>
            <p className="text-[var(--text-muted)] text-sm mb-6">
              Start exploring and book your first adventure
            </p>
            <Link
              href="/packages"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] text-[var(--on-accent)] text-sm font-medium hover:bg-[var(--accent-hover)] transition-colors"
            >
              Browse Packages <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => {
              const balanceDue = Number(booking.balanceDue)
              const paidAmount = Number(booking.paidAmount)
              const totalAmount = Number(booking.totalAmount)
              const departureDate = booking.customDate ?? booking.availableDate.startDate
              const serializedDisputes = booking.disputes.map((d) => ({
                id: d.id,
                referenceCode: d.referenceCode,
                category: d.category,
                status: d.status,
                createdAt: d.createdAt.toISOString(),
                resolutionNotes: d.resolutionNotes,
                refundAmount: d.refundAmount !== null ? Number(d.refundAmount) : null,
              }))

              return (
                <div
                  key={booking.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
                >
                  <div className="p-5">
                    <div className="flex flex-col sm:flex-row gap-4">
                      <div className="relative w-full sm:w-24 h-24 rounded-xl overflow-hidden flex-shrink-0 bg-[var(--surface-2)]">
                        {booking.package.images[0] && (
                          <Image
                            src={booking.package.images[0]}
                            alt={booking.package.title}
                            fill
                            sizes="(max-width: 640px) 100vw, 96px"
                            unoptimized
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h3 className="text-[var(--text)] font-semibold font-heading line-clamp-1">
                            {booking.package.title}
                          </h3>
                          <span
                            className={`flex-shrink-0 px-2.5 py-1 rounded-full border text-xs font-medium ${
                              statusColors[booking.status] ?? statusColors.CANCELLED
                            }`}
                          >
                            {booking.status.charAt(0) + booking.status.slice(1).toLowerCase()}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[var(--text-secondary)] text-xs mb-3">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {booking.package.destination}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {booking.package.durationDays} days
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatDate(departureDate)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3" />
                            {booking.travelers} traveler{booking.travelers > 1 ? "s" : ""}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-[var(--text)] font-bold text-lg">
                              {formatPrice(totalAmount)}
                            </span>
                            {booking.status === "CONFIRMED" &&
                            booking.planType === "lock999" &&
                            balanceDue > 0 ? (
                              <span className="ml-2 text-xs text-[var(--warning)] font-medium">
                                (Paid {formatPrice(paidAmount)} · Balance{" "}
                                {formatPrice(balanceDue)} due)
                              </span>
                            ) : (
                              <span className="ml-2 text-xs text-[var(--text-muted)]">
                                (Paid {formatPrice(paidAmount)})
                              </span>
                            )}
                          </div>
                          <Link
                            href={`/packages/${booking.package.slug}`}
                            className="flex items-center gap-1 text-[var(--accent)] hover:text-[var(--accent-hover)] text-xs font-medium transition-colors"
                          >
                            View package <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Operational Actions: Operator Contact, Voucher, Balance Pay, Report Issue, Cancel */}
                  {(booking.status === "CONFIRMED" ||
                    booking.status === "COMPLETED" ||
                    booking.status === "PENDING") && (
                    <div className="border-t border-[var(--border)] px-5 py-4">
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
                        disputes={serializedDisputes}
                        user={{ name: session.user.name, email: session.user.email }}
                        variant="bookings"
                      />
                    </div>
                  )}

                  {booking.status === "COMPLETED" && (
                    <div className="border-t border-[var(--border)] p-5 space-y-4">
                      {booking.review ? (
                        <div className="space-y-3">
                          <p className="text-[var(--text-secondary)] text-xs font-medium uppercase tracking-wider">
                            Your Review
                          </p>
                          <div className="flex flex-wrap items-center gap-3">
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <span
                                  key={star}
                                  className={`text-sm ${
                                    star <= booking.review!.rating
                                      ? "text-[var(--warning)]"
                                      : "text-[var(--border-strong)]"
                                  }`}
                                >
                                  ★
                                </span>
                              ))}
                              <span className="text-[var(--text-secondary)] text-xs ml-1">
                                {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][
                                  booking.review.rating
                                ]}
                              </span>
                            </div>
                            {booking.review.providerRating && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-secondary)]">
                                Operator Service: {booking.review.providerRating}★
                              </span>
                            )}
                          </div>
                          {booking.review.title && (
                            <p className="text-[var(--text)] text-sm font-medium">
                              {booking.review.title}
                            </p>
                          )}
                          <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
                            {booking.review.body}
                          </p>
                          {booking.review.providerReply && (
                            <div className="p-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs space-y-1">
                              <p className="font-semibold text-[var(--accent)] flex items-center gap-1.5">
                                <MessageSquare className="w-3.5 h-3.5" />
                                Reply from {booking.package.provider.businessName}
                              </p>
                              <p className="text-[var(--text-secondary)]">
                                {booking.review.providerReply}
                              </p>
                            </div>
                          )}

                          {!booking.platformReview && (
                            <ReviewForm
                              packageId={booking.package.id}
                              bookingId={booking.id}
                              packageTitle={booking.package.title}
                              providerName={booking.package.provider.businessName}
                              hasPlatformReview={false}
                              platformOnlyMode
                            />
                          )}
                        </div>
                      ) : (
                        <ReviewForm
                          packageId={booking.package.id}
                          bookingId={booking.id}
                          packageTitle={booking.package.title}
                          providerName={booking.package.provider.businessName}
                          hasPlatformReview={Boolean(booking.platformReview)}
                        />
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
