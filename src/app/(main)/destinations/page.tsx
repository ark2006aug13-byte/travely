import { Suspense } from "react"
import Link from "next/link"
import Image from "next/image"
import { connection } from "next/server"
import { prisma } from "@/lib/prisma"
import { MapPin, Package, ArrowRight } from "lucide-react"

const FALLBACK_DESTINATIONS = [
  {
    destination: "Rishikesh",
    country: "India",
    image: "https://images.unsplash.com/photo-1545638870-1554aa52c587?w=800&q=80",
    packageCount: 6,
    categories: new Set(["ADVENTURE", "CULTURAL", "FAMILY"]),
  },
  {
    destination: "Manali",
    country: "India",
    image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&q=80",
    packageCount: 4,
    categories: new Set(["ADVENTURE", "HONEYMOON"]),
  },
  {
    destination: "Kerala",
    country: "India",
    image: "https://images.unsplash.com/photo-1593693397690-362cb9666fc2?w=800&q=80",
    packageCount: 5,
    categories: new Set(["FAMILY", "BEACH", "HONEYMOON"]),
  },
  {
    destination: "Maldives",
    country: "Maldives",
    image: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800&q=80",
    packageCount: 3,
    categories: new Set(["BEACH", "HONEYMOON"]),
  },
  {
    destination: "Santorini",
    country: "Greece",
    image: "https://images.unsplash.com/photo-1613395877344-13d4a8e0d49e?w=800&q=80",
    packageCount: 2,
    categories: new Set(["BEACH", "HONEYMOON"]),
  },
  {
    destination: "Swiss Alps",
    country: "Switzerland",
    image: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80",
    packageCount: 3,
    categories: new Set(["ADVENTURE", "FAMILY"]),
  },
]

async function getDestinations() {
  try {
    const packages = await prisma.package.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        moderationStatus: "APPROVED",
        provider: { status: "VERIFIED" },
      },
      select: {
        destination: true,
        country: true,
        images: true,
        category: true,
        _count: { select: { bookings: true } },
      },
    })

    const map = new Map<
      string,
      {
        destination: string
        country: string
        image: string
        packageCount: number
        categories: Set<string>
      }
    >()

    for (const pkg of packages) {
      const key = `${pkg.destination}-${pkg.country}`
      if (map.has(key)) {
        const d = map.get(key)!
        d.packageCount++
        d.categories.add(pkg.category)
      } else {
        map.set(key, {
          destination: pkg.destination,
          country: pkg.country,
          image: pkg.images[0] ?? "",
          packageCount: 1,
          categories: new Set([pkg.category]),
        })
      }
    }

    const list = Array.from(map.values())
    if (list.length === 0) {
      return FALLBACK_DESTINATIONS
    }
    return list.sort((a, b) => b.packageCount - a.packageCount)
  } catch (e) {
    console.error("Failed to fetch destinations from database, falling back to mock data", e)
    return FALLBACK_DESTINATIONS
  }
}

async function DestinationsContent() {
  await connection()
  const destinations = await getDestinations()

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">

        {/* ── Breadcrumb Navigation ── */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-3">
          <Link href="/" className="hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
            Home
          </Link>
          <span className="text-slate-300 dark:text-slate-600">/</span>
          <span className="text-slate-700 dark:text-slate-200 font-semibold">Destinations</span>
        </nav>

        {/* ── Compact High-Clarity Hero Banner ── */}
        <section
          className="relative w-full h-28 sm:h-36 rounded-2xl overflow-hidden flex items-center justify-between px-4 sm:px-8 bg-cover bg-center shadow-sm mb-4 sm:mb-6 border border-slate-100 dark:border-slate-800"
          style={{
            backgroundImage: `url("https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=2000&q=80")`,
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-900/60 to-transparent pointer-events-none" />
          <div className="relative z-10 max-w-lg text-left space-y-1">
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white font-heading tracking-tight drop-shadow-md">
              Explore Top Destinations 🌍
            </h1>
            <p className="text-white/90 text-xs sm:text-sm font-normal drop-shadow-xs line-clamp-1">
              Discover {destinations.length} handpicked travel destinations across India & worldwide
            </p>
          </div>

          {/* Quick Trust Pill */}
          <div className="relative z-10 hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-white text-[11px] font-semibold tracking-wide uppercase shadow-lg">
            <span className="text-amber-400">⭐</span>
            <span>4.9/5 Curated Trips</span>
            <span className="text-white/40">•</span>
            <span className="text-cyan-300">⚡ Instant Itinerary</span>
          </div>
        </section>

        {/* ── Destinations Grid: 4-col Desktop / 2-col Mobile ── */}
        <section className="mb-10">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
            {destinations.map((dest) => (
              <Link
                key={`${dest.destination}-${dest.country}`}
                href={`/packages?search=${encodeURIComponent(dest.destination)}`}
                className="group relative rounded-2xl overflow-hidden aspect-[4/3] sm:aspect-[3/4] border border-slate-100 dark:border-slate-800 hover:border-blue-500 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 bg-slate-900 shadow-xs"
              >
                {dest.image && (
                  <Image
                    src={dest.image}
                    alt={dest.destination}
                    fill
                    sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    unoptimized
                    className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                  />
                )}

                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent opacity-90 group-hover:opacity-100 transition-opacity" />

                {/* Content */}
                <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4">
                  <div className="flex items-center gap-1 text-slate-300 text-[10px] sm:text-[11px] mb-1 font-semibold tracking-wide uppercase">
                    <MapPin className="w-3 h-3 text-cyan-400 shrink-0" />
                    <span className="truncate">{dest.country}</span>
                  </div>
                  <h3 className="text-white font-bold text-sm sm:text-base md:text-lg font-heading mb-1.5 drop-shadow-md truncate">
                    {dest.destination}
                  </h3>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-white/90 text-[11px] font-semibold">
                      <Package className="w-3.5 h-3.5 text-blue-400" />
                      <span>{dest.packageCount} {dest.packageCount !== 1 ? "packages" : "package"}</span>
                    </div>
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-white/20 backdrop-blur-md flex items-center justify-center group-hover:bg-blue-600 transition-all shadow-xs">
                      <ArrowRight className="w-3 h-3 text-white" />
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {destinations.length === 0 && (
            <div className="text-center py-20 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl mt-4 shadow-sm">
              <p className="text-4xl mb-3">🌍</p>
              <h3 className="text-slate-900 dark:text-white text-lg font-bold font-heading mb-1">No destinations found</h3>
              <p className="text-slate-500 dark:text-slate-400 text-xs">Check back soon for exciting new places to visit.</p>
            </div>
          )}
        </section>

        {/* ── Compact CTA ── */}
        <section className="mb-8">
          <div className="text-center p-6 sm:p-8 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm max-w-2xl mx-auto">
            <h2 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white font-heading mb-1.5">
              Can&apos;t find your dream destination?
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mb-4 text-xs sm:text-sm font-normal">
              Explore all packages and filter by your exact budget, duration, or travel style.
            </p>
            <Link
              href="/packages"
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-md shadow-blue-600/20 transition-all active:scale-95"
            >
              <span>Browse All Packages</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </section>

      </div>
    </div>
  )
}

export default function DestinationsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50/50 dark:bg-slate-950">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <DestinationsContent />
    </Suspense>
  )
}
