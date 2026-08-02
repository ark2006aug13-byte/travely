import { prisma } from "@/lib/prisma"

/**
 * Generates a unique, name-based referral code.
 * Example: "JOHN-A8E9"
 */
export async function generateReferralCode(name: string): Promise<string> {
  const sanitizedName = name
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 5)
    .toUpperCase()
  
  let attempts = 0
  while (attempts < 10) {
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase()
    const code = `${sanitizedName}-${suffix}`
    
    // Check uniqueness
    const existing = await prisma.user.findUnique({
      where: { referralCode: code },
      select: { id: true },
    })
    
    if (!existing) {
      return code
    }
    attempts++
  }
  
  // Fallback unique code
  return `REF-${Math.random().toString(36).substring(2, 10).toUpperCase()}`
}

/**
 * Processes a referral reward when a user completes their first booking payment.
 * Ensures rewards are only executed once in a secure, transaction-safe manner.
 */
export async function processReferralReward(bookingId: string) {
  try {
    // 1. Fetch booking details
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      select: {
        userId: true,
        status: true,
      },
    })

    if (!booking) {
      console.error(`Referral reward execution failed: Booking ${bookingId} not found.`)
      return
    }

    // Reward is only eligible if the booking status is CONFIRMED or COMPLETED
    if (booking.status !== "CONFIRMED" && booking.status !== "COMPLETED") {
      return
    }

    // 2. Check if the user has a referrer and a pending referral reward record
    const referral = await prisma.referral.findUnique({
      where: { referredId: booking.userId },
      include: {
        referrer: { select: { id: true } },
        referred: { select: { id: true } },
      },
    })

    // If no referral record exists, or it is already completed, exit.
    if (!referral || referral.status !== "PENDING") {
      return
    }

    // 3. Confirm this is the user's first successful booking
    const successfulBookingsCount = await prisma.booking.count({
      where: {
        userId: booking.userId,
        status: { in: ["CONFIRMED", "COMPLETED"] },
      },
    })

    // If they have more than 1 successful booking, this is not the first one.
    if (successfulBookingsCount > 1) {
      return
    }

    const referrerReward = Number(referral.rewardAmount) // Default ₹500

    // Ensure referrer has a wallet
    let referrerWallet = await prisma.wallet.findUnique({
      where: { userId: referral.referrerId },
    })

    if (!referrerWallet) {
      referrerWallet = await prisma.wallet.create({
        data: {
          userId: referral.referrerId,
          balance: 0.00,
          currency: "INR",
        },
      })
    }

    // 4. Update referral and user wallets transactionally
    await prisma.$transaction([
      // Mark referral completed
      prisma.referral.update({
        where: { id: referral.id },
        data: { status: "COMPLETED" },
      }),
      // Credit referrer wallet
      prisma.wallet.update({
        where: { id: referrerWallet.id },
        data: {
          balance: { increment: referrerReward },
        },
      }),
      // Create wallet transaction log
      prisma.walletTransaction.create({
        data: {
          walletId: referrerWallet.id,
          type: "CREDIT",
          amount: referrerReward,
          source: "REFERRAL_COMPLETED",
        },
      }),
    ])

    console.log(
      `Referral reward processed successfully! Referrer (${referral.referrerId}) earned ₹${referrerReward}.`
    )
  } catch (err) {
    console.error("Error processing referral reward:", err)
  }
}
