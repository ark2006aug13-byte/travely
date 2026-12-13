import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ensureVerifiedProvider } from "@/lib/providerAuth"
import {
  IndianRupee,
  ShieldCheck,
  Clock,
  Wallet,
  CheckCircle2,
  AlertCircle,
} from "lucide-react"

const payoutStatusBadge: Record<string, { label: string; classes: string }> = {
  HELD_ESCROW: {
    label: "Held in Escrow",
    classes: "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]",
  },
  ELIGIBLE: {
    label: "Eligible for Payout",
    classes: "bg-[var(--info-soft)] text-[var(--info)] border-[color:var(--info-border)]",
  },
  PROCESSING: {
    label: "Processing",
    classes: "bg-[var(--accent-soft)] text-[var(--accent)] border-[color:var(--accent-border)]",
  },
  PAID: {
    label: "Paid Out",
    classes: "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]",
  },
  FAILED: {
    label: "Failed",
    classes: "bg-[var(--danger-soft)] text-[var(--danger)] border-[color:var(--danger-border)]",
  },
}

export default async function ProviderEarningsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const provider = await ensureVerifiedProvider(session.user)
  if (!provider) redirect("/become-provider")

  const [payouts, bookings] = await Promise.all([
    prisma.providerPayout.findMany({
      where: { providerId: provider.id },
      include: {
        booking: {
          select: {
            id: true,
            totalAmount: true,
            paidAmount: true,
            balanceDue: true,
            planType: true,
            status: true,
            createdAt: true,
            package: { select: { title: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.booking.findMany({
      where: {
        package: { providerId: provider.id },
        status: { in: ["CONFIRMED", "COMPLETED"] },
      },
      include: {
        package: { select: { title: true } },
        commissionAdjustment: true,
        providerPayout: {
          select: { id: true, status: true, netPayoutAmount: true },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ])

  const getEstimatedPayout = (b: (typeof bookings)[number]) => {
    if (b.providerPayout) {
      return Number(b.providerPayout.netPayoutAmount)
    }
    if (b.commissionAdjustment?.adjustedPayout) {
      return Number(b.commissionAdjustment.adjustedPayout)
    }
    return Number(b.totalAmount) * 0.9
  }

  const settledPaidOut = payouts
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + Number(p.netPayoutAmount), 0)

  const heldInEscrow = payouts
    .filter((p) => p.status === "HELD_ESCROW" || p.status === "ELIGIBLE" || p.status === "PROCESSING")
    .reduce((sum, p) => sum + Number(p.netPayoutAmount), 0)

  const pendingTravelerBalances = bookings
    .filter((b) => b.planType === "lock999" || Number(b.balanceDue) > 0)
    .reduce((sum, b) => sum + Number(b.balanceDue), 0)

  const grossCollected = bookings.reduce((sum, b) => sum + Number(b.paidAmount), 0)
  const totalBookingValue = bookings.reduce((sum, b) => sum + Number(b.totalAmount), 0)

  const formatPrice = (price: number) =>
    `₹${Math.round(price).toLocaleString("en-IN")}`

  const formatDate = (date: Date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })

  return (
    <div className="space-y-6">
      <div className="h-5" />

      <div>
        <h1 className="text-3xl font-bold text-[var(--text)] font-heading">Earnings &amp; Payouts</h1>
        <p className="text-[var(--text-secondary)] mt-1">
          Escrow settlements, UTR payout ledger, pending ₹999 lock balances, and booking collections.
        </p>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-[var(--success-soft)] text-[var(--success)]">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <p className="text-[var(--text-secondary)] text-sm">Settled / Paid Out</p>
          </div>
          <p className="text-2xl font-bold text-[var(--text)] font-heading">
            {formatPrice(settledPaidOut)}
          </p>
          <p className="text-[var(--text-muted)] text-xs mt-1">
            Transferred via UTR to your bank/UPI
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-[var(--warning-soft)] text-[var(--warning)]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <p className="text-[var(--text-secondary)] text-sm">Held in Escrow</p>
          </div>
          <p className="text-2xl font-bold text-[var(--text)] font-heading">
            {formatPrice(heldInEscrow)}
          </p>
          <p className="text-[var(--text-muted)] text-xs mt-1">
            Released after trip eligibility date
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-[var(--info-soft)] text-[var(--info)]">
              <Clock className="w-5 h-5" />
            </div>
            <p className="text-[var(--text-secondary)] text-sm">Pending Balances (₹999)</p>
          </div>
          <p className="text-2xl font-bold text-[var(--text)] font-heading">
            {formatPrice(pendingTravelerBalances)}
          </p>
          <p className="text-[var(--text-muted)] text-xs mt-1">
            Remaining balance due from travelers
          </p>
        </div>

        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <IndianRupee className="w-5 h-5" />
            </div>
            <p className="text-[var(--text-secondary)] text-sm">Gross Collected</p>
          </div>
          <p className="text-2xl font-bold text-[var(--text)] font-heading">
            {formatPrice(grossCollected)}
          </p>
          <p className="text-[var(--text-muted)] text-xs mt-1">
            Total booking value: {formatPrice(totalBookingValue)} ({bookings.length} trips)
          </p>
        </div>
      </div>

      {/* Payout Ledger */}
      <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[var(--text)] font-semibold font-heading">Payout Ledger</h2>
            <p className="text-[var(--text-muted)] text-xs mt-0.5">
              Settlement status, commission &amp; TDS deductions, eligibility dates, and UTR references
            </p>
          </div>
          <span className="text-xs text-[var(--text-secondary)]">{payouts.length} record{payouts.length === 1 ? "" : "s"}</span>
        </div>

        {payouts.length === 0 ? (
          <div className="text-center py-8 text-sm text-[var(--text-muted)]">
            No payout ledger entries generated yet. Confirmed bookings create escrow entries automatically.
          </div>
        ) : (
          <div className="space-y-3">
            {payouts.map((payout) => {
              const badge = payoutStatusBadge[payout.status] ?? {
                label: payout.status,
                classes: "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)]",
              }

              return (
                <div
                  key={payout.id}
                  className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[var(--text)] text-sm font-semibold truncate">
                        {payout.booking.package.title}
                      </p>
                      <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${badge.classes}`}>
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                      <span>Booking #{payout.bookingId.slice(0, 8)}</span>
                      <span>Eligible: {formatDate(payout.eligibleAt)}</span>
                      {payout.paidAt && (
                        <span className="text-[var(--success)]">
                          Paid: {formatDate(payout.paidAt)}
                        </span>
                      )}
                      {payout.utrNumber && (
                        <span className="font-sans tabular-nums text-[var(--text)]">
                          UTR: {payout.utrNumber}
                        </span>
                      )}
                    </div>

                    {payout.notes && (
                      <p className="text-xs text-[var(--text-muted)] flex items-center gap-1 pt-0.5">
                        <AlertCircle className="w-3 h-3" /> {payout.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-4 lg:text-right flex-shrink-0">
                    <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
                      <p>Gross: {formatPrice(Number(payout.grossAmount))}</p>
                      <p>
                        Commission: -{formatPrice(Number(payout.commissionAmount))} · TDS: -
                        {formatPrice(Number(payout.tdsAmount))}
                      </p>
                    </div>
                    <div className="min-w-[110px]">
                      <p className="text-[11px] text-[var(--text-muted)]">Net Payout</p>
                      <p className="text-lg font-bold text-[var(--text)] font-heading">
                        {formatPrice(Number(payout.netPayoutAmount))}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Booking Transaction History */}
      <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex items-center gap-2 mb-4">
          <Wallet className="w-4 h-4 text-[var(--accent)]" />
          <h2 className="text-[var(--text)] font-semibold font-heading">Booking Collection History</h2>
        </div>

        {bookings.length === 0 ? (
          <p className="text-[var(--text-muted)] text-sm py-4 text-center">
            No confirmed or completed bookings yet.
          </p>
        ) : (
          <div className="space-y-3">
            {bookings.map((booking) => {
              const paidAmt = Number(booking.paidAmount)
              const balanceDue = Number(booking.balanceDue)
              const isLockPlan = booking.planType === "lock999" || balanceDue > 0

              return (
                <div
                  key={booking.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[var(--text)] text-sm font-medium">
                        {booking.package.title}
                      </p>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${
                          isLockPlan
                            ? "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]"
                            : "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]"
                        }`}
                      >
                        {isLockPlan ? "₹999 Lock Plan" : "Full Payment"}
                      </span>
                    </div>
                    <p className="text-[var(--text-secondary)] text-xs mt-1">
                      {formatDate(booking.createdAt)} · {booking.status} · Collected{" "}
                      {formatPrice(paidAmt)}
                      {balanceDue > 0 && (
                        <span className="text-[var(--warning)]">
                          {" "}· Balance Due {formatPrice(balanceDue)}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-[var(--text)] font-semibold font-heading">
                      +{formatPrice(getEstimatedPayout(booking))}
                    </p>
                    <p className="text-[var(--text-muted)] text-[11px]">
                      Booking Total: {formatPrice(Number(booking.totalAmount))}
                    </p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
