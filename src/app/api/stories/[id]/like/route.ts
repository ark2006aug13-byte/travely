import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { toggleStoryLike } from "@/lib/communityStories"

export async function POST(
  _req: NextRequest,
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
        { error: "Unauthorized: Please sign in to like stories" },
        { status: 401 }
      )
    }

    const result = await toggleStoryLike(id, session.user.id)
    if (!result.success) {
      return NextResponse.json({ error: "Story not found" }, { status: 404 })
    }

    return NextResponse.json(result, { status: 200 })
  } catch (error) {
    console.error("POST /api/stories/[id]/like error:", error)
    return NextResponse.json({ error: "Failed to toggle like" }, { status: 500 })
  }
}
