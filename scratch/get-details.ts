import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  const coupons = await prisma.coupon.findMany({
    include: {
      applicabilities: true,
      provider: true
    }
  })

  console.log("\n=== SEEDED TEST COUPONS ===")
  for (const c of coupons) {
    console.log(`- Code: ${c.code}`)
    console.log(`  Title: ${c.title}`)
    console.log(`  Discount: ${c.discountType === "PERCENTAGE" ? `${c.discountValue}%` : `₹${c.discountValue}`}`)
    console.log(`  Funded By: ${c.fundedBy}`)
    if (c.provider) {
      console.log(`  Provider Name: ${c.provider.businessName}`)
    }
    if (c.applicabilities.length > 0) {
      for (const app of c.applicabilities) {
        if (app.type === "LISTING") {
          const pkg = await prisma.package.findUnique({ where: { id: app.value } })
          if (pkg) {
            console.log(`  Applicable Package Slug: /packages/${pkg.slug}`)
            console.log(`  Package Title: ${pkg.title}`)
          }
        }
      }
    } else {
      console.log("  Applicable to: All Packages")
    }
    console.log("---")
  }
}

main()
  .finally(() => prisma.$disconnect())
