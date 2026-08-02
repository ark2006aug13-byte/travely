import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"
import { processReferralReward } from "@/lib/referral"

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const {
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = await req.json()

    // Verify signature
    const body = razorpay_order_id + "|" + razorpay_payment_id
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(body)
      .digest("hex")

    if (expectedSignature !== razorpay_signature) {
      return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 })
    }

    // Process payment verification transactionally
    const result = await prisma.$transaction(async (tx) => {
      // 1. Fetch booking details along with package provider info
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: {
          package: {
            select: {
              pricePerPerson: true,
              providerId: true,
            }
          },
          couponRedemptions: {
            where: { status: "PENDING" },
            include: { coupon: true }
          }
        }
      })

      if (!booking) {
        throw new Error("Booking not found")
      }

      // If already processed, return early
      if (booking.status === "CONFIRMED") {
        return { booking }
      }

      // 2. Update payment status
      await tx.payment.updateMany({
        where: { bookingId, gatewayOrderId: razorpay_order_id },
        data: {
          gatewayPaymentId: razorpay_payment_id,
          status: "SUCCESS",
        },
      })

      // 3. Update booking status
      const updatedBooking = await tx.booking.update({
        where: { id: bookingId },
        data: {
          status: "CONFIRMED",
          paidAmount: booking.totalAmount,
        },
      })

      // 4. Finalize coupon redemptions
      const redemption = booking.couponRedemptions[0]
      if (redemption) {
        // Mark redemption as CONFIRMED
        await tx.couponRedemption.update({
          where: { id: redemption.id },
          data: { status: "CONFIRMED" }
        })

        // Increment budgetSpent on the Coupon
        await tx.coupon.update({
          where: { id: redemption.couponId },
          data: {
            budgetSpent: { increment: redemption.discountAmountApplied }
          }
        })
      }

      // 5. Debit user wallet if balance was applied
      const walletApplied = Number(booking.walletApplied)
      if (walletApplied > 0) {
        const userWallet = await tx.wallet.findUnique({
          where: { userId: booking.userId }
        })

        if (!userWallet || Number(userWallet.balance) < walletApplied) {
          throw new Error("Insufficient wallet balance to complete checkout")
        }

        // Debit wallet
        await tx.wallet.update({
          where: { id: userWallet.id },
          data: {
            balance: { decrement: walletApplied }
          }
        })

        // Record debit transaction
        await tx.walletTransaction.create({
          data: {
            walletId: userWallet.id,
            type: "DEBIT",
            amount: walletApplied,
            source: "BOOKING_REDEMPTION",
            bookingId: booking.id
          }
        })
      }

      // 6. Calculate commission adjustments
      // Load policy setting
      const policySetting = await tx.systemSetting.findUnique({
        where: { key: "COMMISSION_POLICY" }
      })
      const commissionPolicy = policySetting?.value || "COMMISSION_ON_GROSS"

      const originalPrice = Number(booking.package.pricePerPerson) * booking.travelers
      const originalCommission = originalPrice * 0.10 // 10% base commission rate
      const discountAmount = Number(booking.couponDiscount)
      const fundedBy = redemption ? redemption.coupon.fundedBy : "ADMIN"

      let adjustedCommission = originalCommission
      let adjustedPayout = originalPrice * 0.90 // 90% goes to provider

      if (discountAmount > 0) {
        if (fundedBy === "ADMIN") {
          // Travely absorbs the discount cost
          adjustedCommission = Math.max(0, originalCommission - discountAmount)
          adjustedPayout = originalPrice * 0.90 // provider gets full payout
        } else if (fundedBy === "PROVIDER") {
          // Provider absorbs the discount cost
          if (commissionPolicy === "COMMISSION_ON_GROSS") {
            adjustedCommission = originalCommission
            adjustedPayout = (originalPrice * 0.90) - discountAmount
          } else { // COMMISSION_ON_NET
            adjustedCommission = (originalPrice - discountAmount) * 0.10
            adjustedPayout = (originalPrice - discountAmount) * 0.90
          }
        }
      }

      // Record CommissionAdjustment audit log
      await tx.commissionAdjustment.create({
        data: {
          bookingId: booking.id,
          providerId: booking.package.providerId,
          originalPrice,
          discountAmount,
          discountFundedBy: fundedBy,
          originalCommission,
          adjustedCommission,
          adjustedPayout,
          isActive: true
        }
      })

      return { booking: updatedBooking }
    })

    // Trigger referral reward processing transactionally
    await processReferralReward(bookingId)

    return NextResponse.json({ success: true, booking: result.booking })
  } catch (error: any) {
    console.error("Verify payment error:", error)
    return NextResponse.json({ error: error.message || "Payment verification failed" }, { status: 500 })
  }
}