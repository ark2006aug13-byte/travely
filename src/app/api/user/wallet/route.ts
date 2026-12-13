import { NextResponse, connection } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"

export async function GET() {
  await connection()
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.id

    let wallet = await prisma.wallet.findUnique({
      where: { userId },
      include: {
        transactions: {
          orderBy: { createdAt: "desc" }
        }
      }
    })

    // Auto-create wallet if missing for legacy accounts
    if (!wallet) {
      wallet = await prisma.wallet.create({
        data: {
          userId,
          balance: 0.00,
          currency: "INR"
        },
        include: {
          transactions: true
        }
      })
    }

    return NextResponse.json({
      balance: Number(wallet.balance),
      currency: wallet.currency,
      transactions: wallet.transactions.map(t => ({
        id: t.id,
        type: t.type,
        amount: Number(t.amount),
        source: t.source,
        bookingId: t.bookingId,
        createdAt: t.createdAt.toISOString()
      }))
    })

  } catch (error: unknown) {
    console.error("Wallet API error:", error)
    return NextResponse.json({ error: "Failed to retrieve wallet information" }, { status: 500 })
  }
}
