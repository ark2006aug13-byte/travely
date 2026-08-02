// src/app/api/auth/register/route.ts
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { generateReferralCode } from "@/lib/referral"

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  referralCode: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const parsed = registerSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid input" },
        { status: 400 }
      )
    }

    const { name, email, password, referralCode } = parsed.data

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email },
    })

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      )
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Look up referrer if referral code was provided
    let referrerId: string | null = null
    if (referralCode) {
      const referrer = await prisma.user.findUnique({
        where: { referralCode },
        select: { id: true }
      })
      if (referrer) {
        referrerId = referrer.id
      }
    }

    // Generate unique referral code for the new user
    const newUserReferralCode = await generateReferralCode(name)

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        referralCode: newUserReferralCode,
        referredById: referrerId,
        wallet: {
          create: {
            balance: referrerId ? 250.00 : 0.00,
            currency: "INR",
            transactions: referrerId ? {
              create: {
                type: "CREDIT",
                amount: 250.00,
                source: "REFERRAL_SIGNUP"
              }
            } : undefined
          }
        },
        ...(referrerId ? {
          referralAsReferred: {
            create: {
              referrerId,
              status: "PENDING",
              rewardAmount: 500.00
            }
          }
        } : {})
      },
    })

    return NextResponse.json(
      { message: "Account created successfully", userId: user.id },
      { status: 201 }
    )
  } catch (error) {
    console.error("Register error:", error)
    return NextResponse.json(
      { error: "Something went wrong" },
      { status: 500 }
    )
  }
}