import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { ensureVerifiedProvider } from "@/lib/providerAuth"
import { isAdminRole } from "@/lib/authRoles"

const switchRoleSchema = z.object({
  role: z.enum(["USER", "PROVIDER"]),
})

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parseResult = switchRoleSchema.safeParse(parsedBody.data)
    if (!parseResult.success) {
      return NextResponse.json(
        { error: "Invalid role specified. Must be USER or PROVIDER." },
        { status: 400 }
      )
    }

    const targetRole = parseResult.data.role

    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, name: true, email: true, phone: true, role: true },
    })

    if (!currentUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const isAdmin = isAdminRole(currentUser.role)

    if (targetRole === "PROVIDER") {
      const existingProvider = await prisma.provider.findUnique({
        where: { userId: currentUser.id },
        select: { id: true, status: true },
      })

      const isVerified = existingProvider?.status === "VERIFIED"

      if (!isAdmin && !isVerified) {
        return NextResponse.json(
          {
            error: "Access denied. You must be an approved, verified tour operator.",
            redirectUrl: "/become-provider",
          },
          { status: 403 }
        )
      }

      if (isAdmin) {
        await ensureVerifiedProvider(currentUser)
        return NextResponse.json({
          success: true,
          role: "ADMIN",
          redirectUrl: "/provider/dashboard",
        })
      }

      await prisma.user.update({
        where: { id: currentUser.id },
        data: { role: "PROVIDER" },
      })

      return NextResponse.json({
        success: true,
        role: "PROVIDER",
        redirectUrl: "/provider/dashboard",
      })
    }

    // targetRole === "USER"
    if (isAdmin) {
      return NextResponse.json({
        success: true,
        role: "ADMIN",
        redirectUrl: "/account",
      })
    }

    await prisma.user.update({
      where: { id: currentUser.id },
      data: { role: "USER" },
    })

    return NextResponse.json({
      success: true,
      role: "USER",
      redirectUrl: "/account",
    })
  } catch (error) {
    console.error("POST /api/user/switch-role error:", error)
    return NextResponse.json(
      { error: "Failed to switch role" },
      { status: 500 }
    )
  }
}
