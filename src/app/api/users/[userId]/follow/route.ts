import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { toggleUserFollow } from "@/lib/communityStories"

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params
    if (!userId) {
      return NextResponse.json({ error: "Target user ID is required" }, { status: 400 })
    }

    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Unauthorized: Please sign in to follow travelers" },
        { status: 401 }
      )
    }

    const result = await toggleUserFollow(userId, session.user.id)
    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to update follow status" },
        { status: result.status || 400 }
      )
    }

    return NextResponse.json(result, { status: 200 })
  } catch (error) {
    console.error("POST /api/users/[userId]/follow error:", error)
    return NextResponse.json({ error: "Failed to toggle follow status" }, { status: 500 })
  }
}
