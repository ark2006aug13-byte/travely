import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import Groq from "groq-sdk"

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

const FAQ_CONTEXT = `
TRAVELY PLATFORM FACTS:
- Payments are processed via Razorpay (test mode).
- A 2% platform fee is added to every booking.
- Bookings start as PENDING, providers mark them CONFIRMED or REJECTED.
- Reviews can only be left after a booking is marked COMPLETED.
- To become a provider, go to /become-provider and submit a form for admin review.
- Users can browse without an account, but must sign in to book.
- For refund/cancellation, check the package's specific policy or contact support.
`

const tools = [
  {
    type: "function" as const,
    function: {
      name: "search_packages",
      description: "Search travel packages by destination, category, budget, or duration.",
      parameters: {
        type: "object",
        properties: {
          destination: { type: "string", description: "Destination or city name" },
          category: {
            type: "string",
            description: "Type of trip (e.g., ADVENTURE, BEACH, etc.)",
          },
          maxBudget: { type: "number", description: "Maximum price per person in INR" },
          maxDuration: { type: "number", description: "Maximum trip duration in days" },
        },
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "get_my_bookings",
      description: "Fetch the logged-in user's bookings.",
      parameters: { type: "object", properties: {} },
    },
  },
]

async function searchPackages(args: any) {
  const where: any = { isActive: true }

  if (args.destination && args.destination.trim() !== "") {
    where.OR = [
      { destination: { contains: args.destination, mode: "insensitive" } },
      { country: { contains: args.destination, mode: "insensitive" } },
      { title: { contains: args.destination, mode: "insensitive" } },
    ]
  }

  if (args.category && args.category.trim() !== "") {
    where.category = args.category
  }
  
  if (args.maxBudget && args.maxBudget > 0) where.pricePerPerson = { lte: Number(args.maxBudget) }
  if (args.maxDuration && args.maxDuration > 0) where.durationDays = { lte: Number(args.maxDuration) }

  const packages = await prisma.package.findMany({
    where,
    select: { title: true, slug: true, destination: true, country: true, category: true, durationDays: true, pricePerPerson: true, avgRating: true },
    orderBy: { avgRating: "desc" },
    take: 5,
  })

  return packages.map((p) => ({ ...p, pricePerPerson: Number(p.pricePerPerson), url: `/packages/${p.slug}` }))
}

async function getMyBookings(userId: string) {
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: { package: { select: { title: true } }, availableDate: true },
    orderBy: { createdAt: "desc" },
    take: 5,
  })

  return bookings.map((b) => ({
    package: b.package.title,
    status: b.status,
    travelDate: b.availableDate.startDate.toISOString().split("T")[0],
    totalAmount: Number(b.totalAmount),
  }))
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    const userId = session?.user?.id
    const { messages, packageContext } = await req.json()
    const systemPrompt = `You are Travely's helpful travel assistant.
    ${userId ? "" : "The current user is a GUEST. If they ask about bookings, tell them to log in."}
    ${FAQ_CONTEXT}
    ${packageContext ? `Context: User is viewing ${JSON.stringify(packageContext)}.` : ""}
    - Be concise (2-4 sentences).
    - If recommending packages, mention price and link.
    - Use tools for data; never invent package details.`

    // ── Local Fallback Chatbot Generator ──
    const getLocalResponse = async (userQuery: string): Promise<string> => {
      const query = userQuery.toLowerCase()
      if (query.includes("beach") || query.includes("packages") || query.includes("recommend") || query.includes("trip") || query.includes("find") || query.includes("suggest")) {
        try {
          const pkgs = await searchPackages({ destination: "" })
          if (pkgs.length > 0) {
            return `Here are some handpicked travel packages for you:\n` + 
              pkgs.map(p => `- ${p.title} (${p.durationDays} days): ${p.url} (Rating: ${p.avgRating.toFixed(1)}, starting from ₹${p.pricePerPerson})`).join("\n")
          }
        } catch {}
        return "I'm currently unable to retrieve packages right now, but feel free to search them using the Search Bar above!"
      }
      if (query.includes("booking") || query.includes("status")) {
        if (!userId) {
          return "To check your trip bookings, please Sign In to your account first!"
        }
        try {
          const bookings = await getMyBookings(userId)
          if (bookings.length > 0) {
            return "Here are your recent bookings:\n" + 
              bookings.map(b => `- ${b.package}: ${b.status} (Travel Date: ${b.travelDate}, Amount: ₹${b.totalAmount.toLocaleString("en-IN")})`).join("\n")
          }
        } catch {}
        return "You have no bookings yet. Go to the Packages section to book your next trip!"
      }
      if (query.includes("payment") || query.includes("refund")) {
        return "Payments on Travely are safely processed via Razorpay (test mode). A standard 2% platform fee applies to all bookings. Reviews can be left after trip completion."
      }
      if (query.includes("provider") || query.includes("become")) {
        return "To list packages and stories, you can register as a provider by going to /become-provider and submitting your details for admin approval."
      }
      return "Hi! I am your Travely Assistant. I can help you search packages, review booking statuses, or answer platform queries. Try asking 'Show me packages' or 'How do bookings work'!"
    }

    const lastUserMsg = messages[messages.length - 1]?.content || ""

    if (!process.env.GROQ_API_KEY || process.env.GROQ_API_KEY.trim() === "") {
      const localReply = await getLocalResponse(lastUserMsg)
      return NextResponse.json({ message: localReply })
    }

    try {
      const completion = await groq.chat.completions.create({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        tools,
        tool_choice: "auto",
        temperature: 0.2,
      })

      const responseMessage = completion.choices[0].message

      if (responseMessage.tool_calls && responseMessage.tool_calls.length > 0) {
        const toolResults = await Promise.all(
          responseMessage.tool_calls.map(async (toolCall) => {
            const args = JSON.parse(toolCall.function.arguments)
            let result
            
            try {
              if (toolCall.function.name === "search_packages") {
                result = await searchPackages(args)
              } else if (toolCall.function.name === "get_my_bookings") {
                result = userId ? await getMyBookings(userId) : { error: "Log in first." }
              } else {
                result = { error: "Tool not recognized." }
              }
            } catch (dbError) {
              console.error("Tool execution failed:", dbError)
              result = { error: "Database temporarily unreachable." }
            }
            
            return {
              tool_call_id: toolCall.id,
              role: "tool" as const,
              name: toolCall.function.name,
              content: JSON.stringify(result),
            }
          })
        )

        const followUp = await groq.chat.completions.create({
          model: "llama-3.3-70b-versatile",
          messages: [{ role: "system", content: systemPrompt }, ...messages, responseMessage, ...toolResults],
          temperature: 0.2,
        })

        return NextResponse.json({ message: followUp.choices[0].message.content })
      }

      return NextResponse.json({ message: responseMessage.content })
    } catch (groqErr) {
      console.error("Groq API failed, falling back to local handler:", groqErr)
      const localReply = await getLocalResponse(lastUserMsg)
      return NextResponse.json({ message: localReply })
    }
  } catch (error) {
    console.error("Chatbot API error:", error)
    return NextResponse.json({ error: "Chatbot service unavailable." }, { status: 500 })
  }
}