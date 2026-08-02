import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import LandingPageClient from "@/components/LandingPageClient"

const MOCK_FEATURED_PACKAGES = [
  {
    id: "mock-pkg-1",
    title: "Spiritual Ganga Aarti & River Rafting",
    slug: "spiritual-ganga-aarti-river-rafting",
    description: "Experience the spiritual bliss of Ganga Aarti and adventurous river rafting in Rishikesh.",
    country: "India",
    destination: "Rishikesh",
    category: "ADVENTURE",
    durationDays: 4,
    pricePerPerson: 7500,
    images: ["https://images.unsplash.com/photo-1545638870-1554aa52c587?w=800&q=80"],
    avgRating: 4.8,
    totalReviews: 24,
    provider: {
      businessName: "Himalayan Wanderers",
    },
  },
  {
    id: "mock-pkg-2",
    title: "Luxury Beach Resort & Overwater Villa Escape",
    slug: "luxury-beach-resort-escape",
    description: "Unwind in pristine overwater villas with clear turquoise waters and private pools.",
    country: "Maldives",
    destination: "Maldives",
    category: "BEACH",
    durationDays: 5,
    pricePerPerson: 85000,
    images: ["https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800&q=80"],
    avgRating: 4.9,
    totalReviews: 18,
    provider: {
      businessName: "Maldivian Dream Ltd",
    },
  },
  {
    id: "mock-pkg-3",
    title: "Solang Valley Camping & Paragliding Adventure",
    slug: "solang-valley-camping-paragliding",
    description: "Enjoy stargazing under clear Himalayan skies, camping, trekking, and paragliding.",
    country: "India",
    destination: "Manali",
    category: "ADVENTURE",
    durationDays: 3,
    pricePerPerson: 5999,
    images: ["https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&q=80"],
    avgRating: 4.7,
    totalReviews: 32,
    provider: {
      businessName: "Solang Adventures",
    },
  }
]

const MOCK_DESTINATIONS = [
  { name: "Rishikesh", country: "India", image: "https://images.unsplash.com/photo-1545638870-1554aa52c587?w=800&q=80", category: "ADVENTURE" },
  { name: "Manali", country: "India", image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&q=80", category: "ADVENTURE" },
  { name: "Kerala", country: "India", image: "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?w=800&q=80", category: "BEACH" },
  { name: "Maldives", country: "Maldives", image: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800&q=80", category: "BEACH" }
]

async function getFeaturedPackages() {
  try {
    const packages = await prisma.package.findMany({
      where: { isActive: true },
      include: { provider: true },
      orderBy: { avgRating: "desc" },
      take: 6,
    })
    return packages.length > 0 ? packages : null
  } catch (e) {
    console.error("Failed to fetch featured packages, falling back to mock data", e)
    return null
  }
}

async function getDestinations() {
  try {
    const packages = await prisma.package.findMany({
      where: { isActive: true },
      select: {
        destination: true,
        country: true,
        images: true,
        category: true,
      },
    })

    const map = new Map<string, { name: string; country: string; image: string; category: string }>()

    for (const pkg of packages) {
      const key = `${pkg.destination}-${pkg.country}`.toLowerCase()
      if (!map.has(key)) {
        map.set(key, {
          name: pkg.destination,
          country: pkg.country,
          image: pkg.images[0] ?? "",
          category: pkg.category,
        })
      }
    }
    const list = Array.from(map.values())
    return list.length > 0 ? list : MOCK_DESTINATIONS
  } catch (e) {
    console.error("Failed to fetch destinations, falling back to mock data", e)
    return MOCK_DESTINATIONS
  }
}

export default async function HomePage() {
  const session = await auth()
  const packages = await getFeaturedPackages()
  const allDestinations = await getDestinations()

  // Format package Decimals to standard numbers and convert Dates to ISO strings for safe client serialization
  const rawPackages = packages || MOCK_FEATURED_PACKAGES
  const formattedPackages = rawPackages.map((pkg) => ({
    id: pkg.id,
    title: pkg.title,
    slug: pkg.slug,
    description: pkg.description,
    country: pkg.country,
    destination: pkg.destination,
    category: pkg.category,
    durationDays: pkg.durationDays,
    pricePerPerson: Number(pkg.pricePerPerson),
    images: pkg.images,
    avgRating: pkg.avgRating,
    totalReviews: pkg.totalReviews,
    provider: {
      businessName: pkg.provider.businessName,
    },
  }))

const HD_HERO_IMAGES = [
  "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=2560&q=90",
  "https://images.unsplash.com/photo-1439066615861-d1af74d74000?auto=format&fit=crop&w=2560&q=90",
  "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=2560&q=90",
  "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2560&q=90",
  "https://images.unsplash.com/photo-1510414842594-a61c69b5ae57?auto=format&fit=crop&w=2560&q=90"
];

  return (
    <LandingPageClient
      session={session}
      packages={formattedPackages}
      allDestinations={allDestinations}
      heroImages={HD_HERO_IMAGES}
    />
  )
}