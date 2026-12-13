import { NextRequest, NextResponse, connection } from "next/server"
import { z } from "zod"
import { auth } from "@/auth"
import { readJson } from "@/lib/http"
import { getStoryComments, addStoryComment } from "@/lib/communityStories"

const createCommentSchema = z.object({
  text: z.string().trim().min(1, "Comment text cannot be empty").max(1000),
})

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await connection()
  try {
    const { id } = await params
    if (!id) {
      return NextResponse.json({ error: "Story ID is required" }, { status: 400 })
    }

    const comments = await getStoryComments(id)
    if (comments === null) {
      return NextResponse.json({ error: "Story not found" }, { status: 404 })
    }
    return NextResponse.json({ comments }, { status: 200 })
  } catch (error) {
    console.error("GET /api/stories/[id]/comments error:", error)
    return NextResponse.json({ error: "Failed to fetch comments" }, { status: 500 })
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    if (!id) {
      return NextResponse.json({ error: "Story ID is required" }, { status: 400 })
    }

    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized: Please sign in to comment" },
        { status: 401 }
      )
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = createCommentSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Comment text cannot be empty" },
        { status: 400 }
      )
    }

    const comment = await addStoryComment({
      storyId: id,
      userId: session.user.id,
      text: parsed.data.text,
    })

    if (!comment) {
      return NextResponse.json({ error: "Story not found" }, { status: 404 })
    }

    return NextResponse.json({ success: true, comment }, { status: 201 })
  } catch (error) {
    console.error("POST /api/stories/[id]/comments error:", error)
    return NextResponse.json({ error: "Failed to post comment" }, { status: 500 })
  }
}
