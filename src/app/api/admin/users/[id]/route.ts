import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { isAdminRole } from "@/lib/authRoles"

const updateUserSchema = z.object({
  role: z.enum(["USER", "PROVIDER", "ADMIN"]),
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
    if (!isAdminRole(session.user.role)) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = updateUserSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 })
    }

    const { id } = await params

    if (id === session.user.id && !isAdminRole(parsed.data.role)) {
      return NextResponse.json(
        { error: "Cannot demote your own admin account" },
        { status: 400 }
      )
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: { role: parsed.data.role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    })

    return NextResponse.json({ success: true, user: updatedUser })
  } catch (error) {
    console.error("Admin user update error:", error)
    return NextResponse.json({ error: "Failed to update user" }, { status: 500 })
  }
}
