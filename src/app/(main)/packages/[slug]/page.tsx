import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { prisma } from "@/lib/prisma"
import PackageDetailsClient from "@/components/PackageDetailsClient"

export const unstable_instant = { prefetch: "static" }

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const pkg = await prisma.package.findFirst({
    where: { slug },
    select: {
      title: true,
      description: true,
      images: true,
    },
  })

  if (!pkg) {
    return {}
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://travely.com"
  const url = `${baseUrl}/packages/${slug}`
  const imageUrl = pkg.images?.[0] || `${baseUrl}/og-fallback.png`

  return {
    title: `${pkg.title} | Travely`,
    description: pkg.description,
    openGraph: {
      title: pkg.title,
      description: pkg.description,
      url,
      type: "website",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: pkg.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: pkg.title,
      description: pkg.description,
      images: [imageUrl],
    },
  }
}

async function getPackage(slug: string) {
  return await prisma.package.findFirst({
    where: { slug },
    include: {
      provider: true,
      itinerary: { orderBy: { day: "asc" } },
      availableDates: {
        where: { isAvailable: true, startDate: { gte: new Date() } },
        orderBy: { startDate: "asc" },
        take: 6,
      },
      reviews: {
        include: { user: { select: { name: true, image: true } } },
        orderBy: { createdAt: "desc" },
        take: 5,
      },
    },
  })
}

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-20">
      <Suspense
        fallback={
          <div className="max-w-[90rem] mx-auto px-6 md:px-10 py-6 flex items-center justify-center min-h-[50vh]">
            <div className="flex flex-col items-center gap-3 animate-pulse">
              <div className="w-10 h-10 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-[var(--text-secondary)] font-semibold">Loading details...</p>
            </div>
          </div>
        }
      >
        {params.then(({ slug }) => (
          <PackageLoader slug={slug} />
        ))}
      </Suspense>
    </div>
  )
}

async function PackageLoader({ slug }: { slug: string }) {
  const pkg = await getPackage(slug)
  if (!pkg) notFound()

  // Load active coupons that apply to this package or all packages
  const coupons = await prisma.coupon.findMany({
    where: {
      status: "ACTIVE",
      startDate: { lte: new Date() },
      endDate: { gte: new Date() },
      OR: [
        { fundedBy: "ADMIN" },
        {
          fundedBy: "PROVIDER",
          providerId: pkg.provider.id,
          OR: [
            { applicabilities: { none: {} } },
            { applicabilities: { some: { type: "LISTING", value: pkg.id } } }
          ]
        }
      ]
    }
  })

  const serializedPkg = {
    id: pkg.id,
    title: pkg.title,
    slug: pkg.slug,
    description: pkg.description,
    country: pkg.country,
    destination: pkg.destination,
    category: pkg.category,
    durationDays: pkg.durationDays,
    pricePerPerson: Number(pkg.pricePerPerson),
    maxTravelers: pkg.maxTravelers,
    images: pkg.images,
    inclusions: pkg.inclusions,
    exclusions: pkg.exclusions,
    avgRating: pkg.avgRating,
    totalReviews: pkg.totalReviews,
    provider: {
      id: pkg.provider.id,
      businessName: pkg.provider.businessName,
      description: pkg.provider.description,
      phone: pkg.provider.phone,
      email: pkg.provider.email,
      website: pkg.provider.website,
      status: pkg.provider.status,
    },
    itinerary: pkg.itinerary.map((day) => ({
      id: day.id,
      day: day.day,
      title: day.title,
      description: day.description,
      meals: day.meals,
      activities: day.activities,
    })),
    availableDates: pkg.availableDates.map((date) => ({
      id: date.id,
      startDate: date.startDate.toISOString(),
      endDate: date.endDate.toISOString(),
      spotsLeft: date.spotsLeft,
      isAvailable: date.isAvailable,
    })),
    reviews: pkg.reviews.map((rev) => ({
      id: rev.id,
      rating: rev.rating,
      title: rev.title,
      body: rev.body,
      createdAt: rev.createdAt.toISOString(),
      user: {
        name: rev.user.name,
        image: rev.user.image,
      },
    })),
  }

  const serializedCoupons = coupons.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    description: c.description,
    fundedBy: c.fundedBy,
    discountType: c.discountType,
    discountValue: Number(c.discountValue),
    maxDiscountCap: c.maxDiscountCap ? Number(c.maxDiscountCap) : null,
    minBookingValue: Number(c.minBookingValue)
  }))

  return <PackageDetailsClient pkg={serializedPkg} coupons={serializedCoupons} />
}