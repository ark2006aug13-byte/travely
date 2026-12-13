import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import crypto from "crypto"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { checkIpRateLimit } from "@/lib/providerAuth"

const resetSchema = z.object({
  token: z.string().trim().min(32).max(256),
  email: z.string().trim().email().max(254),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
})

export async function POST(req: NextRequest) {
  try {
    const rate = await checkIpRateLimit(req, "reset-password")
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      )
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = resetSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request. Password must be at least 6 characters." },
        { status: 400 }
      )
    }

    const email = parsed.data.email.toLowerCase()
    const tokenHash = crypto.createHash("sha256").update(parsed.data.token).digest("hex")
    const identifier = `password-reset:${email}`

    const verificationToken = await prisma.verificationToken.findUnique({
      where: { identifier_token: { identifier, token: tokenHash } },
    })

    if (!verificationToken) {
      return NextResponse.json({ error: "Invalid or expired reset link" }, { status: 400 })
    }

    if (verificationToken.expires < new Date()) {
      await prisma.verificationToken
        .deleteMany({
          where: { identifier, token: tokenHash },
        })
        .catch(() => null)
      return NextResponse.json({ error: "Reset link has expired" }, { status: 400 })
    }

    const hashedPassword = await bcrypt.hash(parsed.data.password, 12)

    const updated = await prisma.$transaction(async (tx) => {
      // Single-use claim: delete atomically before updating password
      const deleted = await tx.verificationToken.deleteMany({
        where: { identifier, token: tokenHash },
      })
      if (deleted.count === 0) {
        return false
      }

      const user = await tx.user.findUnique({
        where: { email },
        select: { id: true, deletedAt: true },
      })
      if (!user || user.deletedAt) {
        return false
      }

      await tx.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      })

      const revokedAt = Date.now()
      await tx.verificationToken.deleteMany({
        where: { identifier: `session-revoked:${user.id}` },
      })
      await tx.verificationToken.create({
        data: {
          identifier: `session-revoked:${user.id}`,
          token: `revoked:${user.id}:${revokedAt}`,
          expires: new Date(revokedAt + 30 * 24 * 60 * 60 * 1000),
        },
      })

      return true
    })

    if (!updated) {
      return NextResponse.json({ error: "Invalid or expired reset link" }, { status: 400 })
    }

    return NextResponse.json({ message: "Password reset successfully" }, { status: 200 })
  } catch (error) {
    console.error("Reset password error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
