import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { calculateCheckoutPricing } from "@/lib/discounts"

export async function POST(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const {
      packageId,
      availableDateId,
      travelers,
      notes,
      totalAmount,
      couponCode,
      bankOfferId,
      applyWallet
    } = await req.json()

    if (!packageId || !availableDateId || !travelers || !totalAmount) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Clean up any abandoned pending bookings for this user to restore coupon slots and available package spots
    await prisma.$transaction(async (tx) => {
      const abandonedBookings = await tx.booking.findMany({
        where: {
          userId: session.user.id,
          status: "PENDING"
        },
        include: {
          couponRedemptions: true
        }
      })

      for (const ab of abandonedBookings) {
        await tx.booking.update({
          where: { id: ab.id },
          data: { status: "CANCELLED" }
        })

        await tx.availableDate.update({
          where: { id: ab.availableDateId },
          data: { spotsLeft: { increment: ab.travelers } }
        })

        for (const red of ab.couponRedemptions) {
          await tx.couponRedemption.update({
            where: { id: red.id },
            data: { status: "FAILED" }
          })
        }
      }
    })

    // Check available date still has spots
    const availableDate = await prisma.availableDate.findUnique({
      where: { id: availableDateId },
    })

    if (!availableDate || !availableDate.isAvailable) {
      return NextResponse.json({ error: "Selected date is no longer available" }, { status: 400 })
    }

    if (availableDate.spotsLeft < travelers) {
      return NextResponse.json({
        error: `Only ${availableDate.spotsLeft} spots left for this date`
      }, { status: 400 })
    }

    // Fetch package price
    const pkg = await prisma.package.findUnique({
      where: { id: packageId },
      select: { pricePerPerson: true }
    })

    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 })
    }

    // Calculate checkout pricing breakdown server-side
    const breakdown = await calculateCheckoutPricing({
      packageId,
      userId: session.user.id,
      travelers,
      pricePerPerson: Number(pkg.pricePerPerson),
      couponCode,
      bankOfferId,
      applyWallet: !!applyWallet
    })

    // Validate checkout total (allow small 1 INR rounding diff)
    const difference = Math.abs(breakdown.grandTotal - totalAmount)
    if (difference > 1) {
      return NextResponse.json({
        error: `Pricing verification failed. Calculated: ₹${breakdown.grandTotal}, Client sent: ₹${totalAmount}`
      }, { status: 400 })
    }

    // Create booking and pending coupon redemption in a transaction
    const booking = await prisma.$transaction(async (tx) => {
      // 0. If coupon is applied, lock the coupon row and re-verify limits to prevent race conditions
      if (breakdown.couponId) {
        const lockedCoupons = await tx.$queryRaw<any[]>`
          SELECT id, "usageLimitTotal", "usageLimitPerUser", "budgetCap", "budgetSpent"
          FROM coupons
          WHERE id = ${breakdown.couponId}
          FOR UPDATE
        `
        const lockedCoupon = lockedCoupons[0]
        if (!lockedCoupon) {
          throw new Error("Coupon no longer exists")
        }

        // Re-verify global limit
        if (lockedCoupon.usageLimitTotal !== null) {
          const currentRedemptions = await tx.couponRedemption.count({
            where: { couponId: breakdown.couponId, status: { in: ["CONFIRMED", "PENDING"] } }
          })
          if (currentRedemptions >= lockedCoupon.usageLimitTotal) {
            throw new Error("Coupon usage limit reached")
          }
        }

        // Re-verify user limit
        const userRedemptions = await tx.couponRedemption.count({
          where: {
            couponId: breakdown.couponId,
            userId: session.user.id,
            status: { in: ["CONFIRMED", "PENDING"] }
          }
        })
        if (userRedemptions >= lockedCoupon.usageLimitPerUser) {
          throw new Error("You have reached your limit for this coupon")
        }

        // Re-verify budget cap
        if (lockedCoupon.budgetCap !== null) {
          if (Number(lockedCoupon.budgetSpent) >= Number(lockedCoupon.budgetCap)) {
            throw new Error("Coupon campaign budget exhausted")
          }
        }
      }

      // 1. Create the booking record
      const b = await tx.booking.create({
        data: {
          userId: session.user.id,
          packageId,
          availableDateId,
          travelers,
          totalAmount: breakdown.grandTotal,
          notes,
          status: "PENDING",
          couponDiscount: breakdown.promoDiscount,
          bankOfferDiscount: breakdown.bankOfferDiscount,
          walletApplied: breakdown.walletOffset,
          bankOfferId: breakdown.bankOfferId,
          // Reserve coupon slot inside transaction if coupon applied
          ...(breakdown.couponId ? {
            couponRedemptions: {
              create: {
                couponId: breakdown.couponId,
                userId: session.user.id,
                discountAmountApplied: breakdown.promoDiscount,
                status: "PENDING"
              }
            }
          } : {})
        }
      })

      // 2. Reserve spots
      await tx.availableDate.update({
        where: { id: availableDateId },
        data: { spotsLeft: { decrement: travelers } }
      })

      return b
    })

    return NextResponse.json({ bookingId: booking.id }, { status: 201 })
  } catch (error) {
    console.error("Booking error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth()

    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const bookings = await prisma.booking.findMany({
      where: { userId: session.user.id },
      include: {
        package: {
          select: {
            title: true,
            slug: true,
            images: true,
            destination: true,
            country: true,
            durationDays: true,
          },
        },
        availableDate: true,
        payments: true,
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json({ bookings })
  } catch (error) {
    console.error("Bookings GET error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}