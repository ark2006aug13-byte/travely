import { PrismaClient, CouponFundedBy, CouponStatus, DiscountType } from "@prisma/client"

export async function seedCoupons(prisma: PrismaClient) {
  console.log("🌱 Seeding coupons, bank offers, and system settings...")

  // 1. Find admin user
  const adminUser = await prisma.user.findFirst({
    where: { role: "ADMIN" },
  })
  if (!adminUser) {
    console.warn("⚠️ No Admin user found. Skipping coupon seed until admin exists.")
    return
  }

  // 2. Find a verified provider (or any provider)
  const provider =
    (await prisma.provider.findFirst({ where: { status: "VERIFIED" } })) ??
    (await prisma.provider.findFirst())

  const now = new Date()
  const startDate = new Date("2026-01-01T00:00:00.000Z")
  // Ensure endDate is always safely in the future (at least +365 days from now)
  const endDate = new Date(Math.max(new Date("2027-12-31T23:59:59.000Z").getTime(), now.getTime() + 365 * 24 * 60 * 60 * 1000))

  // 3. Admin & Flash Sale Coupons
  const adminCouponsData = [
    {
      code: "WELCOME500",
      title: "Welcome Bonus",
      description: "Get flat ₹500 off on your booking with Travely. Valid on all packages.",
      fundedBy: CouponFundedBy.ADMIN,
      discountType: DiscountType.FLAT,
      discountValue: 500.0,
      maxDiscountCap: null,
      minBookingValue: 2000.0,
      startDate,
      endDate,
      usageLimitPerUser: 3,
      allowedPaymentMethods: ["CARD", "UPI", "WALLET", "NETBANKING"],
      status: CouponStatus.ACTIVE,
      stackingAllowed: true,
      priority: 10,
    },
    {
      code: "TRAVELY20",
      title: "Summer Getaway",
      description: "Enjoy 20% off up to ₹1,500 on any travel bookings. Stackable with bank offers.",
      fundedBy: CouponFundedBy.ADMIN,
      discountType: DiscountType.PERCENTAGE,
      discountValue: 20.0,
      maxDiscountCap: 1500.0,
      minBookingValue: 3000.0,
      startDate,
      endDate,
      usageLimitPerUser: 3,
      allowedPaymentMethods: ["CARD", "UPI", "WALLET", "NETBANKING"],
      status: CouponStatus.ACTIVE,
      stackingAllowed: true,
      priority: 20,
    },
    {
      code: "MONSOON25",
      title: "Monsoon Flash Sale",
      description: "Flat 25% OFF (up to ₹5,000) on Himachal, Kerala & seasonal getaways.",
      fundedBy: CouponFundedBy.ADMIN,
      discountType: DiscountType.PERCENTAGE,
      discountValue: 25.0,
      maxDiscountCap: 5000.0,
      minBookingValue: 5000.0,
      startDate,
      endDate,
      usageLimitPerUser: 5,
      allowedPaymentMethods: ["CARD", "UPI", "WALLET", "NETBANKING"],
      status: CouponStatus.ACTIVE,
      stackingAllowed: false,
      priority: 30,
    },
    {
      code: "WEEKEND15",
      title: "Weekend Escape Drop",
      description: "Extra ₹1,500 OFF on 2D/3D short escapes including Rishikesh, Neemrana & Jaipur.",
      fundedBy: CouponFundedBy.ADMIN,
      discountType: DiscountType.FLAT,
      discountValue: 1500.0,
      maxDiscountCap: null,
      minBookingValue: 3000.0,
      startDate,
      endDate,
      usageLimitPerUser: 5,
      allowedPaymentMethods: ["CARD", "UPI", "WALLET", "NETBANKING"],
      status: CouponStatus.ACTIVE,
      stackingAllowed: false,
      priority: 25,
    },
    {
      code: "ISLAND30",
      title: "Bali & Maldives Limited Offer",
      description: "Up to 30% OFF (capped at ₹10,000) on island escapes & luxury retreats.",
      fundedBy: CouponFundedBy.ADMIN,
      discountType: DiscountType.PERCENTAGE,
      discountValue: 30.0,
      maxDiscountCap: 10000.0,
      minBookingValue: 15000.0,
      startDate,
      endDate,
      usageLimitPerUser: 5,
      allowedPaymentMethods: ["CARD", "UPI", "WALLET", "NETBANKING"],
      status: CouponStatus.ACTIVE,
      stackingAllowed: false,
      priority: 35,
    },
    {
      code: "DIWALI25",
      title: "Festive Mountain Special",
      description: "Save 25% (up to ₹5,000) on Manali, Kashmir & Uttarakhand mountain packages.",
      fundedBy: CouponFundedBy.ADMIN,
      discountType: DiscountType.PERCENTAGE,
      discountValue: 25.0,
      maxDiscountCap: 5000.0,
      minBookingValue: 5000.0,
      startDate,
      endDate,
      usageLimitPerUser: 5,
      allowedPaymentMethods: ["CARD", "UPI", "WALLET", "NETBANKING"],
      status: CouponStatus.ACTIVE,
      stackingAllowed: false,
      priority: 30,
    },
  ]

  for (const c of adminCouponsData) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: {
        title: c.title,
        description: c.description,
        discountType: c.discountType,
        discountValue: c.discountValue,
        maxDiscountCap: c.maxDiscountCap,
        minBookingValue: c.minBookingValue,
        endDate: c.endDate,
        usageLimitPerUser: c.usageLimitPerUser,
        allowedPaymentMethods: c.allowedPaymentMethods,
        status: CouponStatus.ACTIVE,
        stackingAllowed: c.stackingAllowed,
        priority: c.priority,
        updatedById: adminUser.id,
      },
      create: {
        ...c,
        createdById: adminUser.id,
        updatedById: adminUser.id,
      },
    })
  }

  // 4. Scoped Provider Coupon (LOCAL15)
  if (provider) {
    const providerPackages = await prisma.package.findMany({
      where: { providerId: provider.id, isActive: true, deletedAt: null },
      orderBy: { createdAt: "asc" },
    })

    if (providerPackages.length > 0) {
      const pkg = providerPackages[0]
      const existingLocal = await prisma.coupon.findUnique({
        where: { code: "LOCAL15" },
        include: { applicabilities: true },
      })

      if (!existingLocal) {
        await prisma.coupon.create({
          data: {
            code: "LOCAL15",
            title: "Vendor Special Deal",
            description: `Get 15% off specifically on ${pkg.title}. Sponsored by ${provider.businessName}.`,
            fundedBy: CouponFundedBy.PROVIDER,
            providerId: provider.id,
            discountType: DiscountType.PERCENTAGE,
            discountValue: 15.0,
            minBookingValue: 1000.0,
            startDate,
            endDate,
            usageLimitPerUser: 3,
            allowedPaymentMethods: ["CARD", "UPI", "WALLET", "NETBANKING"],
            status: CouponStatus.ACTIVE,
            createdById: adminUser.id,
            updatedById: adminUser.id,
            applicabilities: {
              create: {
                type: "LISTING",
                value: pkg.id,
              },
            },
          },
        })
      } else {
        await prisma.coupon.update({
          where: { id: existingLocal.id },
          data: {
            status: CouponStatus.ACTIVE,
            endDate,
            updatedById: adminUser.id,
          },
        })
      }
    }
  }

  // 5. Bank Offers
  const bankOffersData = [
    {
      bankName: "SBI",
      title: "SBI Card Offer",
      discountPercent: 10.0,
      maxDiscountCap: 2000.0,
      minBookingValue: 5000.0,
      startDate,
      endDate,
      isActive: true,
    },
    {
      bankName: "ICICI",
      title: "ICICI Bank Discount",
      discountPercent: 5.0,
      maxDiscountCap: 1500.0,
      minBookingValue: 3000.0,
      startDate,
      endDate,
      isActive: true,
    },
    {
      bankName: "HDFC",
      title: "HDFC SmartEMI Instant Off",
      discountPercent: 10.0,
      maxDiscountCap: 2500.0,
      minBookingValue: 8000.0,
      startDate,
      endDate,
      isActive: true,
    },
  ]

  for (const bo of bankOffersData) {
    await prisma.bankOffer.upsert({
      where: { bankName: bo.bankName },
      update: {
        endDate: bo.endDate,
        isActive: true,
      },
      create: bo,
    })
  }

  // 6. System Settings
  await prisma.systemSetting.upsert({
    where: { key: "COMMISSION_POLICY" },
    update: {},
    create: { key: "COMMISSION_POLICY", value: "COMMISSION_ON_GROSS" },
  })

  await prisma.systemSetting.upsert({
    where: { key: "MAX_PROVIDER_DISCOUNT_PERCENT" },
    update: {},
    create: { key: "MAX_PROVIDER_DISCOUNT_PERCENT", value: "50" },
  })

  console.log("✅ Coupons, bank offers, and system settings seeded!")
}

if (require.main === module) {
  const prisma = new PrismaClient()
  seedCoupons(prisma)
    .catch((e) => {
      console.error(e)
      process.exit(1)
    })
    .finally(async () => {
      await prisma.$disconnect()
    })
}
