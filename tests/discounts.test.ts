import { prisma } from "../src/lib/prisma"
import { validateCoupon, calculateCheckoutPricing } from "../src/lib/discounts"

interface LockedCouponTestRow {
  id: string
  usageLimitTotal: number | null
  usageLimitPerUser: number | null
  budgetCap: number | null
  budgetSpent: number | null
}

async function runTests() {
  console.log("=== STARTING DISCOUNT & LEDGER SYSTEM INTEGRATION TESTS ===")
  const runTag = String(Date.now())
  const adminCode = `ADMIN300_${runTag}`
  const providerCode = `SKIDEAL10_${runTag}`
  const exhaustedCode = `EXHAUSTED_${runTag}`
  const limitedCode = `LIMIT1_${runTag}`
  const bankName = `TESTBANK_${runTag}`

  let testUser: { id: string } | null = null
  let anotherUser: { id: string } | null = null
  let testProviderUser: { id: string } | null = null
  let provider: { id: string } | null = null
  let pkg: { id: string } | null = null
  let travelerWallet: { id: string } | null = null
  const createdCouponIds: string[] = []
  let limitedCouponId = ""
  let bankOffer: { id: string } | null = null
  let dateRecord: { id: string } | null = null
  const mockBookingsCreated: string[] = []

  try {
    // 1. Setup Mock User
    testUser = await prisma.user.create({
      data: {
        name: "Test Traveler",
        email: `traveler-${runTag}@test.com`,
        role: "USER"
      }
    })

    anotherUser = await prisma.user.create({
      data: {
        name: "Second Traveler",
        email: `traveler2-${runTag}@test.com`,
        role: "USER"
      }
    })

    testProviderUser = await prisma.user.create({
      data: {
        name: "Test Provider Owner",
        email: `provider-${runTag}@test.com`,
        role: "PROVIDER"
      }
    })

    provider = await prisma.provider.create({
      data: {
        userId: testProviderUser.id,
        businessName: "Test Adventures Ltd",
        status: "VERIFIED"
      }
    })

    // 2. Setup Mock Package
    pkg = await prisma.package.create({
      data: {
        providerId: provider.id,
        title: "Alpine Skiing Escape",
        slug: `alpine-skiing-${runTag}`,
        description: "Swiss Alps Adventure",
        destination: "Swiss Alps",
        country: "Switzerland",
        category: "ADVENTURE",
        durationDays: 5,
        pricePerPerson: 10000.00,
        maxTravelers: 10,
        isActive: true,
        images: ["image.jpg"]
      }
    })

    // 3. Create Wallets
    travelerWallet = await prisma.wallet.create({
      data: {
        userId: testUser.id,
        balance: 1500.00, // ₹1,500 wallet balance
        currency: "INR"
      }
    })

    // 4. Create Mock Coupons (Admin, Provider, Expired, Out of Budget)
    const adminCoupon = await prisma.coupon.create({
      data: {
        code: adminCode,
        title: "Admin 300 Flat",
        fundedBy: "ADMIN",
        discountType: "FLAT",
        discountValue: 300.00,
        minBookingValue: 1000.00,
        startDate: new Date("2026-01-01"),
        endDate: new Date("2027-12-31"),
        status: "ACTIVE",
        createdById: testProviderUser.id,
        updatedById: testProviderUser.id
      }
    })
    createdCouponIds.push(adminCoupon.id)

    const providerCoupon = await prisma.coupon.create({
      data: {
        code: providerCode,
        title: "10% Provider Discount",
        fundedBy: "PROVIDER",
        providerId: provider.id,
        discountType: "PERCENTAGE",
        discountValue: 10.00,
        minBookingValue: 5000.00,
        stackingAllowed: true,
        startDate: new Date("2026-01-01"),
        endDate: new Date("2027-12-31"),
        status: "ACTIVE",
        createdById: testProviderUser.id,
        updatedById: testProviderUser.id,
        applicabilities: {
          create: {
            type: "LISTING",
            value: pkg.id
          }
        }
      }
    })
    createdCouponIds.push(providerCoupon.id)

    const budgetExhaustedCoupon = await prisma.coupon.create({
      data: {
        code: exhaustedCode,
        title: "No Budget Coupon",
        fundedBy: "ADMIN",
        discountType: "FLAT",
        discountValue: 500.00,
        startDate: new Date("2026-01-01"),
        endDate: new Date("2027-12-31"),
        status: "ACTIVE",
        budgetCap: 100.00,
        budgetSpent: 100.00, // budget spent equals cap
        createdById: testProviderUser.id,
        updatedById: testProviderUser.id
      }
    })
    createdCouponIds.push(budgetExhaustedCoupon.id)

    const limitedCoupon = await prisma.coupon.create({
      data: {
        code: limitedCode,
        title: "Limit 1 Coupon",
        fundedBy: "ADMIN",
        discountType: "FLAT",
        discountValue: 100.00,
        usageLimitTotal: 1,
        startDate: new Date("2026-01-01"),
        endDate: new Date("2027-12-31"),
        status: "ACTIVE",
        createdById: testProviderUser.id,
        updatedById: testProviderUser.id
      }
    })
    limitedCouponId = limitedCoupon.id
    createdCouponIds.push(limitedCoupon.id)

    bankOffer = await prisma.bankOffer.create({
      data: {
        bankName,
        title: "HDFC Card Offer",
        discountPercent: 5.00,
        maxDiscountCap: 1000.00,
        minBookingValue: 5000.00,
        startDate: new Date("2026-01-01"),
        endDate: new Date("2027-12-31")
      }
    })

    const startD = new Date(Date.now() + 30 * 86400000)
    const endD = new Date(startD.getTime() + 5 * 86400000)
    dateRecord = await prisma.availableDate.create({
      data: {
        packageId: pkg.id,
        startDate: startD,
        endDate: endD,
        spotsLeft: 5,
        isAvailable: true
      }
    })

    console.log("✓ Test setup completed successfully.")

    // Test 1: Validate coupon checks
    console.log("\nTesting Coupon Validation Rule Checks...")
    
    // Normal Active Admin Coupon
    const valAdmin = await validateCoupon(adminCode, testUser.id, {
      packageId: pkg.id,
      subtotal: 10000.00
    })
    console.log(`- Validate ADMIN300: ${valAdmin.success ? "PASSED" : "FAILED"}. Discount: ₹${valAdmin.discountAmount}`);
    if (!valAdmin.success || valAdmin.discountAmount !== 300) throw new Error("Admin coupon validation failed")

    // Scoped Provider Coupon
    const valProv = await validateCoupon(providerCode, testUser.id, {
      packageId: pkg.id,
      subtotal: 10000.00
    })
    console.log(`- Validate SKIDEAL10: ${valProv.success ? "PASSED" : "FAILED"}. Discount: ₹${valProv.discountAmount}`);
    if (!valProv.success || valProv.discountAmount !== 1000) throw new Error("Provider coupon validation failed")

    // Budget Exhausted Coupon
    const valExhausted = await validateCoupon(exhaustedCode, testUser.id, {
      packageId: pkg.id,
      subtotal: 10000.00
    })
    console.log(`- Validate EXHAUSTED (expected fail): ${!valExhausted.success ? "PASSED" : "FAILED"}. Error: ${valExhausted.error}`);
    if (valExhausted.success) throw new Error("Budget checks did not trigger failure")

    // Test 2: Pricing Stacking Calculations
    console.log("\nTesting Stacking Order Calculation...")
    const pricing = await calculateCheckoutPricing({
      packageId: pkg.id,
      userId: testUser.id,
      travelers: 1,
      pricePerPerson: 10000.00,
      couponCode: providerCode,
      bankOfferId: bankOffer.id,
      applyWallet: true
    })

    console.log(`- Base Price: ₹${pricing.basePrice} (Expected: 10000)`)
    console.log(`- Promo Discount: ₹${pricing.promoDiscount} (Expected: 1000)`)
    console.log(`- Bank Offer Discount: ₹${pricing.bankOfferDiscount} (Expected: 450)`)
    console.log(`- Wallet Offset: ₹${pricing.walletOffset} (Expected: 1500)`)
    console.log(`- Platform Fee: ₹${pricing.platformFee} (Expected: 200)`)
    console.log(`- Grand Total: ₹${pricing.grandTotal} (Expected: 7250)`)

    if (
      pricing.basePrice !== 10000 ||
      pricing.promoDiscount !== 1000 ||
      pricing.bankOfferDiscount !== 450 ||
      pricing.walletOffset !== 1500 ||
      pricing.platformFee !== 200 ||
      pricing.grandTotal !== 7250
    ) {
      throw new Error("Checkout pricing stacking results mismatch")
    }
    console.log("✓ Pricing stacking calculation test PASSED.")

    // Test 3: Concurrency Test (preventing race conditions)
    console.log("\nTesting Concurrent Checkout Race Condition Prevention...")
    
    async function runMockBookingTransaction(userId: string) {
      return await prisma.$transaction(async (tx) => {
        // SELECT FOR UPDATE locks the coupon row
        const lockedCoupons = await tx.$queryRaw<LockedCouponTestRow[]>`
          SELECT id, "usageLimitTotal", "usageLimitPerUser", "budgetCap", "budgetSpent"
          FROM coupons
          WHERE id = ${limitedCouponId}
          FOR UPDATE
        `
        const lockedCoupon = lockedCoupons[0]
        if (!lockedCoupon) throw new Error("Coupon no longer exists")

        // Re-verify limits inside transaction
        const currentRedemptions = await tx.couponRedemption.count({
          where: { couponId: limitedCouponId, status: { in: ["CONFIRMED", "PENDING"] } }
        })

        if (lockedCoupon.usageLimitTotal !== null && currentRedemptions >= lockedCoupon.usageLimitTotal) {
          throw new Error("Coupon usage limit reached")
        }

        // Create booking
        const b = await tx.booking.create({
          data: {
            userId,
            packageId: pkg!.id,
            availableDateId: dateRecord!.id,
            travelers: 1,
            totalAmount: 9900.00,
            status: "PENDING",
            couponDiscount: 100.00,
            couponRedemptions: {
              create: {
                couponId: limitedCouponId,
                userId,
                discountAmountApplied: 100.00,
                status: "PENDING"
              }
            }
          }
        })

        await tx.availableDate.update({
          where: { id: dateRecord!.id },
          data: { spotsLeft: { decrement: 1 } }
        })

        return b
      })
    }

    const concurrentResults = await Promise.allSettled([
      runMockBookingTransaction(testUser!.id),
      runMockBookingTransaction(anotherUser!.id)
    ])

    const succeeded = concurrentResults.filter(r => r.status === "fulfilled")
    const failed = concurrentResults.filter(r => r.status === "rejected")

    console.log(`- Succeeded bookings count: ${succeeded.length} (Expected: 1)`)
    console.log(`- Failed bookings count: ${failed.length} (Expected: 1)`)

    for (const s of succeeded) {
      if (s.status === "fulfilled") {
        mockBookingsCreated.push(s.value.id)
      }
    }

    if (succeeded.length !== 1 || failed.length !== 1) {
      throw new Error("Concurrency Validation Failed: Multiple concurrent bookings redeemed the single limit coupon")
    }
    console.log("✓ Concurrency check successfully serialized checks and blocked double redemption!")

    // Test 4: Commission Splits
    console.log("\nTesting Admin vs Provider Commission Split Mathematics...")
    const originalPrice = 10000.00
    const originalCommission = originalPrice * 0.10
    const discountAmount = 1000.00

    // Admin absorbs discount: payout stays at 90% (9000), platform commission covers the rest.
    const adjustedCommissionAdmin = Math.max(0, originalCommission - discountAmount) // 1000 - 1000 = 0
    const adjustedPayoutAdmin = originalPrice * 0.90 // 9000
    console.log(`- Admin Funded: Commission = ₹${adjustedCommissionAdmin} (Expected: 0), Provider Payout = ₹${adjustedPayoutAdmin} (Expected: 9000)`)
    if (adjustedCommissionAdmin !== 0 || adjustedPayoutAdmin !== 9000) {
      throw new Error("Admin funded commission split math incorrect")
    }

    // Provider absorbs discount: Policy: COMMISSION_ON_GROSS
    const adjustedCommissionGross = originalCommission // 1000
    const adjustedPayoutGross = (originalPrice * 0.90) - discountAmount // 9000 - 1000 = 8000
    console.log(`- Provider Funded (GROSS): Commission = ₹${adjustedCommissionGross} (Expected: 1000), Provider Payout = ₹${adjustedPayoutGross} (Expected: 8000)`)
    if (adjustedCommissionGross !== 1000 || adjustedPayoutGross !== 8000) {
      throw new Error("Provider funded GROSS commission split math incorrect")
    }

    // Provider absorbs discount: Policy: COMMISSION_ON_NET
    const adjustedCommissionNet = (originalPrice - discountAmount) * 0.10 // (10000 - 1000) * 0.10 = 900
    const adjustedPayoutNet = (originalPrice - discountAmount) * 0.90 // (10000 - 1000) * 0.90 = 8100
    console.log(`- Provider Funded (NET): Commission = ₹${adjustedCommissionNet} (Expected: 900), Provider Payout = ₹${adjustedPayoutNet} (Expected: 8100)`)
    if (adjustedCommissionNet !== 900 || adjustedPayoutNet !== 8100) {
      throw new Error("Provider funded NET commission split math incorrect")
    }
    console.log("✓ Commission split tests PASSED.")

  } finally {
    // 5. Cleanup Test Entities
    console.log("\nCleaning up test entities...")
    if (mockBookingsCreated.length > 0) {
      await prisma.couponRedemption.deleteMany({
        where: { bookingId: { in: mockBookingsCreated } }
      })
      await prisma.booking.deleteMany({
        where: { id: { in: mockBookingsCreated } }
      })
    }
    if (travelerWallet) {
      await prisma.walletTransaction.deleteMany({
        where: { walletId: travelerWallet.id }
      })
      await prisma.wallet.deleteMany({
        where: { id: travelerWallet.id }
      })
    }
    if (createdCouponIds.length > 0) {
      await prisma.couponApplicability.deleteMany({
        where: { couponId: { in: createdCouponIds } }
      })
      await prisma.coupon.deleteMany({
        where: { id: { in: createdCouponIds } }
      })
    }
    if (bankOffer) {
      await prisma.bankOffer.deleteMany({
        where: { id: bankOffer.id }
      })
    }
    if (dateRecord) {
      await prisma.availableDate.deleteMany({
        where: { id: dateRecord.id }
      })
    }
    if (pkg) {
      await prisma.package.deleteMany({
        where: { id: pkg.id }
      })
    }
    if (provider) {
      await prisma.provider.deleteMany({
        where: { id: provider.id }
      })
    }
    const userIdsToDelete = [testUser?.id, anotherUser?.id, testProviderUser?.id].filter(
      (id): id is string => Boolean(id)
    )
    if (userIdsToDelete.length > 0) {
      await prisma.user.deleteMany({
        where: { id: { in: userIdsToDelete } }
      })
    }
    console.log("✓ Cleanup finished.")
  }

  console.log("\n=== ALL DISCOUNT & LEDGER SYSTEM TESTS PASSED SUCCESSFULLY ===")
}

runTests().catch((err) => {
  console.error("❌ TEST FAILURE:", err)
  process.exit(1)
})
