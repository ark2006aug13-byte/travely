import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { calculateCheckoutPricing } from "@/lib/discounts"
import { readJson } from "@/lib/http"
import { z } from "zod"

const travelerSchema = z.object({
  fullName: z.string().trim().min(1, "Traveler full name is required").max(100),
  age: z.coerce.number().int().min(0).max(120).optional().nullable(),
  gender: z.string().trim().max(32).optional().nullable(),
  idType: z.string().trim().max(32).optional().nullable(),
  idNumber: z.string().trim().max(64).optional().nullable(),
})

const createBookingSchema = z.object({
  packageId: z.string().trim().min(1),
  availableDateId: z.string().trim().min(1),
  customDate: z.string().trim().optional().nullable(),
  travelers: z.number().int().min(1).max(50),
  planType: z.enum(["full", "lock999"]).optional().default("full"),
  notes: z.string().trim().max(2000).optional().nullable(),
  totalAmount: z.number().finite().min(0).optional(),
  couponCode: z.string().trim().max(40).optional().nullable(),
  bankOfferId: z.string().trim().max(128).optional().nullable(),
  applyWallet: z.boolean().optional().default(false),
  travelersManifest: z.array(travelerSchema).max(50).optional(),
})

class BookingError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = createBookingSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Missing or invalid required fields" },
        { status: 400 }
      )
    }

    const {
      packageId,
      availableDateId,
      customDate,
      travelers: validTravelers,
      planType,
      notes,
      totalAmount,
      couponCode,
      bankOfferId,
      applyWallet,
      travelersManifest,
    } = parsed.data

    const startOfToday = new Date()
    startOfToday.setUTCHours(0, 0, 0, 0)

    let customDateObj: Date | null = null
    if (customDate) {
      const d = new Date(customDate)
      if (Number.isNaN(d.getTime()) || d < startOfToday) {
        return NextResponse.json({ error: "Invalid custom departure date" }, { status: 400 })
      }
      customDateObj = d
    }

    // Clean up any abandoned PENDING bookings for this user (refunding debited wallet if applicable)
    await prisma.$transaction(async (tx) => {
      const abandonedBookings = await tx.booking.findMany({
        where: {
          userId: session.user.id,
          status: "PENDING",
        },
        include: {
          couponRedemptions: true,
        },
      })

      for (const ab of abandonedBookings) {
        const cancelled = await tx.booking.updateMany({
          where: { id: ab.id, status: "PENDING" },
          data: { status: "CANCELLED" },
        })
        if (cancelled.count !== 1) continue

        await tx.payment.updateMany({
          where: { bookingId: ab.id, status: "PENDING" },
          data: { status: "FAILED" },
        })

        await tx.availableDate.update({
          where: { id: ab.availableDateId },
          data: { spotsLeft: { increment: ab.travelers }, isAvailable: true },
        })

        for (const red of ab.couponRedemptions) {
          await tx.couponRedemption.update({
            where: { id: red.id },
            data: { status: "FAILED" },
          })
        }

        if (ab.walletDebited && Number(ab.walletApplied) > 0) {
          const refundAmt = Number(ab.walletApplied)
          const wallet = await tx.wallet.upsert({
            where: { userId: session.user.id },
            update: { balance: { increment: refundAmt } },
            create: { userId: session.user.id, balance: refundAmt, currency: "INR" },
          })
          await tx.walletTransaction.create({
            data: {
              walletId: wallet.id,
              type: "CREDIT",
              amount: refundAmt,
              source: "REFUND",
              bookingId: ab.id,
            },
          })
        }
      }
    })

    // Fetch package and verify moderation, provider verification, and availability
    const pkg = await prisma.package.findFirst({
      where: {
        id: packageId,
        isActive: true,
        deletedAt: null,
        moderationStatus: "APPROVED",
        provider: { status: "VERIFIED" },
      },
      select: {
        id: true,
        pricePerPerson: true,
        country: true,
        maxTravelers: true,
        durationDays: true,
      },
    })

    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 })
    }

    if (validTravelers > pkg.maxTravelers) {
      return NextResponse.json(
        { error: `Maximum ${pkg.maxTravelers} travelers allowed per booking` },
        { status: 400 }
      )
    }

    let resolvedAvailableDateId = availableDateId
    let resolvedDepartureStart: Date

    if (availableDateId === "flexible") {
      if (!customDateObj) {
        return NextResponse.json(
          { error: "Preferred departure date is required for flexible bookings" },
          { status: 400 }
        )
      }
      const existingFlexibleBatch = await prisma.availableDate.findFirst({
        where: {
          packageId: pkg.id,
          isAvailable: true,
          startDate: { gte: startOfToday },
          spotsLeft: { gte: validTravelers },
        },
        orderBy: { startDate: "asc" },
      })
      if (existingFlexibleBatch) {
        resolvedAvailableDateId = existingFlexibleBatch.id
      }
      resolvedDepartureStart = customDateObj
    } else {
      const availableDate = await prisma.availableDate.findUnique({
        where: { id: availableDateId },
      })

      if (!availableDate || availableDate.packageId !== pkg.id) {
        return NextResponse.json(
          { error: "Selected date does not belong to this package" },
          { status: 400 }
        )
      }

      if (!availableDate.isAvailable || availableDate.startDate < startOfToday) {
        return NextResponse.json({ error: "Selected date is no longer available" }, { status: 400 })
      }

      if (availableDate.spotsLeft < validTravelers) {
        return NextResponse.json(
          { error: `Only ${availableDate.spotsLeft} spots left for this date` },
          { status: 400 }
        )
      }
      resolvedDepartureStart = customDateObj ?? availableDate.startDate
    }

    const breakdown = await calculateCheckoutPricing({
      packageId: pkg.id,
      userId: session.user.id,
      travelers: validTravelers,
      pricePerPerson: Number(pkg.pricePerPerson),
      couponCode: couponCode || undefined,
      bankOfferId: bankOfferId || undefined,
      applyWallet: Boolean(applyWallet),
      planType,
      includeTaxes: true,
      country: pkg.country,
      departureStartDate: resolvedDepartureStart,
    })

    if (couponCode && couponCode.trim().length > 0 && breakdown.couponError) {
      return NextResponse.json({ error: breakdown.couponError }, { status: 400 })
    }
    if (bankOfferId && bankOfferId.trim().length > 0 && breakdown.bankOfferError) {
      return NextResponse.json({ error: breakdown.bankOfferError }, { status: 400 })
    }

    if (typeof totalAmount === "number") {
      const difference = Math.abs(breakdown.grandTotal - totalAmount)
      if (difference > 1) {
        return NextResponse.json(
          {
            error: `Pricing verification failed. Calculated: ₹${breakdown.grandTotal}, Client sent: ₹${totalAmount}`,
          },
          { status: 400 }
        )
      }
    }

    const booking = await prisma.$transaction(async (tx) => {
      // 1. Reserve spots atomically with packageId match (creating flexible batch if package had none)
      let targetDateId = resolvedAvailableDateId
      if (targetDateId === "flexible" && customDateObj) {
        const endDate = new Date(
          customDateObj.getTime() + Math.max(1, pkg.durationDays || 1) * 24 * 60 * 60 * 1000
        )
        const createdBatch = await tx.availableDate.create({
          data: {
            packageId: pkg.id,
            startDate: customDateObj,
            endDate,
            spotsLeft: pkg.maxTravelers,
            isAvailable: true,
          },
        })
        targetDateId = createdBatch.id
      }

      const spotReservation = await tx.availableDate.updateMany({
        where: {
          id: targetDateId,
          packageId: pkg.id,
          isAvailable: true,
          spotsLeft: { gte: validTravelers },
        },
        data: { spotsLeft: { decrement: validTravelers } },
      })

      if (spotReservation.count === 0) {
        throw new BookingError("Selected date no longer has enough available spots", 409)
      }

      const refreshedDate = await tx.availableDate.findUnique({
        where: { id: targetDateId },
        select: { spotsLeft: true },
      })
      if (refreshedDate && refreshedDate.spotsLeft <= 0) {
        await tx.availableDate.update({
          where: { id: targetDateId },
          data: { isAvailable: false },
        })
      }

      // 2. Atomically debit wallet balance inside transaction if wallet applied
      let walletIdToRecord: string | null = null
      if (breakdown.walletOffset > 0) {
        const walletDebit = await tx.wallet.updateMany({
          where: {
            userId: session.user.id,
            balance: { gte: breakdown.walletOffset },
          },
          data: {
            balance: { decrement: breakdown.walletOffset },
          },
        })
        if (walletDebit.count === 0) {
          throw new BookingError("Insufficient wallet balance", 400)
        }
        const wallet = await tx.wallet.findUnique({
          where: { userId: session.user.id },
          select: { id: true },
        })
        walletIdToRecord = wallet?.id ?? null
      }

      // 3. Lock coupon row & re-verify limits/firstBookingOnly/budget inside transaction
      if (breakdown.couponId) {
        interface LockedCouponRow {
          id: string
          usageLimitTotal: number | null
          usageLimitPerUser: number
          firstBookingOnly: boolean
          budgetCap: unknown
          budgetSpent: unknown
        }
        const lockedCoupons = await tx.$queryRaw<LockedCouponRow[]>`
          SELECT id, "usageLimitTotal", "usageLimitPerUser", "firstBookingOnly", "budgetCap", "budgetSpent"
          FROM coupons
          WHERE id = ${breakdown.couponId}
          FOR UPDATE
        `
        const lockedCoupon = lockedCoupons[0]
        if (!lockedCoupon) {
          throw new BookingError("Coupon no longer exists", 400)
        }

        if (lockedCoupon.firstBookingOnly) {
          const previousBookings = await tx.booking.count({
            where: {
              userId: session.user.id,
              status: { in: ["CONFIRMED", "COMPLETED", "PENDING"] },
            },
          })
          if (previousBookings > 0) {
            throw new BookingError("Coupon is only applicable for first-time bookings", 400)
          }
        }

        if (lockedCoupon.usageLimitTotal !== null) {
          const currentRedemptions = await tx.couponRedemption.count({
            where: { couponId: breakdown.couponId, status: { in: ["CONFIRMED", "PENDING"] } },
          })
          if (currentRedemptions >= lockedCoupon.usageLimitTotal) {
            throw new BookingError("Coupon usage limit reached", 400)
          }
        }

        const userRedemptions = await tx.couponRedemption.count({
          where: {
            couponId: breakdown.couponId,
            userId: session.user.id,
            status: { in: ["CONFIRMED", "PENDING"] },
          },
        })
        if (userRedemptions >= lockedCoupon.usageLimitPerUser) {
          throw new BookingError("You have reached your limit for this coupon", 400)
        }

        if (lockedCoupon.budgetCap !== null) {
          const reservedAgg = await tx.couponRedemption.aggregate({
            where: {
              couponId: breakdown.couponId,
              status: { in: ["PENDING", "CONFIRMED"] },
            },
            _sum: {
              discountAmountApplied: true,
            },
          })
          const reservedOrSpent = Math.max(
            Number(lockedCoupon.budgetSpent),
            Number(reservedAgg._sum.discountAmountApplied ?? 0)
          )
          if (reservedOrSpent + breakdown.promoDiscount > Number(lockedCoupon.budgetCap)) {
            throw new BookingError("Coupon campaign budget exhausted", 400)
          }
        }
      }

      // 4. Create booking + travelers + pending coupon redemption
      const b = await tx.booking.create({
        data: {
          userId: session.user.id,
          packageId: pkg.id,
          availableDateId: targetDateId,
          travelers: validTravelers,
          totalAmount: breakdown.grandTotal,
          planType: breakdown.planType,
          depositAmount: breakdown.depositAmount,
          balanceDue: breakdown.balanceDue,
          balanceDueDate: breakdown.balanceDueDate ? new Date(breakdown.balanceDueDate) : null,
          customDate: customDateObj,
          gstAmount: breakdown.gstAmount,
          tcsAmount: breakdown.tcsAmount,
          walletApplied: breakdown.walletOffset,
          walletDebited: breakdown.walletOffset > 0,
          couponDiscount: breakdown.promoDiscount,
          bankOfferDiscount: breakdown.bankOfferDiscount,
          bankOfferId: breakdown.bankOfferId ?? null,
          notes: notes ?? null,
          status: "PENDING",
          ...(breakdown.couponId
            ? {
                couponRedemptions: {
                  create: {
                    couponId: breakdown.couponId,
                    userId: session.user.id,
                    discountAmountApplied: breakdown.promoDiscount,
                    status: "PENDING",
                  },
                },
              }
            : {}),
          ...(travelersManifest && travelersManifest.length > 0
            ? {
                bookingTravelers: {
                  create: travelersManifest.map((t) => ({
                    fullName: t.fullName,
                    age: t.age ?? null,
                    gender: t.gender ?? null,
                    idType: t.idType ?? null,
                    idNumber: t.idNumber ?? null,
                  })),
                },
              }
            : {}),
        },
      })

      // 5. Record wallet debit transaction linked to booking
      if (walletIdToRecord && breakdown.walletOffset > 0) {
        await tx.walletTransaction.create({
          data: {
            walletId: walletIdToRecord,
            type: "DEBIT",
            amount: breakdown.walletOffset,
            source: "BOOKING_REDEMPTION",
            bookingId: b.id,
          },
        })
      }

      return b
    })

    return NextResponse.json(
      { bookingId: booking.id, payableNow: breakdown.payableNow },
      { status: 201 }
    )
  } catch (error: unknown) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json({ error: "Duplicate booking conflict" }, { status: 409 })
    }
    console.error("Booking error:", error)
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 })
  }
}

export async function GET() {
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
        bookingTravelers: true,
      },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json({ bookings })
  } catch (error) {
    console.error("Bookings GET error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
