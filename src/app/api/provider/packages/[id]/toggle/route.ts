import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { isUserAdmin } from "@/lib/providerAuth"
import { z } from "zod"
import { readJson } from "@/lib/http"

const toggleSchema = z.object({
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

    const parsed = toggleSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid isActive value" }, { status: 400 })
    }

    const { id } = await params
    const isAdmin = isUserAdmin(session.user.role, session.user.email)

    const provider = isAdmin
      ? null
      : await prisma.provider.findUnique({ where: { userId: session.user.id } })

    if (!isAdmin && !provider) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 })
    }

    if (!isAdmin && parsed.data.isActive && provider!.status !== "VERIFIED") {
      return NextResponse.json({ error: "Provider not verified" }, { status: 403 })
    }

    const pkg = await prisma.package.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(isAdmin ? {} : { providerId: provider!.id }),
      },
    })

    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 })
    }

    if (!isAdmin && parsed.data.isActive && pkg.moderationStatus !== "APPROVED") {
      return NextResponse.json(
        { error: "Package must be approved by Admin before going live" },
        { status: 403 }
      )
    }

    await prisma.package.update({
      where: { id },
      data: { isActive: parsed.data.isActive },
    })

    return NextResponse.json({ success: true, isActive: parsed.data.isActive })
  } catch (error) {
    console.error("Toggle package error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
