import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { auth } from "@/auth"
import { readJson } from "@/lib/http"
import { deleteCommunityStory, updateCommunityStory } from "@/lib/communityStories"

const updateStorySchema = z.object({
  location: z.string().trim().min(1).max(160).optional(),
  caption: z.string().trim().min(1).max(5000).optional(),
  budget: z.string().trim().max(100).optional(),
  localTip: z.string().trim().max(1000).optional(),
  tags: z.array(z.string().trim().max(40)).max(12).optional(),
})

export async function DELETE(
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
        { error: "Unauthorized: You must be signed in to perform this action" },
        { status: 401 }
      )
    }

    const role = (session.user as { role?: string }).role || "USER"
    const result = await deleteCommunityStory(id, session.user.id, role, session.user.email)

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    return NextResponse.json(
      { success: true, message: "Story deleted successfully", id },
      { status: 200 }
    )
  } catch (error) {
    console.error("DELETE /api/stories/[id] error:", error)
    return NextResponse.json({ error: "Failed to delete story" }, { status: 500 })
  }
}

export async function PATCH(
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
        { error: "Unauthorized: You must be signed in to perform this action" },
        { status: 401 }
      )
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = updateStorySchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid update payload" },
        { status: 400 }
      )
    }

    const role = (session.user as { role?: string }).role || "USER"
    const result = await updateCommunityStory(id, parsed.data, session.user.id, role, session.user.email)

    if (!result.success) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    return NextResponse.json(
      { success: true, message: "Story updated successfully", story: result.story },
      { status: 200 }
    )
  } catch (error) {
    console.error("PATCH /api/stories/[id] error:", error)
    return NextResponse.json({ error: "Failed to update story" }, { status: 500 })
  }
}
