import { NextRequest, NextResponse } from "next/server"
import Groq from "groq-sdk"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

const aiPlannerRequestSchema = z.object({
  destination: z.string().trim().max(120).optional().default(""),
  duration: z.string().trim().max(60).optional().default("5 Days / 4 Nights"),
  travelStyle: z.string().trim().max(120).optional().default("Adventure & Sightseeing"),
  modifierPrompt: z.string().trim().max(500).optional().default(""),
})

const plannerRateLimits = new Map<string, number[]>()

function isPlannerRateLimited(identifier: string): boolean {
  const now = Date.now()
  const windowMs = 60 * 1000
  const recent = (plannerRateLimits.get(identifier) || []).filter((ts) => now - ts < windowMs)
  if (recent.length >= 20) {
    plannerRateLimits.set(identifier, recent)
    return true
  }
  recent.push(now)
  plannerRateLimits.set(identifier, recent)
  if (plannerRateLimits.size > 5000) {
    for (const [key, timestamps] of plannerRateLimits.entries()) {
      if (timestamps.every((ts) => now - ts >= windowMs)) {
        plannerRateLimits.delete(key)
      }
    }
  }
  return false
}

// Curated catalog fallback for offline/database disconnect resilience
const CURATED_PACKAGES = [
  {
    id: "curated-rishikesh",
    title: "Rishikesh Himalayan Camp & White Water Rafting",
    slug: "rishkesh-wandrers-1780508054425",
    location: "Rishikesh, Uttarakhand",
    duration: "3 Days / 2 Nights",
    durationDays: 3,
    price: 7999,
    originalPrice: 10999,
    image: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80",
    rating: 4.9,
    discountBadge: "27% OFF",
    tags: ["adventure", "rafting", "camp", "spiritual", "weekend", "rishikesh", "uttarakhand", "budget"],
  },
  {
    id: "curated-manali",
    title: "Manali & Spiti Valley Adventure",
    slug: "manali-spiti-valley-adventure",
    location: "Manali, Himachal Pradesh",
    duration: "5 Days / 4 Nights",
    durationDays: 5,
    price: 18999,
    originalPrice: 24999,
    image: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800&q=80",
    rating: 4.9,
    discountBadge: "24% OFF",
    tags: ["adventure", "snow", "mountains", "manali", "kasol", "himachal", "trekking"],
  },
  {
    id: "curated-kerala",
    title: "Kerala Backwaters & Beach Escape",
    slug: "kerala-backwaters-beach-escape",
    location: "Alleppey & Munnar, Kerala",
    duration: "5 Days / 4 Nights",
    durationDays: 5,
    price: 24999,
    originalPrice: 32999,
    image: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800&q=80",
    rating: 4.8,
    discountBadge: "24% OFF",
    tags: ["romantic", "relaxing", "beach", "kerala", "munnar", "alleppey", "nature", "houseboat"],
  },
  {
    id: "curated-maldives",
    title: "Maldives Overwater Lagoon Retreat",
    slug: "maldives-honeymoon-special",
    location: "North Malé Atoll, Maldives",
    duration: "5 Days / 4 Nights",
    durationDays: 5,
    price: 89999,
    originalPrice: 114999,
    image: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800&q=80",
    rating: 4.9,
    discountBadge: "22% OFF",
    tags: ["luxury", "honeymoon", "romantic", "beach", "maldives", "overwater", "tropical"],
  },
  {
    id: "curated-bali",
    title: "Bali Tropical Cascades & Rice Terraces",
    slug: "bali-family-adventure",
    location: "Ubud & Seminyak, Bali",
    duration: "7 Days / 6 Nights",
    durationDays: 7,
    price: 45999,
    originalPrice: 59999,
    image: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800&q=80",
    rating: 4.8,
    discountBadge: "23% OFF",
    tags: ["bali", "tropical", "culture", "family", "ubud", "sightseeing", "waterfalls", "villa"],
  },
  {
    id: "curated-swiss",
    title: "Swiss Alps Scenic Rail & Villages",
    slug: "swiss-alps-magic",
    location: "Interlaken & Lucerne, Switzerland",
    duration: "6 Days / 5 Nights",
    durationDays: 6,
    price: 89999,
    originalPrice: 114999,
    image: "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=800&q=80",
    rating: 4.9,
    discountBadge: "21% OFF",
    tags: ["international", "luxury", "mountains", "switzerland", "swiss", "train", "alps"],
  },
  {
    id: "curated-rajasthan",
    title: "Rajasthan Royal Heritage Tour",
    slug: "rajasthan-royal-heritage-tour",
    location: "Jaipur & Udaipur, Rajasthan",
    duration: "5 Days / 4 Nights",
    durationDays: 5,
    price: 21999,
    originalPrice: 28999,
    image: "https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800&q=80",
    rating: 4.7,
    discountBadge: "24% OFF",
    tags: ["heritage", "culture", "royal", "rajasthan", "jaipur", "udaipur", "family", "palace"],
  },
]

async function findMatchingPackage(dest: string, style: string) {
  const query = dest.toLowerCase().trim()
  const styleQ = style.toLowerCase().trim()

  // 1. Try DB lookup first
  try {
    const dbPackages = await prisma.package.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        moderationStatus: "APPROVED",
        provider: { status: "VERIFIED" },
        OR: query
          ? [
              { destination: { contains: query, mode: "insensitive" } },
              { country: { contains: query, mode: "insensitive" } },
              { title: { contains: query, mode: "insensitive" } },
            ]
          : undefined,
      },
      select: {
        id: true,
        title: true,
        slug: true,
        destination: true,
        country: true,
        durationDays: true,
        pricePerPerson: true,
        images: true,
        avgRating: true,
      },
      orderBy: { avgRating: "desc" },
      take: 1,
    })

    if (dbPackages.length > 0) {
      const p = dbPackages[0]
      const price = Number(p.pricePerPerson)
      const originalPrice = Math.round(price * 1.28)
      const discount = Math.round(((originalPrice - price) / originalPrice) * 100)
      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        location: `${p.destination}, ${p.country}`,
        duration: `${p.durationDays} Days / ${p.durationDays - 1} Nights`,
        price,
        originalPrice,
        image: p.images[0] || "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&q=80",
        rating: Number(p.avgRating) || 4.8,
        discountBadge: `${discount}% OFF`,
      }
    }
  } catch {
    // Database lookup failed or table unavailable, fall back cleanly to curated
  }

  // 2. Curated Match
  let match = CURATED_PACKAGES.find((pkg) =>
    pkg.tags.some((t) => query.includes(t) || t.includes(query))
  )

  if (!match) {
    match = CURATED_PACKAGES.find((pkg) =>
      pkg.tags.some((t) => styleQ.includes(t))
    )
  }

  return match || CURATED_PACKAGES[0]
}

function parseDurationDays(durationStr: string): number {
  const match = durationStr.match(/(\d+)\s*(?:Day|d)/i)
  if (match) return Math.min(Math.max(parseInt(match[1], 10), 2), 14)
  if (durationStr.includes("3")) return 3
  if (durationStr.includes("7")) return 7
  if (durationStr.includes("10")) return 10
  return 5
}

function generateLocalFallbackItinerary(
  destination: string,
  durationStr: string,
  travelStyle: string
) {
  const daysCount = parseDurationDays(durationStr)
  let destName = destination.trim()
  if (!destName || destName.toLowerCase().includes("surprise me") || destName.toLowerCase().includes("not sure")) {
    destName = travelStyle.toLowerCase().includes("beach") || travelStyle.toLowerCase().includes("romantic")
      ? "Goa, India"
      : travelStyle.toLowerCase().includes("luxury")
      ? "Ubud, Bali"
      : "Rishikesh, India"
  }

  const dailyItinerary = Array.from({ length: daysCount }).map((_, idx) => {
    const day = idx + 1
    if (day === 1) {
      return {
        day: 1,
        title: `Arrival, Scenic Check-in & Orientation`,
        stayArea: `Central Riverside / Valley View Boutique Stays`,
        morning: `Arrival at ${destName}, seamless airport/station transfer, check into your boutique stay with scenic panoramic views.`,
        afternoon: `Relax, unpack and enjoy a refreshing welcome drink followed by an introductory stroll through the local promenade.`,
        evening: `Sunset observation point visit, twilight photography session, and authentic dinner at a handpicked heritage cafe.`,
        mustTryFood: `Local Chef's Signature Tasting Platter`,
        estimatedDaySpend: `₹${Math.round(18500 / daysCount).toLocaleString("en-IN")}`,
      }
    }
    if (day === daysCount) {
      return {
        day,
        title: `Sunrise Views, Souvenirs & Departure`,
        stayArea: `Departure Transfer Point`,
        morning: `Golden hour sunrise walk, artisan market exploration for local teas, spices, and handmade crafts.`,
        afternoon: `Leisurely farewell brunch, pack luggage, and capture final memorable group photos.`,
        evening: `Smooth transfer to terminal for onward journey with unforgettable memories.`,
        mustTryFood: `Artisanal Coffee & Freshly Baked Mountain Treats`,
        estimatedDaySpend: `₹${Math.round(18500 / daysCount).toLocaleString("en-IN")}`,
      }
    }
    return {
      day,
      title: `Signature Exploration & Curated Activities (Day ${day})`,
      stayArea: `Boutique Eco-Resort / Heritage Stay`,
      morning: `Early morning excursion to renowned sights with private guide: peaceful walking trail and cultural heritage monuments.`,
      afternoon: `Immersive local experience aligned with your ${travelStyle} style—exclusive access, hidden viewpoints away from crowds.`,
      evening: `Evening rooftop gathering, traditional acoustic music, and stargazing session.`,
      mustTryFood: `Traditional Flavors & Clay Oven Delicacies`,
      estimatedDaySpend: `₹${Math.round(18500 / daysCount).toLocaleString("en-IN")}`,
    }
  })

  return {
    recommendedDestination: destName,
    matchScore: 98,
    whyBestForYou: `${destName} is the definitive choice for your ${durationStr} trip because it delivers the optimal blend of ${travelStyle.toLowerCase()}. You'll enjoy prime weather, accessible scenic routes, and rich local experiences without exhausting transit hours.`,
    bestOptionsForYou: [
      {
        tag: "🏆 Best Overall Match",
        title: `${destName} Curated Experience`,
        vibe: "Balanced mix of iconic highlights, relaxation, and local culinary gems",
        estimatedCostPerPerson: "₹18,500",
        idealFor: "Couples & first-time explorers wanting the quintessential experience",
        highlights: [
          "Boutique 4-star stay with breakfast included",
          "Private airport / station pickup & transfers",
          "Dedicated local insider guide for hidden viewpoints",
        ],
      },
      {
        tag: "💰 Smart Budget Pick",
        title: "Explorer Backpacker Edition",
        vibe: "Social stays, shared transfers, and adventurous self-guided discovery",
        estimatedCostPerPerson: "₹11,999",
        idealFor: "Solo travelers & friends seeking high thrill at minimal cost",
        highlights: [
          "Chic boutique hostel / verified homestay",
          "Shared intercity transfers & scooter rental",
          "Self-guided hiking trails & street food walks",
        ],
      },
      {
        tag: "✨ Premium / Offbeat Upgrade",
        title: "Signature Luxury & Private Villa",
        vibe: "Ultra-private cliffside or beachfront resort with private butler & dining",
        estimatedCostPerPerson: "₹29,999",
        idealFor: "Luxury seekers & honeymooners looking for secluded indulgence",
        highlights: [
          "5-star luxury villa with plunge pool",
          "Private chauffeur throughout the journey",
          "Custom candlelit multi-course dinners",
        ],
      },
    ],
    budgetBreakdown: {
      stay: "₹8,500",
      transport: "₹3,500",
      foodAndCafes: "₹4,200",
      activities: "₹2,300",
      totalEstimated: "₹18,500",
    },
    bestTimeAndWeather: "October to April • 19°C - 27°C (Clear skies & perfect for outdoors)",
    dailyItinerary,
    proTips: [
      "Carry comfortable walking shoes and light layering for cooler evenings.",
      "Pre-reserve top-rated dining spots 24 hours in advance on weekends.",
      "Travelytrip verified packages include Free cancellation up to 7 days before departure.",
    ],
  }
}

export async function POST(req: NextRequest) {
  try {
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "anonymous-planner"
    if (isPlannerRateLimited(clientIp)) {
      return NextResponse.json(
        { error: "Too many itinerary requests. Please wait a minute and try again." },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => null)
    const parsed = aiPlannerRequestSchema.safeParse(body ?? {})
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid itinerary request" },
        { status: 400 }
      )
    }

    const { destination, duration, travelStyle, modifierPrompt } = parsed.data

    const targetDest = destination.trim() || "Surprise Me (Best for My Style)"
    const matchingPackage = await findMatchingPackage(targetDest, travelStyle)

    // Check Groq API configuration (server-side only)
    const apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY
    if (!apiKey || apiKey.trim() === "") {
      const fallback = generateLocalFallbackItinerary(
        targetDest,
        duration,
        travelStyle
      )
      return NextResponse.json({ ...fallback, matchingPackage })
    }

    const groq = new Groq({ apiKey })
    const candidateModels = [
      process.env.GROQ_MODEL,
      "llama-3.3-70b-versatile",
      "llama-3.1-8b-instant",
      "openai/gpt-oss-120b",
      "openai/gpt-oss-20b",
      "qwen/qwen3.8-27b",
    ].filter(Boolean) as string[]

    const promptText = `
You are Travelytrip's Senior AI Travel Architect & Concierge.
The traveler has requested a tailored itinerary with the following parameters:
- Destination: "${targetDest}" (If the user wrote "Surprise Me", "Not sure", or left it blank/vague, select the single best real destination in India or Southeast Asia that matches their travel style and duration).
- Duration: "${duration}"
- Travel Style: "${travelStyle}"
${modifierPrompt ? `- User Refinement / Adjustment: "${modifierPrompt}"` : ""}

You MUST respond with a strict, valid JSON object following this EXACT schema:
{
  "recommendedDestination": "Clean Destination Name (e.g. Rishikesh, India or Bali, Indonesia)",
  "matchScore": 98,
  "whyBestForYou": "2-sentence personalized explanation of why this destination & pace fits their exact duration and travel style.",
  "bestOptionsForYou": [
    {
      "tag": "🏆 Best Overall Match",
      "title": "Short creative title",
      "vibe": "Short vibe sentence",
      "estimatedCostPerPerson": "₹18,500",
      "idealFor": "Who this option fits best",
      "highlights": ["Concise bullet 1", "Concise bullet 2", "Concise bullet 3"]
    },
    {
      "tag": "💰 Smart Budget Pick",
      "title": "Short budget title",
      "vibe": "Short budget vibe",
      "estimatedCostPerPerson": "₹11,999",
      "idealFor": "Who this option fits best",
      "highlights": ["Concise bullet 1", "Concise bullet 2", "Concise bullet 3"]
    },
    {
      "tag": "✨ Premium / Offbeat Upgrade",
      "title": "Short luxury/offbeat title",
      "vibe": "Short luxury vibe",
      "estimatedCostPerPerson": "₹29,999",
      "idealFor": "Who this option fits best",
      "highlights": ["Concise bullet 1", "Concise bullet 2", "Concise bullet 3"]
    }
  ],
  "budgetBreakdown": {
    "stay": "₹8,500",
    "transport": "₹3,500",
    "foodAndCafes": "₹4,200",
    "activities": "₹2,300",
    "totalEstimated": "₹18,500"
  },
  "bestTimeAndWeather": "Month range • Average Temp (Brief description of conditions)",
  "dailyItinerary": [
    {
      "day": 1,
      "title": "Arrival & Check-in",
      "stayArea": "Neighborhood or resort area",
      "morning": "Morning activity details",
      "afternoon": "Afternoon activity details",
      "evening": "Evening activity details",
      "mustTryFood": "Specific local delicacy to taste",
      "estimatedDaySpend": "₹3,500"
    }
  ],
  "proTips": [
    "Tip 1 with actionable advice",
    "Tip 2 with insider secret",
    "Tip 3 about transport or bookings"
  ]
}

Ensure the dailyItinerary has exactly the right number of days corresponding to "${duration}" (if 3 Days -> 3 items, if 5 Days -> 5 items, if 7 Days -> 7 items, etc.). Output pure JSON only.
`

    interface ParsedPlannerJson {
      recommendedDestination?: string
      bestOptionsForYou?: Array<{
        tag?: string
        tier?: string
        title?: string
        vibe?: string
        estimatedCostPerPerson?: string
        estimatedPrice?: string
        idealFor?: string
        highlights?: unknown[]
      }>
      budgetBreakdown?: {
        stay?: string
        transport?: string
        foodAndCafes?: string
        foodActivities?: string
        activities?: string
        totalEstimated?: string
      }
      bestTimeAndWeather?:
        | string
        | { season?: string; avgTemp?: string; proTip?: string }
      [key: string]: unknown
    }

    let parsedResult: ParsedPlannerJson | null = null

    for (const model of candidateModels) {
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 12_000)
      try {
        const response = await groq.chat.completions.create(
          {
            model,
            messages: [
              {
                role: "system",
                content:
                  "You are an expert AI Travel Planner for Travelytrip. You always output valid, parseable JSON conforming strictly to the requested schema.",
              },
              {
                role: "user",
                content: promptText,
              },
            ],
            response_format: { type: "json_object" },
            temperature: 0.3,
          },
          { signal: controller.signal }
        )

        const rawContent = response.choices[0]?.message?.content || ""
        parsedResult = JSON.parse(rawContent) as ParsedPlannerJson
        if (parsedResult && parsedResult.recommendedDestination) {
          break
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : String(err)
        console.warn(`Groq model ${model} failed, trying next:`, message)
      } finally {
        clearTimeout(timeoutId)
      }
    }

    if (!parsedResult) {
      parsedResult = generateLocalFallbackItinerary(
        targetDest,
        duration,
        travelStyle
      ) as unknown as ParsedPlannerJson
    }

    // Normalize keys to ensure schema compliance
    if (parsedResult.bestOptionsForYou && Array.isArray(parsedResult.bestOptionsForYou)) {
      parsedResult.bestOptionsForYou = parsedResult.bestOptionsForYou.map((opt, idx: number) => {
        const defaultTag = idx === 0 ? "🏆 Best Overall Match" : idx === 1 ? "💰 Smart Budget Pick" : "✨ Premium / Offbeat Upgrade"
        return {
          tag: opt.tag || opt.tier || defaultTag,
          tier: opt.tag || opt.tier || defaultTag, // support both
          title: opt.title || "Curated Travel Experience",
          vibe: opt.vibe || "Handpicked accommodations & scenic activities",
          estimatedCostPerPerson: opt.estimatedCostPerPerson || opt.estimatedPrice || "₹18,500",
          estimatedPrice: opt.estimatedCostPerPerson || opt.estimatedPrice || "₹18,500",
          idealFor: opt.idealFor || "Modern explorers",
          highlights: Array.isArray(opt.highlights) ? opt.highlights : ["Verified stay", "Transfers", "Sightseeing"],
        }
      })
    }

    if (parsedResult.budgetBreakdown) {
      const b = parsedResult.budgetBreakdown
      parsedResult.budgetBreakdown = {
        stay: b.stay || "₹8,500",
        transport: b.transport || "₹3,500",
        foodAndCafes: b.foodAndCafes || b.foodActivities || "₹4,200",
        activities: b.activities || "₹2,300",
        totalEstimated: b.totalEstimated || "₹18,500",
      }
    }

    if (typeof parsedResult.bestTimeAndWeather === "object" && parsedResult.bestTimeAndWeather !== null) {
      const w = parsedResult.bestTimeAndWeather
      parsedResult.bestTimeAndWeather = `${w.season || "October to April"} • ${w.avgTemp || "20°C"} (${w.proTip || "Pleasant weather"})`
    }

    return NextResponse.json({
      ...parsedResult,
      matchingPackage,
    })
  } catch (error: unknown) {
    console.error("AI Planner API error:", error)
    return NextResponse.json(
      generateLocalFallbackItinerary("Incredible India & Beyond", "5 Days", "Adventure"),
      { status: 200 }
    )
  }
}
