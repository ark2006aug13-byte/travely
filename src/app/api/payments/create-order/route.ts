// src/app/api/payments/create-order/route.ts
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import Razorpay from "razorpay"
import { readJson } from "@/lib/http"
import { z } from "zod"

const createOrderSchema = z.object({
  bookingId: z.string().trim().min(1),
  amount: z.number().finite().min(0).optional(),
  paymentStage: z.enum(["INITIAL", "BALANCE"]).optional().default("INITIAL"),
})

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = createOrderSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json({ error: "Booking ID is required" }, { status: 400 })
    }

    const { bookingId, amount, paymentStage } = parsed.data
    const publicKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID

    if (paymentStage === "BALANCE") {
      const booking = await prisma.booking.findFirst({
        where: {
          id: bookingId,
          userId: session.user.id,
          status: "CONFIRMED",
        },
      })

      if (!booking) {
        return NextResponse.json(
          { error: "Confirmed booking not found" },
          { status: 404 }
        )
      }

      const chargeAmount = Number(booking.balanceDue)
      if (chargeAmount <= 0) {
        return NextResponse.json(
          { error: "No remaining balance due on this booking" },
          { status: 400 }
        )
      }

      if (
        amount !== undefined &&
        (!Number.isFinite(amount) || Math.abs(chargeAmount - amount) > 1)
      ) {
        return NextResponse.json(
          { error: `Pricing mismatch. Expected: ₹${chargeAmount}, Received: ₹${amount}` },
          { status: 400 }
        )
      }

      if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
        return NextResponse.json(
          { error: "Razorpay credentials not configured" },
          { status: 500 }
        )
      }

      const razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      })

      const order = await razorpay.orders.create({
        amount: Math.round(chargeAmount * 100),
        currency: "INR",
        receipt: `${bookingId}_bal`.slice(0, 40),
      })

      await prisma.$transaction(async (tx) => {
        await tx.payment.updateMany({
          where: { bookingId, status: "PENDING" },
          data: { status: "FAILED" },
        })

        const payment = await tx.payment.create({
          data: {
            bookingId,
            amount: chargeAmount,
            currency: "INR",
            gateway: "RAZORPAY",
            gatewayOrderId: order.id,
            status: "PENDING",
            isPartial: false,
          },
        })

        await tx.paymentTransaction.create({
          data: {
            paymentId: payment.id,
            bookingId,
            type: "BALANCE_ORDER_CREATED",
            amount: chargeAmount,
            gatewayOrderId: order.id,
            rawPayload: order as unknown as object,
          },
        })
      })

      return NextResponse.json({
        zeroAmount: false,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId: publicKeyId,
        paymentStage: "BALANCE",
      })
    }

    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        userId: session.user.id,
        status: "PENDING",
      },
    })

    if (!booking) {
      return NextResponse.json(
        { error: "Booking not found or no longer payable" },
        { status: 404 }
      )
    }

    const chargeAmount =
      booking.planType === "lock999"
        ? Math.max(
            0,
            Number(booking.depositAmount) -
              Number(booking.walletApplied) -
              Number(booking.paidAmount)
          )
        : Math.max(0, Number(booking.totalAmount) - Number(booking.paidAmount))

    if (chargeAmount <= 0) {
      return NextResponse.json({
        zeroAmount: true,
        orderId: `zero_${booking.id}`,
        amount: 0,
        currency: "INR",
        keyId: publicKeyId,
        paymentStage: "INITIAL",
      })
    }

    if (
      amount !== undefined &&
      (!Number.isFinite(amount) || Math.abs(chargeAmount - amount) > 1)
    ) {
      return NextResponse.json(
        { error: `Pricing mismatch. Expected: ₹${chargeAmount}, Received: ₹${amount}` },
        { status: 400 }
      )
    }

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return NextResponse.json(
        { error: "Razorpay credentials not configured" },
        { status: 500 }
      )
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })

    const order = await razorpay.orders.create({
      amount: Math.round(chargeAmount * 100),
      currency: "INR",
      receipt: bookingId,
    })

    await prisma.$transaction(async (tx) => {
      await tx.payment.updateMany({
        where: { bookingId, status: "PENDING" },
        data: { status: "FAILED" },
      })

      const payment = await tx.payment.create({
        data: {
          bookingId,
          amount: chargeAmount,
          currency: "INR",
          gateway: "RAZORPAY",
          gatewayOrderId: order.id,
          status: "PENDING",
          isPartial: booking.planType === "lock999",
        },
      })

      await tx.paymentTransaction.create({
        data: {
          paymentId: payment.id,
          bookingId,
          type: "ORDER_CREATED",
          amount: chargeAmount,
          gatewayOrderId: order.id,
          rawPayload: order as unknown as object,
        },
      })
    })

    return NextResponse.json({
      zeroAmount: false,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: publicKeyId,
      paymentStage: "INITIAL",
    })
  } catch (error: unknown) {
    console.error("Create order error:", error)
    const statusCode = (error as { statusCode?: number })?.statusCode
    const rzpDesc = (error as { error?: { description?: string } })?.error?.description
    if (statusCode === 401) {
      return NextResponse.json(
        { error: `Payment gateway authentication failed (${rzpDesc || "Invalid Razorpay API keys"}). Please update RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET.` },
        { status: 502 }
      )
    }
    return NextResponse.json({ error: "Failed to create payment order" }, { status: 500 })
  }
}
