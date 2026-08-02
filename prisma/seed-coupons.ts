import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  console.log("🌱 Seeding test coupons and bank offers...")

  // 1. Find or create an admin user
  const adminUser = await prisma.user.findFirst({
    where: { role: "ADMIN" }
  })
  if (!adminUser) {
    console.error("No Admin user found. Please register or seed first.")
    return
  }

  // 2. Find a provider user
  const provider = await prisma.provider.findFirst()
  if (!provider) {
    console.error("No Provider profile found. Please register or seed a provider first.")
    return
  }

  // 3. Find some packages for applicability
  const packages = await prisma.package.findMany({
    where: { providerId: provider.id }
  })

  // 4. Create Admin Coupons
  const adminCouponsData = [
    {
      code: "WELCOME500",
      title: "Welcome Bonus",
      description: "Get flat ₹500 off on your first booking with Travely. Valid on all packages.",
      fundedBy: "ADMIN" as const,
      discountType: "FLAT" as const,
      discountValue: 500.00,
      minBookingValue: 2000.00,
      startDate: new Date("2026-01-01"),
      endDate: new Date("2027-12-31"),
      status: "ACTIVE" as const,
      createdById: adminUser.id,
      updatedById: adminUser.id
    },
    {
      code: "TRAVELY20",
      title: "Summer Getaway",
      description: "Enjoy 20% off up to ₹1,500 on any travel bookings. Stackable with bank offers.",
      fundedBy: "ADMIN" as const,
      discountType: "PERCENTAGE" as const,
      discountValue: 20.00,
      maxDiscountCap: 1500.00,
      minBookingValue: 3000.00,
      startDate: new Date("2026-01-01"),
      endDate: new Date("2027-12-31"),
      status: "ACTIVE" as const,
      stackingAllowed: true,
      createdById: adminUser.id,
      updatedById: adminUser.id
    }
  ]

  for (const c of adminCouponsData) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: {},
      create: c
    })
  }

  // 5. Create Scoped Provider Coupons
  if (packages.length > 0) {
    const pkg = packages[0]
    await prisma.coupon.upsert({
      where: { code: "LOCAL15" },
      update: {},
      create: {
        code: "LOCAL15",
        title: "Vendor Special Deal",
        description: `Get 15% off specifically on ${pkg.title}. Sponsored by ${provider.businessName}.`,
        fundedBy: "PROVIDER",
        providerId: provider.id,
        discountType: "PERCENTAGE",
        discountValue: 15.00,
        minBookingValue: 1000.00,
        startDate: new Date("2026-01-01"),
        endDate: new Date("2027-12-31"),
        status: "ACTIVE",
        createdById: adminUser.id,
        updatedById: adminUser.id,
        applicabilities: {
          create: {
            type: "LISTING",
            value: pkg.id
          }
        }
      }
    })
  }

  // 6. Create Bank Offers
  const bankOffersData = [
    {
      bankName: "SBI",
      title: "SBI Card Offer",
      discountPercent: 10.00,
      maxDiscountCap: 2000.00,
      minBookingValue: 5000.00,
      startDate: new Date("2026-01-01"),
      endDate: new Date("2027-12-31"),
      isActive: true
    },
    {
      bankName: "ICICI",
      title: "ICICI Bank Discount",
      discountPercent: 5.00,
      maxDiscountCap: 1500.00,
      minBookingValue: 3000.00,
      startDate: new Date("2026-01-01"),
      endDate: new Date("2027-12-31"),
      isActive: true
    }
  ]

  for (const bo of bankOffersData) {
    await prisma.bankOffer.upsert({
      where: { bankName: bo.bankName },
      update: {},
      create: bo
    })
  }

  // 7. Seed Settings
  await prisma.systemSetting.upsert({
    where: { key: "COMMISSION_POLICY" },
    update: {},
    create: { key: "COMMISSION_POLICY", value: "COMMISSION_ON_GROSS" }
  })

  await prisma.systemSetting.upsert({
    where: { key: "MAX_PROVIDER_DISCOUNT_PERCENT" },
    update: {},
    create: { key: "MAX_PROVIDER_DISCOUNT_PERCENT", value: "50" }
  })

  console.log("✓ Seeding finished successfully!")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
