import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { readJson } from "@/lib/http"

const passwordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters").max(128),
})

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = passwordSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password input" },
        { status: 400 }
      )
    }

    const { currentPassword, newPassword } = parsed.data

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { password: true, deletedAt: true },
    })

    if (!user || user.deletedAt) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    if (!user.password) {
      return NextResponse.json(
        { error: "Password change not available for OAuth accounts" },
        { status: 400 }
      )
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password)
    if (!isMatch) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 })
    }

    const hashed = await bcrypt.hash(newPassword, 12)
    const revokedAt = Date.now()

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: session.user.id },
        data: { password: hashed },
      })
      await tx.verificationToken.deleteMany({
        where: { identifier: `session-revoked:${session.user.id}` },
      })
      await tx.verificationToken.create({
        data: {
          identifier: `session-revoked:${session.user.id}`,
          token: `revoked:${session.user.id}:${revokedAt}`,
          expires: new Date(revokedAt + 30 * 24 * 60 * 60 * 1000),
        },
      })
    })

    return NextResponse.json({ message: "Password updated" })
  } catch (error) {
    console.error("Password update error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
