import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100
}

/**
 * Transitions past CONFIRMED trips to COMPLETED and releases eligible escrow payouts
 * (`HELD_ESCROW` -> `ELIGIBLE` when `eligibleAt <= now`).
 * Optionally scoped to a specific traveler `userId`.
 */
export async function syncCompletedBookingsForUser(userId?: string): Promise<{
  completedCount: number
  eligiblePayoutsCount: number
}> {
  const now = new Date()

  const candidateBookings = await prisma.booking.findMany({
    where: {
      ...(userId ? { userId } : {}),
      status: "CONFIRMED",
      OR: [
        { customDate: { not: null } },
        { availableDate: { endDate: { lt: now } } },
      ],
    },
    select: {
      id: true,
      customDate: true,
      availableDate: { select: { endDate: true } },
      package: { select: { durationDays: true } },
    },
  })

  const completedIds = candidateBookings
    .filter((b) => {
      if (b.customDate) {
        const durationDays = Math.max(1, b.package.durationDays || 1)
        const endDate = new Date(
          new Date(b.customDate).getTime() + durationDays * 24 * 60 * 60 * 1000
        )
        return endDate < now
      }
      return b.availableDate.endDate < now
    })
    .map((b) => b.id)

  const [completedCount, payoutsResult] = await prisma.$transaction(async (tx) => {
    let completed = 0
    if (completedIds.length > 0) {
      const res = await tx.booking.updateMany({
        where: {
          id: { in: completedIds },
          status: "CONFIRMED",
        },
        data: {
          status: "COMPLETED",
        },
      })
      completed = res.count
    }

    const payouts = await tx.providerPayout.updateMany({
      where: {
        status: "HELD_ESCROW",
        eligibleAt: { lte: now },
        booking: {
          status: { in: ["CONFIRMED", "COMPLETED"] },
          ...(userId ? { userId } : {}),
        },
      },
      data: {
        status: "ELIGIBLE",
      },
    })

    return [completed, payouts] as const
  })

  return {
    completedCount,
    eligiblePayoutsCount: payoutsResult.count,
  }
}

/**
 * Creates or updates the `ProviderPayout` escrow ledger row for a confirmed/completed booking.
 * Uses 10% platform commission and 1% TDS breakdown, with `eligibleAt` set to 24h after departure.
 */
export async function ensureProviderPayoutsForBooking(
  tx: Prisma.TransactionClient,
  bookingId: string
) {
  const booking = await tx.booking.findUnique({
    where: { id: bookingId },
    select: {
      id: true,
      status: true,
      paidAmount: true,
      walletApplied: true,
      walletDebited: true,
      customDate: true,
      package: { select: { providerId: true } },
      availableDate: { select: { startDate: true } },
    },
  })

  if (!booking || (booking.status !== "CONFIRMED" && booking.status !== "COMPLETED")) {
    return null
  }

  const paidCash = Number(booking.paidAmount)
  const paidWallet = booking.walletDebited ? Number(booking.walletApplied) : 0
  const grossAmount = round2(paidCash + paidWallet)

  if (grossAmount <= 0) {
    return null
  }

  const commissionAmount = round2(grossAmount * 0.1)
  const tdsAmount = round2(grossAmount * 0.01)
  const netPayoutAmount = round2(Math.max(0, grossAmount - commissionAmount - tdsAmount))

  const departureStart = booking.customDate ?? booking.availableDate.startDate
  const eligibleAt = new Date(
    new Date(departureStart).getTime() + 24 * 60 * 60 * 1000
  )
  const defaultStatus = eligibleAt <= new Date() ? "ELIGIBLE" : "HELD_ESCROW"

  const existing = await tx.providerPayout.findUnique({
    where: { bookingId },
  })

  if (existing && (existing.status === "PAID" || existing.status === "PROCESSING")) {
    return existing
  }

  return tx.providerPayout.upsert({
    where: { bookingId },
    create: {
      providerId: booking.package.providerId,
      bookingId,
      grossAmount,
      commissionAmount,
      tdsAmount,
      netPayoutAmount,
      status: defaultStatus,
      eligibleAt,
    },
    update: {
      grossAmount,
      commissionAmount,
      tdsAmount,
      netPayoutAmount,
      eligibleAt,
      ...(existing?.status === "FAILED" ? { status: defaultStatus } : {}),
    },
  })
}
