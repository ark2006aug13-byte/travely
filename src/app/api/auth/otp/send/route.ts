// src/app/api/auth/otp/send/route.ts
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import twilio from "twilio"
import crypto from "crypto"
import { readJson } from "@/lib/http"
import { checkIpRateLimit, hashOtpHmac, normalizePhoneE164 } from "@/lib/providerAuth"

function generateOtp(): string {
  return crypto.randomInt(100000, 1000000).toString()
}

export async function POST(req: NextRequest) {
  try {
    const rate = await checkIpRateLimit(req, "otp-send")
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      )
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response
    const rawPhone =
      typeof (parsedBody.data as { phone?: unknown }).phone === "string"
        ? (parsedBody.data as { phone: string }).phone
        : ""

    const normalizedPhone = normalizePhoneE164(rawPhone)
    if (!normalizedPhone) {
      return NextResponse.json({ error: "Enter a valid phone number" }, { status: 400 })
    }

    const now = Date.now()

    // DB-backed resend cooldown (60 seconds)
    const recentOtp = await prisma.otpVerification.findFirst({
      where: {
        phone: normalizedPhone,
        createdAt: { gte: new Date(now - 60 * 1000) },
      },
      orderBy: { createdAt: "desc" },
    })

    if (recentOtp) {
      return NextResponse.json(
        { error: "Please wait before requesting another OTP" },
        { status: 429 }
      )
    }

    // DB-backed hourly cap (max 5 OTPs per phone per hour)
    const hourlyCount = await prisma.otpVerification.count({
      where: {
        phone: normalizedPhone,
        createdAt: { gte: new Date(now - 60 * 60 * 1000) },
      },
    })

    if (hourlyCount >= 5) {
      return NextResponse.json(
        { error: "Too many OTP requests. Please try again later." },
        { status: 429 }
      )
    }

    const otp = generateOtp()
    const otpHash = hashOtpHmac(normalizedPhone, otp)
    const expiresAt = new Date(now + 10 * 60 * 1000) // 10 min expiry

    const hasTwilio = Boolean(
      process.env.TWILIO_ACCOUNT_SID &&
        process.env.TWILIO_AUTH_TOKEN &&
        process.env.TWILIO_PHONE_NUMBER
    )

    if (hasTwilio) {
      try {
        const client = twilio(process.env.TWILIO_ACCOUNT_SID!, process.env.TWILIO_AUTH_TOKEN!)
        await client.messages.create({
          body: `Your Travelytrip verification code is ${otp}. Valid for 10 minutes. Do not share this code.`,
          from: process.env.TWILIO_PHONE_NUMBER!,
          to: normalizedPhone,
        })
      } catch (smsError: unknown) {
        console.error("Twilio send OTP error:", smsError)
        if ((smsError as { code?: number })?.code === 21608) {
          return NextResponse.json(
            { error: "This number isn't verified for our trial SMS account. Contact support." },
            { status: 400 }
          )
        }
        return NextResponse.json(
          { error: "SMS delivery failed. Please try again later." },
          { status: 503 }
        )
      }
    } else if (process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "SMS service is not configured. Please try again later." },
        { status: 503 }
      )
    } else {
      console.warn(`[DEV/SMS] Twilio not configured; OTP generated for ${normalizedPhone}`)
    }

    // Only invalidate previous unverified OTPs and store new OTP AFTER SMS send succeeds
    await prisma.$transaction([
      prisma.otpVerification.updateMany({
        where: { phone: normalizedPhone, verified: false },
        data: { verified: true },
      }),
      prisma.otpVerification.create({
        data: { phone: normalizedPhone, otp: otpHash, expiresAt },
      }),
    ])

    return NextResponse.json({ message: "OTP sent successfully" })
  } catch (error: unknown) {
    console.error("Send OTP error:", error)
    return NextResponse.json({ error: "Failed to send OTP" }, { status: 500 })
  }
}
