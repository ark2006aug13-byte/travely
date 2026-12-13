import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { Resend } from "resend"
import crypto from "crypto"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { checkIpRateLimit } from "@/lib/providerAuth"

const forgotSchema = z.object({
  email: z.string().trim().email("Valid email is required").max(254),
})

export async function POST(req: NextRequest) {
  try {
    const rate = await checkIpRateLimit(req, "forgot-password")
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      )
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = forgotSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 })
    }

    const email = parsed.data.email.toLowerCase()
    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, deletedAt: true },
    })

    // Always return uniform success even if user doesn't exist or is deleted (anti-enumeration)
    if (!user || user.deletedAt) {
      return NextResponse.json({ message: "Reset link sent" }, { status: 200 })
    }

    const rawToken = crypto.randomBytes(32).toString("hex")
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex")
    const expires = new Date(Date.now() + 1000 * 60 * 60) // 1 hour
    const identifier = `password-reset:${email}`

    await prisma.$transaction(async (tx) => {
      await tx.verificationToken.deleteMany({
        where: { identifier: { in: [identifier, email] } },
      })
      await tx.verificationToken.create({
        data: { identifier, token: tokenHash, expires },
      })
    })

    const baseUrl = (
      process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : process.env.VERCEL_URL
          ? `https://${process.env.VERCEL_URL}`
          : "http://localhost:3000")
    ).replace(/\/$/, "")
    const resetUrl = `${baseUrl}/reset-password?token=${rawToken}&email=${encodeURIComponent(email)}`

    if (process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY)
        await resend.emails.send({
          from: "Travelytrip <onboarding@resend.dev>",
          to: email,
          subject: "Reset your Travelytrip password",
          html: `
        <div style="font-family: Arial, Helvetica, sans-serif; max-width: 480px; margin: 0 auto; color: #0d1b2f;">
          <h2 style="color: #0d1b2f;">Reset your password</h2>
          <p style="color: #51647d;">Click the button below to reset your password. This link expires in 1 hour.</p>
          <a href="${resetUrl}" 
             style="display: inline-block; background: #0053e6; color: #ffffff; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 600; margin: 16px 0;">
            Reset password
          </a>
          <p style="color: #8a9aae; font-size: 12px;">If you didn't request this, ignore this email.</p>
        </div>
      `,
        })
      } catch (mailError) {
        console.error("Forgot password: failed to send reset email:", mailError)
      }
    }

    return NextResponse.json({ message: "Reset link sent" }, { status: 200 })
  } catch (error) {
    console.error("Forgot password error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
