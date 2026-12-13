// src/app/api/auth/register/route.ts
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { generateReferralCode } from "@/lib/referral"
import { readJson } from "@/lib/http"
import { checkIpRateLimit } from "@/lib/providerAuth"

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(50),
  email: z.string().trim().email("Invalid email address").max(254),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
  referralCode: z.string().trim().max(32).optional(),
})

export async function POST(req: NextRequest) {
  try {
    const rate = await checkIpRateLimit(req, "register")
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      )
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response
    const parsed = registerSchema.safeParse(parsedBody.data)

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      )
    }

    const name = parsed.data.name
    const email = parsed.data.email.toLowerCase()
    const password = parsed.data.password
    const referralCode = parsed.data.referralCode?.trim() || undefined

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    })

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      )
    }

    // Look up referrer if referral code was provided
    let referrerId: string | null = null
    if (referralCode) {
      const referrer = await prisma.user.findUnique({
        where: { referralCode: referralCode.toUpperCase() },
        select: { id: true, deletedAt: true },
      })
      if (!referrer || referrer.deletedAt) {
        return NextResponse.json(
          { error: "The referral code you entered is not valid" },
          { status: 400 }
        )
      }
      referrerId = referrer.id
    }

    const hashedPassword = await bcrypt.hash(password, 12)
    const newUserReferralCode = await generateReferralCode(name)

    // Public registration ALWAYS creates role: "USER" — never PROVIDER or ADMIN
    const user = await prisma.$transaction(async (tx) => {
      return tx.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role: "USER",
          referralCode: newUserReferralCode,
          referredById: referrerId,
          wallet: {
            create: {
              balance: 0.0,
              currency: "INR",
            },
          },
          ...(referrerId
            ? {
                referralAsReferred: {
                  create: {
                    referrerId,
                    status: "PENDING",
                    rewardAmount: 500.0,
                  },
                },
              }
            : {}),
        },
        select: {
          id: true,
          role: true,
        },
      })
    })

    return NextResponse.json(
      { message: "Account created successfully", userId: user.id, role: user.role },
      { status: 201 }
    )
  } catch (error: unknown) {
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      )
    }
    console.error("Register error:", error)
    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    )
  }
}
