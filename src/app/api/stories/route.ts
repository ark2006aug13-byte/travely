import { NextRequest, NextResponse, connection } from "next/server"
import { z } from "zod"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { readJson } from "@/lib/http"
import { isUserAdmin } from "@/lib/providerAuth"
import {
  fetchCommunityStories,
  createCommunityStory,
  isSafeStoryMediaUrl,
  type StoryMedia,
} from "@/lib/communityStories"

const storyMediaSchema = z
  .object({
    type: z.enum(["image", "video"]).optional().default("image"),
    url: z.string().trim().min(1, "Media URL is required"),
  })
  .refine((m) => isSafeStoryMediaUrl(m.url, m.type), {
    message:
      "Unsafe or invalid media URL. Use https://, http://, a local / path, or a valid base64 image/video data URL (max 5MB).",
  })

const safeOptionalStoryUrlSchema = z
  .string()
  .trim()
  .refine((url) => isSafeStoryMediaUrl(url), {
    message:
      "Unsafe or invalid media URL. Use https://, http://, a local / path, or a valid base64 image/video data URL (max 5MB).",
  })

const createStorySchema = z.object({
  location: z.string().trim().min(1, "Location is required to publish your travel story").max(160),
  caption: z.string().trim().min(1, "A story caption/experience description is required").max(5000),
  title: z.string().trim().max(180).optional(),
  media: z.array(storyMediaSchema).min(1, "At least one photo or video is required").max(10),
  coverImage: safeOptionalStoryUrlSchema.optional(),
  images: z.array(safeOptionalStoryUrlSchema).max(10).optional(),
  packageRefId: z.string().trim().max(100).optional(),
  userBadge: z.enum(["Verified Traveler", "Local Guide"]).optional(),
  budget: z.string().trim().max(100).optional(),
  localTip: z.string().trim().max(1000).optional(),
  tags: z.array(z.string().trim().max(40)).max(12).optional(),
})

export async function GET(req: NextRequest) {
  await connection()
  try {
    const session = await auth().catch(() => null)
    const { searchParams } = new URL(req.url)
    const rawPage = parseInt(searchParams.get("page") || "1", 10)
    const rawLimit = parseInt(searchParams.get("limit") || "10", 10)
    const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1
    const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(50, rawLimit) : 10
    const sort = searchParams.get("sort") === "trending" ? "trending" : "latest"
    const search = searchParams.get("search") || undefined

    const result = await fetchCommunityStories({
      page,
      limit,
      sort,
      search,
      currentUserId: session?.user?.id || null,
    })
    return NextResponse.json(result, { status: 200 })
  } catch (error) {
    console.error("GET /api/stories error:", error)
    return NextResponse.json({ error: "Failed to fetch stories" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized: Please sign in to publish a story" },
        { status: 401 }
      )
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = createStorySchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid story payload",
          issues: parsed.error.issues,
        },
        { status: 400 }
      )
    }

    const data = parsed.data
    const validMedia: StoryMedia[] = data.media.map((m) => ({
      type: m.type === "video" ? "video" : "image",
      url: m.url,
    }))

    // Prevent badge spoofing: only Admin or VERIFIED Provider can post as "Local Guide"
    const isAdmin = isUserAdmin(session.user.role, session.user.email)
    const verifiedProvider = isAdmin
      ? null
      : await prisma.provider.findUnique({
          where: { userId: session.user.id },
          select: { id: true, status: true },
        })
    const canBeLocalGuide = isAdmin || verifiedProvider?.status === "VERIFIED"
    const assignedBadge: "Verified Traveler" | "Local Guide" =
      canBeLocalGuide && data.userBadge === "Local Guide"
        ? "Local Guide"
        : "Verified Traveler"

    const newStory = await createCommunityStory({
      userId: session.user.id,
      userBadge: assignedBadge,
      location: data.location,
      media: validMedia,
      caption: data.caption,
      title: data.title,
      packageRefId: data.packageRefId,
      budget: data.budget,
      localTip: data.localTip,
      tags: data.tags,
    })

    return NextResponse.json(newStory, { status: 201 })
  } catch (error) {
    console.error("POST /api/stories error:", error)
    return NextResponse.json({ error: "Failed to publish story" }, { status: 500 })
  }
}
