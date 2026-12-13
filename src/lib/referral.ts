import crypto from "crypto"
import { prisma } from "@/lib/prisma"

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

function randomCodePart(length: number): string {
  const bytes = crypto.randomBytes(length)
  let out = ""
  for (let i = 0; i < length; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length]
  }
  return out
}

/**
 * Generates a unique, name-based referral code.
 * Example: "JOHN-A8E9"
 */
export async function generateReferralCode(name: string): Promise<string> {
  const sanitizedName =
    name
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, 5)
      .toUpperCase() || "TRVL"

  let attempts = 0
  while (attempts < 10) {
    const suffix = randomCodePart(4)
    const code = `${sanitizedName}-${suffix}`

    const existing = await prisma.user.findUnique({
      where: { referralCode: code },
      select: { id: true },
    })

    if (!existing) {
      return code
    }
    attempts++
  }

  return `REF-${randomCodePart(8)}`
}

/**
 * Processes a referral reward when a user completes their first booking payment.
 * Ensures rewards are only executed once in a secure, transaction-safe manner.
 */
export async function processReferralReward(bookingId: string) {
  try {
    await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        select: {
          id: true,
          userId: true,
          status: true,
          totalAmount: true,
          balanceDue: true,
        },
      })

      if (!booking) {
        console.error(`Referral reward execution failed: Booking ${bookingId} not found.`)
        return
      }

      if (booking.status !== "CONFIRMED" && booking.status !== "COMPLETED") {
        return
      }

      if (Number(booking.totalAmount) < 5000 || Number(booking.balanceDue) > 0) {
        return
      }

      const referral = await tx.referral.findUnique({
        where: { referredId: booking.userId },
      })

      if (!referral || referral.status !== "PENDING") {
        return
      }

      const successfulBookingsCount = await tx.booking.count({
        where: {
          userId: booking.userId,
          status: { in: ["CONFIRMED", "COMPLETED"] },
        },
      })

      if (successfulBookingsCount > 1) {
        return
      }

      // Atomically claim PENDING referral so concurrent calls cannot double-credit
      const claimed = await tx.referral.updateMany({
        where: { id: referral.id, status: "PENDING" },
        data: { status: "COMPLETED" },
      })

      if (claimed.count === 0) {
        return
      }

      const referrerReward = Number(referral.rewardAmount)

      const referrerWallet = await tx.wallet.upsert({
        where: { userId: referral.referrerId },
        update: { balance: { increment: referrerReward } },
        create: {
          userId: referral.referrerId,
          balance: referrerReward,
          currency: "INR",
        },
      })

      await tx.walletTransaction.create({
        data: {
          walletId: referrerWallet.id,
          type: "CREDIT",
          amount: referrerReward,
          source: "REFERRAL_COMPLETED",
          bookingId: booking.id,
        },
      })
    })
  } catch (err) {
    console.error("Error processing referral reward:", err)
  }
}

export const completeReferralIfEligible = processReferralReward
