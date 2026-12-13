import { NextRequest, NextResponse, connection } from "next/server"
import { auth } from "@/auth"
import { getUserProfile } from "@/lib/communityStories"

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  await connection()
  try {
    const { userId } = await params
    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    const session = await auth().catch(() => null)
    const profile = await getUserProfile(userId, session?.user?.id || null)

    if (!profile) {
      return NextResponse.json({ error: "User profile not found" }, { status: 404 })
    }

    return NextResponse.json(profile, { status: 200 })
  } catch (error) {
    console.error("GET /api/users/[userId]/profile error:", error)
    return NextResponse.json({ error: "Failed to fetch profile" }, { status: 500 })
  }
}
