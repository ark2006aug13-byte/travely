import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  const coupons = await prisma.coupon.findMany({
    include: {
      applicabilities: true,
      redemptions: true
    }
  })

  console.log("\n=== DATABASE COUPONS ===")
  for (const c of coupons) {
    console.log(`Code: ${c.code} | Status: ${c.status} | FundedBy: ${c.fundedBy}`)
    console.log(`  Discount: ${c.discountType} of ${c.discountValue} (Max Cap: ${c.maxDiscountCap})`)
    console.log(`  MinBookingValue: ${c.minBookingValue} | LimitPerUser: ${c.usageLimitPerUser}`)
    console.log(`  LimitTotal: ${c.usageLimitTotal} | BudgetCap: ${c.budgetCap} | Spent: ${c.budgetSpent}`)
    console.log(`  Redemptions count: ${c.redemptions.length}`)
    for (const r of c.redemptions) {
      console.log(`    Redemption: User ID ${r.userId} | Status: ${r.status} | Amt: ${r.discountAmountApplied}`)
    }
  }

  const bookings = await prisma.booking.findMany({
    orderBy: { createdAt: "desc" },
    take: 5
  })

  console.log("\n=== RECENT BOOKINGS ===")
  for (const b of bookings) {
    console.log(`ID: ${b.id} | Status: ${b.status} | Total: ${b.totalAmount} | CouponDiscount: ${b.couponDiscount}`)
  }
}

main()
  .finally(() => prisma.$disconnect())
