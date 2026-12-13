import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { isUserAdmin } from "@/lib/providerAuth"
import { z } from "zod"
import { readJson } from "@/lib/http"

const toggleStorySchema = z.object({
  isActive: z.boolean(),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = toggleStorySchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid isActive value" }, { status: 400 })
    }

    const { id } = await params
    const isAdmin = isUserAdmin(session.user.role, session.user.email)

    const provider = isAdmin
      ? null
      : await prisma.provider.findUnique({ where: { userId: session.user.id } })

    if (!isAdmin && (!provider || provider.status !== "VERIFIED")) {
      return NextResponse.json(
        { error: "Forbidden: Verified provider access required" },
        { status: 403 }
      )
    }

    const story = await prisma.story.findFirst({
      where: { id, ...(isAdmin ? {} : { providerId: provider!.id }) },
    })

    if (!story) {
      return NextResponse.json({ error: "Story not found" }, { status: 404 })
    }

    await prisma.story.update({
      where: { id },
      data: { isActive: parsed.data.isActive },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Toggle story error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
