import type { Metadata } from "next"
import { cacheLife } from "next/cache"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"
import { prisma } from "@/lib/prisma"
import PackageDetailsClient from "@/components/PackageDetailsClient"

export const unstable_instant = false

async function getPackageMetadata(slug: string) {
  "use cache"
  cacheLife("minutes")
  return prisma.package.findFirst({
    where: {
      OR: [{ slug }, { id: slug }],
      isActive: true,
      deletedAt: null,
      moderationStatus: "APPROVED",
      provider: { status: "VERIFIED" },
    },
    select: {
      title: true,
      description: true,
      images: true,
    },
  })
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const pkg = await getPackageMetadata(slug)

  if (!pkg) {
    return {}
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://travely.com"
  const url = `${baseUrl}/packages/${slug}`
  const imageUrl = pkg.images?.[0] || `${baseUrl}/og-fallback.png`

  return {
    title: `${pkg.title} | Travelytrip`,
    description: pkg.description,
    alternates: {
      canonical: `/packages/${slug}`,
    },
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

async function getSerializedPackage(slug: string) {
  "use cache"
  cacheLife("seconds")
  const pkg = await prisma.package.findFirst({
    where: {
      OR: [{ slug }, { id: slug }],
      isActive: true,
      deletedAt: null,
      moderationStatus: "APPROVED",
      provider: { status: "VERIFIED" },
    },
    include: {
      provider: true,
      itinerary: { orderBy: { day: "asc" } },
      availableDates: {
        where: { isAvailable: true },
        orderBy: { startDate: "asc" },
        take: 24,
      },
      reviews: {
        include: { user: { select: { name: true, image: true } } },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  })

  if (!pkg) return null

  return {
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
    avgRating: Number(pkg.avgRating),
    totalReviews: pkg.totalReviews,
    provider: {
      id: pkg.provider.id,
      businessName: pkg.provider.businessName,
      description: pkg.provider.description,
      phone: pkg.provider.phone,
      email: pkg.provider.email,
      website: pkg.provider.website,
      status: pkg.provider.status,
      baseCity: pkg.provider.baseCity,
      yearsInBusiness: pkg.provider.yearsInBusiness,
      avgRating: Number(pkg.provider.avgRating),
      totalReviews: pkg.provider.totalReviews,
      avgResponseMinutes: pkg.provider.avgResponseMinutes,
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
      providerRating: rev.providerRating,
      providerReply: rev.providerReply,
      providerRepliedAt: rev.providerRepliedAt ? rev.providerRepliedAt.toISOString() : null,
      createdAt: rev.createdAt.toISOString(),
      user: {
        name: rev.user.name,
        image: rev.user.image,
      },
    })),
  }
}

type SerializedPackage = NonNullable<Awaited<ReturnType<typeof getSerializedPackage>>>

export default async function PackageDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  // Look up and validate package BEFORE <Suspense> so unknown slugs return real HTTP 404 (not soft-404 200)
  const serializedPkg = await getSerializedPackage(slug)
  if (!serializedPkg) notFound()

  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || "https://travely.com").replace(/\/$/, "")
  const canonicalUrl = `${baseUrl}/packages/${serializedPkg.slug}`
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": ["TouristTrip", "Product"],
    name: serializedPkg.title,
    description: serializedPkg.description,
    url: canonicalUrl,
    image: serializedPkg.images,
    touristType: serializedPkg.category,
    itinerary: {
      "@type": "ItemList",
      numberOfItems: serializedPkg.itinerary.length,
      itemListElement: serializedPkg.itinerary.map((item) => ({
        "@type": "ListItem",
        position: item.day,
        name: item.title,
        description: item.description,
      })),
    },
    brand: {
      "@type": "Organization",
      name: serializedPkg.provider.businessName,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: serializedPkg.pricePerPerson,
      availability:
        serializedPkg.availableDates.length > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/LimitedAvailability",
      url: canonicalUrl,
    },
    ...(serializedPkg.totalReviews > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(serializedPkg.avgRating) || 4.8,
            reviewCount: serializedPkg.totalReviews,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] font-sans transition-colors pb-28">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <Suspense
        fallback={
          <div className="w-full max-w-[1600px] 2xl:max-w-[1760px] mx-auto px-4 sm:px-6 lg:px-10 xl:px-12 py-16 flex items-center justify-center min-h-[50vh]">
            <div className="flex flex-col items-center gap-3 animate-pulse">
              <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-500 font-semibold">Loading package details...</p>
            </div>
          </div>
        }
      >
        <PackageCouponsLoader pkg={serializedPkg} />
      </Suspense>
    </div>
  )
}

async function PackageCouponsLoader({ pkg }: { pkg: SerializedPackage }) {
  await connection()
  const now = new Date()
  const upcomingDates = pkg.availableDates
    .filter((d) => new Date(d.startDate) >= now)
    .slice(0, 6)
  const livePkg: SerializedPackage = {
    ...pkg,
    availableDates: upcomingDates,
  }

  // Load active coupons & published FAQs that apply to this package
  const [coupons, publishedFaqs] = await Promise.all([
    prisma.coupon.findMany({
      where: {
        status: "ACTIVE",
        startDate: { lte: now },
        endDate: { gte: now },
        OR: [
          { fundedBy: "ADMIN" },
          {
            fundedBy: "PROVIDER",
            providerId: pkg.provider.id,
            OR: [
              { applicabilities: { none: {} } },
              { applicabilities: { some: { type: "LISTING", value: pkg.id } } },
            ],
          },
        ],
      },
    }),
    prisma.packageFaq.findMany({
      where: {
        packageId: pkg.id,
        isPublished: true,
      },
      include: {
        user: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ])

  const serializedCoupons = coupons.map((c) => ({
    id: c.id,
    code: c.code,
    title: c.title,
    description: c.description,
    fundedBy: c.fundedBy,
    discountType: c.discountType,
    discountValue: Number(c.discountValue),
    maxDiscountCap: c.maxDiscountCap ? Number(c.maxDiscountCap) : null,
    minBookingValue: Number(c.minBookingValue),
  }))

  const providerTrust = {
    businessName: pkg.provider.businessName,
    status: pkg.provider.status,
    baseCity: pkg.provider.baseCity,
    yearsInBusiness: pkg.provider.yearsInBusiness,
    avgRating: pkg.provider.avgRating,
    totalReviews: pkg.provider.totalReviews,
    avgResponseMinutes: pkg.provider.avgResponseMinutes,
  }

  const serializedFaqs = publishedFaqs.map((faq) => ({
    id: faq.id,
    question: faq.question,
    answer: faq.answer,
    createdAt: faq.createdAt.toISOString(),
    user: faq.user ? { name: faq.user.name } : null,
  }))

  const reviewMetaById: Record<
    string,
    { providerRating: number | null; providerReply: string | null; providerRepliedAt: string | null }
  > = {}
  for (const r of pkg.reviews) {
    reviewMetaById[r.id] = {
      providerRating: r.providerRating ?? null,
      providerReply: r.providerReply ?? null,
      providerRepliedAt: r.providerRepliedAt ?? null,
    }
  }

  return (
    <PackageDetailsClient
      pkg={livePkg}
      coupons={serializedCoupons}
      providerTrust={providerTrust}
      faqs={serializedFaqs}
      reviewMetaById={reviewMetaById}
    />
  )
}
