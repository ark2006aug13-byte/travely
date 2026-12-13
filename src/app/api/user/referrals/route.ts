import { NextResponse, connection } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { generateReferralCode } from "@/lib/referral"

export async function GET() {
  await connection()
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.id

    // Fetch user and check if code and wallet exists
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        referralCode: true,
        name: true,
        wallet: { select: { balance: true } },
      },
    })

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Auto-generate code if missing (e.g. for Google OAuth signups)
    let referralCode = user.referralCode
    if (!referralCode) {
      referralCode = await generateReferralCode(user.name || "USER")
      await prisma.user.update({
        where: { id: userId },
        data: { referralCode },
      })
    }

    // Auto-create wallet if missing for legacy accounts
    let walletBalance = 0
    if (!user.wallet) {
      const newWallet = await prisma.wallet.create({
        data: {
          userId,
          balance: 0.00,
          currency: "INR",
        }
      })
      walletBalance = Number(newWallet.balance)
    } else {
      walletBalance = Number(user.wallet.balance)
    }

    // Fetch referrals made by this user
    const referrals = await prisma.referral.findMany({
      where: { referrerId: userId },
      include: {
        referred: {
          select: {
            name: true,
            email: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })

    const formattedReferrals = referrals.map((ref) => {
      let maskedEmail = ""
      if (ref.referred.email) {
        const parts = ref.referred.email.split("@")
        maskedEmail = parts.length === 2 
          ? `${parts[0].slice(0, 3)}***@${parts[1]}`
          : ref.referred.email
      }

      return {
        id: ref.id,
        name: ref.referred.name || "Anonymous Traveler",
        email: maskedEmail,
        status: ref.status,
        rewardAmount: Number(ref.rewardAmount),
        dateJoined: ref.createdAt.toISOString(),
      }
    })

    return NextResponse.json({
      referralCode,
      walletBalance,
      referrals: formattedReferrals,
    })
  } catch (error) {
    console.error("Fetch referrals error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
