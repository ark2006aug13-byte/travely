import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { packages as fallbackPackages } from "@/data/packages"
import Groq from "groq-sdk"
import { z } from "zod"
import {
  POSITIVE_TRUST_LINE,
  extractBudget,
  generateConciergeResponse,
} from "@/lib/aiConciergeEngine"

export interface RecommendedPackage {
  id: string
  title: string
  slug: string
  destination: string
  country?: string
  category?: string
  durationDays: number
  pricePerPerson: number
  avgRating: number
  totalReviews?: number
  imageUrl: string
  url: string
}

interface CachedCatalogItem {
  pkg: RecommendedPackage
  searchText: string
  destText: string
  categoryUpper: string
}

const CATALOG_CACHE_TTL_MS = 60_000
let cachedCatalog: CachedCatalogItem[] | null = null
let cachedCatalogExpiresAt = 0
let inflightCatalogPromise: Promise<CachedCatalogItem[]> | null = null

function getValidImageUrl(images?: string[], destination?: string): string {
  const valid = images?.find(
    (img) =>
      img &&
      (img.startsWith("http://") || img.startsWith("https://")) &&
      !img.includes("drive.google.com")
  )
  if (valid) return valid

  const dest = (destination || "").toLowerCase()
  if (dest.includes("rishi")) return "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=800"
  if (dest.includes("kerala")) return "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800"
  if (dest.includes("maldives")) return "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800"
  if (dest.includes("bali")) return "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800"
  if (dest.includes("manali") || dest.includes("himachal") || dest.includes("spiti")) {
    return "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800"
  }
  if (dest.includes("rajasthan") || dest.includes("jaipur")) {
    return "https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800"
  }
  if (dest.includes("goa")) return "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800"
  if (dest.includes("ladakh")) return "https://images.unsplash.com/photo-1598524369660-c2f10fc5e4ec?w=800"
  if (dest.includes("corbett")) return "https://images.unsplash.com/photo-1549366021-9f761d450615?w=800"
  return "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800"
}

function toCachedCatalogItem(raw: {
  id: string
  title: string
  slug: string
  destination: string
  country: string
  category: string
  durationDays: number
  pricePerPerson: number | { toNumber(): number }
  avgRating: number | { toNumber(): number }
  images?: string[]
  description?: string
}): CachedCatalogItem {
  const numericRating = Number(raw.avgRating)
  const pkg: RecommendedPackage = {
    id: raw.id,
    title: raw.title,
    slug: raw.slug,
    destination: raw.destination,
    country: raw.country,
    category: raw.category,
    durationDays: raw.durationDays,
    pricePerPerson: Number(raw.pricePerPerson),
    avgRating: numericRating > 0 ? numericRating : 4.8,
    imageUrl: getValidImageUrl(raw.images, raw.destination),
    url: `/packages/${raw.slug}`,
  }
  return {
    pkg,
    destText: `${raw.destination} ${raw.country} ${raw.title}`.toLowerCase(),
    searchText: `${raw.title} ${raw.destination} ${raw.country} ${raw.description || ""}`.toLowerCase(),
    categoryUpper: raw.category.toUpperCase(),
  }
}

async function getCachedPackageCatalog(): Promise<CachedCatalogItem[]> {
  const now = Date.now()
  if (cachedCatalog && now < cachedCatalogExpiresAt) {
    return cachedCatalog
  }
  if (inflightCatalogPromise) {
    return inflightCatalogPromise
  }

  inflightCatalogPromise = (async () => {
    try {
      const dbPkgs = await prisma.package.findMany({
        where: {
          isActive: true,
          deletedAt: null,
          moderationStatus: "APPROVED",
          provider: { status: "VERIFIED" },
        },
        select: {
          id: true,
          title: true,
          slug: true,
          destination: true,
          country: true,
          category: true,
          durationDays: true,
          pricePerPerson: true,
          avgRating: true,
          images: true,
          description: true,
        },
        orderBy: { avgRating: "desc" },
      })

      const entries =
        dbPkgs && dbPkgs.length > 0
          ? dbPkgs.map(toCachedCatalogItem)
          : fallbackPackages.map(toCachedCatalogItem)

      cachedCatalog = entries
      cachedCatalogExpiresAt = Date.now() + CATALOG_CACHE_TTL_MS
      return entries
    } catch (err) {
      console.error("Prisma catalog cache refresh error, using static fallback:", err)
      const fallbackEntries = fallbackPackages.map(toCachedCatalogItem)
      cachedCatalog = fallbackEntries
      cachedCatalogExpiresAt = Date.now() + CATALOG_CACHE_TTL_MS
      return fallbackEntries
    } finally {
      inflightCatalogPromise = null
    }
  })()

  return inflightCatalogPromise
}

function filterCatalogInMemory(
  catalog: CachedCatalogItem[],
  options: {
    category?: string
    destination?: string
    keyword?: string
    maxPrice?: number
    limit?: number
  }
): RecommendedPackage[] {
  const limit = options.limit || 3
  const catUpper = options.category?.trim().toUpperCase()
  const destLower = options.destination?.trim().toLowerCase()
  const kwLower = options.keyword?.trim().toLowerCase()
  const maxPrice = options.maxPrice && options.maxPrice > 0 ? options.maxPrice : undefined

  const matches: RecommendedPackage[] = []
  for (const item of catalog) {
    if (catUpper && item.categoryUpper !== catUpper && !item.categoryUpper.includes(catUpper)) {
      continue
    }
    if (destLower && !item.destText.includes(destLower)) {
      continue
    }
    if (kwLower && !item.searchText.includes(kwLower)) {
      continue
    }
    if (maxPrice !== undefined && item.pkg.pricePerPerson > maxPrice) {
      continue
    }
    matches.push(item.pkg)
    if (matches.length >= limit) break
  }
  return matches
}

function resolvePackagesFromCatalog(
  catalog: CachedCatalogItem[],
  opts: {
    destination?: string
    category?: string
    keyword?: string
    maxPrice?: number
  }
): RecommendedPackage[] {
  const exact = filterCatalogInMemory(catalog, { ...opts, limit: 3 })
  if (exact.length > 0) return exact

  if (opts.maxPrice && (opts.destination || opts.keyword || opts.category)) {
    const relaxedPrice = filterCatalogInMemory(catalog, {
      destination: opts.destination,
      category: opts.category,
      keyword: opts.keyword,
      limit: 3,
    })
    if (relaxedPrice.length > 0) return relaxedPrice
  }

  if (opts.destination && opts.category) {
    const byDest = filterCatalogInMemory(catalog, {
      destination: opts.destination,
      limit: 3,
    })
    if (byDest.length > 0) return byDest
  }

  return filterCatalogInMemory(catalog, { limit: 3 })
}

const FAQ_CONTEXT = `
TRAVELYTRIP PLATFORM FACTS:
- Payments are safely processed via Razorpay (test mode).
- ${POSITIVE_TRUST_LINE}
- Bookings start as PENDING, providers mark them CONFIRMED or REJECTED.
- Free cancellation up to 7 days before departure (100% full refund).
- 50% refund between 2–6 days before departure with zero hidden charges.
- Reviews can only be left after a booking is marked COMPLETED.
- To become a provider, go to /become-provider and submit a form for admin review.
- Support Hotline: +91 98765 43210 (24/7 Phone & WhatsApp).
`

const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(3000),
})

const chatRequestSchema = z.object({
  messages: z.array(chatMessageSchema).min(1).max(30),
  packageContext: z.any().optional(),
})

// Sliding-window rate limit: max 30 requests per 60s per IP/user
const chatRateLimits = new Map<string, number[]>()

function isChatRateLimited(identifier: string): boolean {
  const now = Date.now()
  const windowMs = 60 * 1000
  const prev = chatRateLimits.get(identifier) || []
  const recent = prev.filter((ts) => now - ts < windowMs)
  if (recent.length >= 30) {
    chatRateLimits.set(identifier, recent)
    return true
  }
  recent.push(now)
  chatRateLimits.set(identifier, recent)
  if (chatRateLimits.size > 5000) {
    for (const [key, timestamps] of chatRateLimits.entries()) {
      if (timestamps.every((ts) => now - ts >= windowMs)) {
        chatRateLimits.delete(key)
      }
    }
  }
  return false
}

interface SmartAdvisorResult {
  deterministic: boolean
  message: string
  packages?: RecommendedPackage[]
  chips?: string[]
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null)
    const parsed = chatRequestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid messages payload format" }, { status: 400 })
    }

    const { messages } = parsed.data
    const recentMessages = messages.slice(-10)
    const lastUserMsg = recentMessages[recentMessages.length - 1]?.content || ""
    const query = lastUserMsg.toLowerCase().trim()

    const forwardedIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip")?.trim() ||
      null
    const needsAuth = !forwardedIp || /\b(booking|status|reservation)\b/.test(query)
    const session = needsAuth ? await auth() : null
    const userId = session?.user?.id
    const rateIdentifier = forwardedIp || userId || "anonymous-client"

    if (isChatRateLimited(rateIdentifier)) {
      return NextResponse.json(
        { error: "Too many messages sent. Please wait a moment before sending more." },
        { status: 429 }
      )
    }

    const conciergeResult = generateConciergeResponse(lastUserMsg)
    const maxBudget = extractBudget(lastUserMsg)

    const isInitialSuggest =
      query === "suggest a trip for me" ||
      query === "suggest a trip" ||
      query === "✨ suggest a trip for me" ||
      query.includes("suggest a trip") ||
      query.includes("suggest me a trip") ||
      query.includes("plan a trip") ||
      query.includes("where should i go") ||
      query.includes("help me choose") ||
      (query.includes("suggest") &&
        !query.includes("beach") &&
        !query.includes("mountain") &&
        !query.includes("trek") &&
        !query.includes("under"))

    const getSmartAdvisorResponse = async (q: string): Promise<SmartAdvisorResult> => {
      // 1. Initial Qualifying Flow
      if (isInitialSuggest) {
        return {
          deterministic: true,
          message: `I'd love to help craft your ideal getaway! Tell me what vibe or trip style you have in mind:\n\n${POSITIVE_TRUST_LINE}`,
          chips: [
            "🏖️ 3 Days in Goa under ₹12k",
            "⛰️ Weekend Rishikesh rafting",
            "❄️ 5 Days Kashmir with parents",
            "💍 Honeymoon in Bali",
            "🏰 Heritage & Culture",
            "✨ Under ₹20,000",
          ],
        }
      }

      // 2. Cancellation & Refund Policy (no DB hit needed)
      if (/refund|cancel|cancellation|policy|fee/.test(q)) {
        return {
          deterministic: true,
          message: `Cancellation & Refund Policy on Travelytrip:\n\n• Free cancellation up to 7 days before departure (100% full refund).\n• 50% Partial Refund between 2–6 days before departure.\n• ${POSITIVE_TRUST_LINE}\n• To initiate a cancellation, go to your Bookings tab or contact our 24/7 team.`,
          chips: ["View My Bookings", "📞 Talk to Support", "✨ Suggest a trip for me"],
        }
      }

      // 3. Human Support / Call / WhatsApp (no DB hit needed)
      if (/human|specialist|agent|phone|call|whatsapp|support|contact|hotline/.test(q)) {
        return {
          deterministic: true,
          message:
            "Our 24/7 Travel Experience Specialists are ready to assist you!\n\n📞 Direct Hotline: +91 98765 43210\n💬 WhatsApp Support: Tap below to chat 1-on-1 with a certified trip designer.\n\nWe can customize your itinerary, manage group bookings, or assist with instant confirmations.",
          chips: [
            "📞 Call Support (+91 98765 43210)",
            "💬 WhatsApp Support",
            "✨ Suggest a trip for me",
          ],
        }
      }

      // 4. Bookings Status
      if (/booking|status|reservation/.test(q)) {
        if (!userId) {
          return {
            deterministic: true,
            message:
              "To check your active trip bookings and access confirmed vouchers, please Sign In to your account.",
            chips: ["Sign In", "Explore Packages", "✨ Suggest a trip for me"],
          }
        }
        try {
          const bookings = await prisma.booking.findMany({
            where: { userId },
            include: { package: { select: { title: true, slug: true } }, availableDate: true },
            orderBy: { createdAt: "desc" },
            take: 3,
          })
          if (bookings.length > 0) {
            const listText = bookings
              .map(
                (b) =>
                  `• ${b.package.title}: Status ${b.status} (Travel Date: ${
                    b.availableDate?.startDate?.toISOString()?.split("T")[0] || "Upcoming"
                  }, Total: ₹${Number(b.totalAmount).toLocaleString("en-IN")})`
              )
              .join("\n")
            return {
              deterministic: true,
              message: `Here are your recent bookings:\n\n${listText}\n\nYou can view full details in your Bookings tab.`,
              chips: ["View My Bookings", "Explore Packages", "📞 Talk to Support"],
            }
          }
        } catch (e) {
          console.error("Failed to query bookings:", e)
        }
        return {
          deterministic: true,
          message:
            "You don't have any bookings yet. Browse our curated packages to plan your next journey!",
          chips: ["✨ Suggest a trip for me", "Explore Packages", "📞 Talk to Support"],
        }
      }

      // 5. Provider Onboarding (no DB hit needed)
      if (/provider|become|host|partner/.test(q)) {
        return {
          deterministic: true,
          message:
            "To become a certified Travelytrip provider and list your tours or adventures, go to /become-provider and submit your details. Our partnerships team verifies applications within 24 hours.",
          chips: ["Go to Provider Portal", "Explore Packages", "✨ Suggest a trip for me"],
        }
      }

      // Warm 60s cached catalog once for all package/destination/budget queries (<1ms on cache hit)
      const catalog = await getCachedPackageCatalog()

      // 6. Mountain & Trekking Vibe
      if (/mountain|trek|snow|himalaya|spiti|manali|ladakh/.test(q)) {
        const dest = q.includes("ladakh") ? "ladakh" : "himachal"
        const pkgs = resolvePackagesFromCatalog(catalog, {
          destination: dest,
          maxPrice: maxBudget,
        })
        return {
          deterministic: true,
          message: `Breathtaking alpine vistas, misty pine valleys, and fresh mountain air! Here are our premier mountain & trekking expeditions:\n\n${POSITIVE_TRUST_LINE}`,
          packages: pkgs,
          chips: [
            "Under ₹20,000",
            "🛶 Adventure & River Rafting",
            "🏖️ Switch to Beach & Relax",
            "📞 Talk to Support",
          ],
        }
      }

      // 7. Beach & Relax Vibe (respects Goa / Maldives / Bali / Kerala + maxBudget)
      if (/beach|tropical|coastal|island|maldives|goa|kerala|ocean/.test(q)) {
        const matchedDestination = q.includes("goa")
          ? "goa"
          : q.includes("maldives")
            ? "maldives"
            : q.includes("bali")
              ? "bali"
              : q.includes("kerala")
                ? "kerala"
                : undefined

        const pkgs = resolvePackagesFromCatalog(catalog, {
          destination: matchedDestination,
          category: matchedDestination ? undefined : "BEACH",
          maxPrice: maxBudget,
        })
        const destinationTitle = matchedDestination
          ? matchedDestination.charAt(0).toUpperCase() + matchedDestination.slice(1)
          : "Beach & Coastal"

        return {
          deterministic: true,
          message: `Sun-kissed coastlines and effortless ocean getaways! Here are our top handpicked ${destinationTitle} retreats:\n\n${POSITIVE_TRUST_LINE}`,
          packages: pkgs,
          chips: [
            "✈️ Add Flights",
            "💑 Couple Special",
            "🏔️ Switch to Mountain Trek",
            "📞 Talk to Support",
          ],
        }
      }

      // 8. Adventure & River Rafting
      if (/rafting|adventure|camping|wildlife|safari|corbett|rishikesh/.test(q)) {
        const matchedAdvDest = q.includes("corbett")
          ? "uttarakhand"
          : q.includes("rishikesh") || q.includes("rafting")
            ? "rishikesh"
            : undefined

        const pkgs = resolvePackagesFromCatalog(catalog, {
          destination: matchedAdvDest,
          category: matchedAdvDest ? undefined : "ADVENTURE",
          maxPrice: maxBudget,
        })
        return {
          deterministic: true,
          message: `Get ready for an adrenaline rush! Here are our premier white-water rafting, camping, and outdoor adventure getaways:\n\n${POSITIVE_TRUST_LINE}`,
          packages: pkgs,
          chips: [
            "Under ₹10,000",
            "⛰️ Weekend Rishikesh rafting",
            "🏔️ Mountain Trek",
            "📞 Talk to Support",
          ],
        }
      }

      // 9. Heritage & Culture
      if (/heritage|culture|cultural|rajasthan|jaipur|spiritual|varanasi|temple|kedarnath/.test(q)) {
        const matchedCultureDest = q.includes("kedarnath") ? "uttarakhand" : "rajasthan"
        const pkgs = resolvePackagesFromCatalog(catalog, {
          destination: matchedCultureDest,
          maxPrice: maxBudget,
        })
        return {
          deterministic: true,
          message: `Immerse yourself in royal majesty, centuries of history, and spiritual grandeur! Here are our signature cultural journeys:\n\n${POSITIVE_TRUST_LINE}`,
          packages: pkgs,
          chips: [
            "Rajasthan Royalty",
            "Under ₹25,000",
            "🏖️ Beach & Relax",
            "📞 Talk to Support",
          ],
        }
      }

      // 10. Romantic / Couple / Honeymoon
      if (/romantic|couple|honeymoon|bali/.test(q)) {
        const matchedRomanticDest = q.includes("bali")
          ? "bali"
          : q.includes("goa")
            ? "goa"
            : q.includes("kerala")
              ? "kerala"
              : q.includes("maldives")
                ? "maldives"
                : undefined

        const pkgs = resolvePackagesFromCatalog(catalog, {
          destination: matchedRomanticDest,
          category: matchedRomanticDest ? undefined : "HONEYMOON",
          maxPrice: maxBudget,
        })
        return {
          deterministic: true,
          message: `Secluded villas, sunset cruises, and romantic escapes crafted for two:\n\n${POSITIVE_TRUST_LINE}`,
          packages: pkgs,
          chips: [
            "💍 Honeymoon in Bali",
            "Maldives Honeymoon",
            "Kerala Houseboats",
            "📞 Talk to Support",
          ],
        }
      }

      // 11. Kashmir & Custom Cities handled directly by AI Concierge Engine
      if (/kashmir|srinagar|gulmarg|udaipur|coorg|pondicherry|ooty|darjeeling|gokarna|meghalaya|shillong|andaman|vietnam|thailand|dubai/.test(q)) {
        const { plan } = conciergeResult
        const card = plan.packageCard
        return {
          deterministic: true,
          message: `${plan.intro}\n\n${plan.bullets.map((b) => `• ${b}`).join("\n")}\n\n${POSITIVE_TRUST_LINE}`,
          packages: [
            {
              id: card.id,
              title: card.title,
              slug: card.slug,
              destination: card.location,
              durationDays: card.durationDays,
              pricePerPerson: card.pricePerPerson,
              avgRating: card.avgRating,
              imageUrl: card.imageUrl,
              url: card.url,
            },
          ],
          chips: plan.modifierChips,
        }
      }

      // 12. Budget Queries
      if (maxBudget !== undefined || /budget|cheap|affordable/.test(q)) {
        const budgetLimit = maxBudget ?? 25000
        const pkgs = resolvePackagesFromCatalog(catalog, { maxPrice: budgetLimit })
        return {
          deterministic: true,
          message: `Here are our best-value, top-rated travel packages under ₹${budgetLimit.toLocaleString(
            "en-IN"
          )}:\n\n${POSITIVE_TRUST_LINE}`,
          packages: pkgs,
          chips: [
            "🏖️ 3 Days in Goa under ₹12k",
            "⛰️ Weekend Rishikesh rafting",
            "🏔️ Mountain Trek",
            "📞 Talk to Support",
          ],
        }
      }

      // 13. Specific Catalog Destination Lookups
      const destinations = [
        "kerala",
        "bali",
        "ladakh",
        "goa",
        "corbett",
        "manali",
        "singapore",
        "rishikesh",
        "rajasthan",
      ]
      for (const dest of destinations) {
        if (q.includes(dest)) {
          const pkgs = resolvePackagesFromCatalog(catalog, {
            destination: dest,
            maxPrice: maxBudget,
          })
          return {
            deterministic: true,
            message: `Here are our featured travel experiences in ${
              dest.charAt(0).toUpperCase() + dest.slice(1)
            }:\n\n${POSITIVE_TRUST_LINE}`,
            packages: pkgs,
            chips: ["✨ Suggest a trip for me", "Under ₹25,000", "📞 Talk to Support"],
          }
        }
      }

      // 14. Open-ended Fallback (allows optional Groq conversational answer if configured)
      return {
        deterministic: false,
        message:
          "Hi! I am your Travelytrip AI Advisor. I can recommend curated travel packages, clarify booking & cancellation policies, or connect you with our experience specialists. How can I help you travel today?",
        chips: [
          "🏖️ 3 Days in Goa under ₹12k",
          "⛰️ Weekend Rishikesh rafting",
          "❄️ 5 Days Kashmir with parents",
          "💍 Honeymoon in Bali",
          "📞 Talk to Support",
        ],
      }
    }

    // Short-circuit deterministic destination/budget/policy/vibe/concierge queries BEFORE any external Groq RTT
    const smartResult = await getSmartAdvisorResponse(query)

    if (
      smartResult.deterministic ||
      !process.env.GROQ_API_KEY ||
      process.env.GROQ_API_KEY.trim() === ""
    ) {
      return NextResponse.json({
        message: smartResult.message,
        packages: smartResult.packages,
        chips: smartResult.chips,
        plan: conciergeResult.plan,
        typingLabel: conciergeResult.typingLabel,
      })
    }

    // Open-ended general conversation only: call Groq with compact FAQ context
    try {
      const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
      const modelName = process.env.GROQ_MODEL || "openai/gpt-oss-120b"

      const systemPrompt = `You are Travelytrip's friendly, high-conversion travel advisor.
${FAQ_CONTEXT}
- Always be warm, helpful, and concise (2-3 sentences).
- Highlight zero hidden charges, ₹999 slot reservation, and Free cancellation up to 7 days before departure.
- If recommending packages or trip styles, invite the user to check available packages.`

      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 12_000)
      let completion
      try {
        completion = await groq.chat.completions.create(
          {
            model: modelName,
            messages: [{ role: "system", content: systemPrompt }, ...recentMessages],
            temperature: 0.3,
          },
          { signal: controller.signal }
        )
      } finally {
        clearTimeout(timeoutId)
      }

      let rawContent = completion.choices[0]?.message?.content || ""
      rawContent = rawContent.replace(/[\u202F\u00A0\u200B]/g, " ").trim()

      return NextResponse.json({
        message: rawContent || smartResult.message,
        packages: smartResult.packages,
        chips: smartResult.chips,
        plan: conciergeResult.plan,
        typingLabel: conciergeResult.typingLabel,
      })
    } catch (groqErr) {
      console.error("Groq API error, using smart advisor fallback:", groqErr)
      return NextResponse.json({
        message: smartResult.message,
        packages: smartResult.packages,
        chips: smartResult.chips,
        plan: conciergeResult.plan,
        typingLabel: conciergeResult.typingLabel,
      })
    }
  } catch (error) {
    console.error("Chatbot API error:", error)
    return NextResponse.json({ error: "Chatbot service unavailable." }, { status: 500 })
  }
}
