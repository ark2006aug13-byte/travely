import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import crypto from "crypto"
import { readJson } from "@/lib/http"
import { generateReferralCode } from "@/lib/referral"
import { checkIpRateLimit, hashOtpHmac, normalizePhoneE164 } from "@/lib/providerAuth"

const MAX_OTP_ATTEMPTS = 5

export async function POST(req: NextRequest) {
  try {
    const rate = await checkIpRateLimit(req, "otp-verify")
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      )
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response
    const body = parsedBody.data as { phone?: unknown; otp?: unknown; name?: unknown }
    const rawPhone = typeof body.phone === "string" ? body.phone : ""
    const rawOtp = typeof body.otp === "string" ? body.otp.trim() : ""
    const name = typeof body.name === "string" ? body.name.trim() : undefined

    const normalizedPhone = normalizePhoneE164(rawPhone)
    if (!normalizedPhone || !/^\d{6}$/.test(rawOtp)) {
      return NextResponse.json({ error: "Valid phone and 6-digit OTP are required" }, { status: 400 })
    }
    if (body.name !== undefined && (typeof body.name !== "string" || body.name.length > 50)) {
      return NextResponse.json({ error: "Invalid name" }, { status: 400 })
    }

    const result = await prisma.$transaction(async (tx) => {
      const otpRecord = await tx.otpVerification.findFirst({
        where: {
          phone: normalizedPhone,
          verified: false,
        },
        orderBy: { createdAt: "desc" },
      })

      if (!otpRecord) {
        return { error: "OTP not found. Please request a new one.", status: 400 as const }
      }

      // Lock the OTP row to serialize concurrent verification/brute-force attempts
      await tx.$executeRaw`SELECT id FROM otp_verifications WHERE id = ${otpRecord.id} FOR UPDATE`

      const lockedOtp = await tx.otpVerification.findUnique({
        where: { id: otpRecord.id },
      })

      if (!lockedOtp || lockedOtp.verified) {
        return { error: "OTP has already been used. Please request a new one.", status: 400 as const }
      }

      if (lockedOtp.expiresAt < new Date()) {
        await tx.otpVerification.update({
          where: { id: lockedOtp.id },
          data: { verified: true },
        })
        return { error: "OTP has expired. Please request a new one.", status: 400 as const }
      }

      const attemptIdentifier = `otp-attempts:${lockedOtp.id}`
      const existingAttempts = await tx.verificationToken.count({
        where: { identifier: attemptIdentifier },
      })

      if (existingAttempts >= MAX_OTP_ATTEMPTS) {
        await tx.otpVerification.update({
          where: { id: lockedOtp.id },
          data: { verified: true },
        })
        return {
          error:
            "Too many failed attempts. This OTP has been invalidated. Please request a new one.",
          status: 429 as const,
        }
      }

      // Record attempt BEFORE verifying inside the locked transaction
      await tx.verificationToken.create({
        data: {
          identifier: attemptIdentifier,
          token: `attempt:${lockedOtp.id}:${crypto.randomBytes(16).toString("hex")}`,
          expires: lockedOtp.expiresAt,
        },
      })

      const candidateHash = hashOtpHmac(normalizedPhone, rawOtp)
      const expectedBuf = Buffer.from(lockedOtp.otp)
      const actualBuf = Buffer.from(candidateHash)
      const isOtpValid =
        expectedBuf.length === actualBuf.length && crypto.timingSafeEqual(expectedBuf, actualBuf)

      if (!isOtpValid) {
        const newAttemptCount = existingAttempts + 1
        if (newAttemptCount >= MAX_OTP_ATTEMPTS) {
          await tx.otpVerification.update({
            where: { id: lockedOtp.id },
            data: { verified: true },
          })
          return {
            error:
              "Too many failed attempts. This OTP has been invalidated. Please request a new one.",
            status: 429 as const,
          }
        }

        const remaining = MAX_OTP_ATTEMPTS - newAttemptCount
        return { error: `Invalid OTP. ${remaining} attempts remaining.`, status: 400 as const }
      }

      const claimed = await tx.otpVerification.updateMany({
        where: { id: lockedOtp.id, verified: false },
        data: { verified: true },
      })
      if (claimed.count === 0) {
        return { error: "OTP has already been used. Please request a new one.", status: 400 as const }
      }

      await tx.verificationToken.deleteMany({
        where: { identifier: attemptIdentifier },
      })

      let user = await tx.user.findUnique({
        where: { phone: normalizedPhone },
      })

      // Return uniform invalid OTP error for deactivated users to prevent account enumeration
      if (user?.deletedAt) {
        return { error: "Invalid OTP. Please request a new one.", status: 400 as const }
      }

      let isNewUser = false
      if (!user) {
        const referralCode = await generateReferralCode(
          name || `USER${normalizedPhone.slice(-4)}`
        )
        user = await tx.user.create({
          data: {
            phone: normalizedPhone,
            name: name || `User ${normalizedPhone.slice(-4)}`,
            role: "USER",
            referralCode,
            wallet: {
              create: {
                balance: 0.0,
                currency: "INR",
              },
            },
          },
        })
        isNewUser = true
      }

      const token = crypto.randomBytes(32).toString("hex")
      const expires = new Date(Date.now() + 5 * 60 * 1000)

      await tx.verificationToken.create({
        data: {
          identifier: `phone-auth:${user.id}`,
          token,
          expires,
        },
      })

      return { user, token, isNewUser }
    })

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: result.status })
    }

    return NextResponse.json({
      message: "OTP verified successfully",
      userId: result.user.id,
      phone: result.user.phone,
      token: result.token,
      isNewUser: result.isNewUser,
    })
  } catch (error) {
    console.error("Verify OTP error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
