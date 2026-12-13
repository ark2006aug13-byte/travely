import { Suspense } from "react"
import { connection } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import LandingPageClient from "@/components/LandingPageClient"

const MOCK_FEATURED_PACKAGES = [
  {
    id: "cmpycivfk0001lk0y1yake5bz",
    title: "Spiritual Ganga Aarti & River Rafting",
    slug: "rishkesh-wandrers-1780508054425",
    description: "Experience the spiritual bliss of Ganga Aarti and adventurous river rafting in Rishikesh.",
    country: "India",
    destination: "Rishikesh",
    category: "ADVENTURE",
    durationDays: 3,
    pricePerPerson: 7999,
    images: ["https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80"],
    avgRating: 4.8,
    totalReviews: 24,
    provider: {
      businessName: "Himalayan Wanderers",
    },
  },
  {
    id: "cmpr9lfsm002v10y18tv5vcaa",
    title: "Maldives Honeymoon Special & Overwater Villa",
    slug: "maldives-honeymoon-special",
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
    id: "cmpr9ld0r001j10y1nztlck2u",
    title: "Manali & Spiti Valley Adventure",
    slug: "manali-spiti-valley-adventure",
    description: "Enjoy stargazing under clear Himalayan skies, camping, trekking, and high-altitude passes.",
    country: "India",
    destination: "Manali",
    category: "ADVENTURE",
    durationDays: 7,
    pricePerPerson: 24999,
    images: ["https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&q=80"],
    avgRating: 4.9,
    totalReviews: 32,
    provider: {
      businessName: "Himalayan Adventures",
    },
  },
]

const MOCK_DESTINATIONS = [
  { name: "Rishikesh", country: "India", image: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80", category: "ADVENTURE" },
  { name: "Manali", country: "India", image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&q=80", category: "ADVENTURE" },
  { name: "Kerala", country: "India", image: "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?w=800&q=80", category: "BEACH" },
  { name: "Maldives", country: "Maldives", image: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800&q=80", category: "BEACH" },
]

const HD_HERO_IMAGES = [
  "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2560&q=90",
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2560&q=90",
  "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=2560&q=90",
  "https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=2560&q=90",
  "https://images.unsplash.com/photo-1439066615861-d1af74d74000?auto=format&fit=crop&w=2560&q=90",
]

async function getFeaturedPackages() {
  try {
    const packages = await prisma.package.findMany({
      where: { isActive: true, deletedAt: null },
      include: { provider: true },
      orderBy: { avgRating: "desc" },
      take: 30,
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
      where: { isActive: true, deletedAt: null },
      select: {
        destination: true,
        country: true,
        images: true,
        category: true,
        pricePerPerson: true,
      },
    })

    const map = new Map<string, { name: string; country: string; image: string; category: string; minPrice: number }>()

    for (const pkg of packages) {
      const key = `${pkg.destination}-${pkg.country}`.toLowerCase()
      const price = Number(pkg.pricePerPerson) || 0
      const existing = map.get(key)
      if (!existing) {
        map.set(key, {
          name: pkg.destination,
          country: pkg.country,
          image: pkg.images[0] ?? "",
          category: pkg.category,
          minPrice: price,
        })
      } else {
        if (price > 0 && price < existing.minPrice) {
          existing.minPrice = price
        }
      }
    }
    const list = Array.from(map.values())
    return list.length > 0 ? list : MOCK_DESTINATIONS
  } catch (e) {
    console.error("Failed to fetch destinations, falling back to mock data", e)
    return MOCK_DESTINATIONS
  }
}

async function HomePageContent() {
  await connection()
  let session = null
  try {
    session = await auth()
  } catch (e) {
    console.warn("Auth session error on HomePage:", e)
  }
  const [packages, allDestinations] = await Promise.all([
    getFeaturedPackages(),
    getDestinations(),
  ])

  // Format package Decimals to standard numbers for safe client serialization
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
    avgRating: Number(pkg.avgRating),
    totalReviews: pkg.totalReviews,
    provider: {
      businessName: pkg.provider.businessName,
    },
  }))

  return (
    <LandingPageClient
      session={session}
      packages={formattedPackages}
      allDestinations={allDestinations}
      heroImages={HD_HERO_IMAGES}
    />
  )
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <HomePageContent />
    </Suspense>
  )
}
