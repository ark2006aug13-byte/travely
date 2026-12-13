import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { safeMediaUrlSchema } from "@/lib/urlSecurity"

const createStorySchema = z.object({
  packageId: z.string().trim().min(1),
  title: z.string().trim().min(3).max(200),
  excerpt: z.string().trim().min(5).max(500),
  content: z.string().trim().min(10).max(20000),
  coverImage: safeMediaUrlSchema,
  images: z.array(safeMediaUrlSchema).max(20).optional().default([]),
})

function generateSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim() +
    "-" +
    Date.now()
  )
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const provider = await prisma.provider.findUnique({
      where: { userId: session.user.id },
    })

    if (!provider || provider.status !== "VERIFIED") {
      return NextResponse.json({ error: "Provider not verified" }, { status: 403 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = createStorySchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Missing or invalid fields" },
        { status: 400 }
      )
    }

    const d = parsed.data
    const pkg = await prisma.package.findFirst({
      where: { id: d.packageId, providerId: provider.id, deletedAt: null },
    })

    if (!pkg) {
      return NextResponse.json({ error: "Invalid package selected" }, { status: 400 })
    }

    const story = await prisma.story.create({
      data: {
        providerId: provider.id,
        packageId: d.packageId,
        title: d.title,
        slug: generateSlug(d.title),
        excerpt: d.excerpt,
        content: d.content,
        coverImage: d.coverImage,
        images: d.images,
        isActive: true,
      },
    })

    return NextResponse.json({ storyId: story.id }, { status: 201 })
  } catch (error) {
    console.error("Create story error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const provider = await prisma.provider.findUnique({
      where: { userId: session.user.id },
    })

    if (!provider) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 })
    }

    const stories = await prisma.story.findMany({
      where: { providerId: provider.id },
      include: { package: { select: { title: true, slug: true } } },
      orderBy: { createdAt: "desc" },
    })

    return NextResponse.json({ stories })
  } catch (error) {
    console.error("Get stories error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
