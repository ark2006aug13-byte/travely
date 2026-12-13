import crypto from "crypto"
import type { NextRequest } from "next/server"
import { prisma } from "@/lib/prisma"
import { isAdminRole } from "@/lib/authRoles"

export function isUserAdmin(role?: string | null, _email?: string | null): boolean {
  void _email
  return isAdminRole(role)
}

export async function ensureVerifiedProvider(user: {
  id: string
  name?: string | null
  email?: string | null
  role?: string | null
}) {
  const isAdmin = isAdminRole(user.role)

  let provider = await prisma.provider.findUnique({
    where: { userId: user.id },
  })

  if (isAdmin) {
    if (!provider) {
      provider = await prisma.provider.upsert({
        where: { userId: user.id },
        update: { status: "VERIFIED" },
        create: {
          userId: user.id,
          businessName: `${user.name || "Travelytrip Admin"} Expeditions`,
          description: "Super Admin operations & verified partner hub.",
          baseCity: "New Delhi",
          phone: user.email || "+91 98765 43210",
          email: user.email || "admin@travely.com",
          status: "VERIFIED",
          yearsInBusiness: 5,
          destinationsCovered: ["Goa", "Rishikesh", "Kashmir", "Himachal", "Kerala"],
          specializations: ["Curated Expeditions", "Luxury Escapes"],
          languages: ["English", "Hindi"],
          avgRating: 4.95,
          totalReviews: 32,
          avgResponseMinutes: 10,
        },
      })
    } else if (provider.status === "PENDING") {
      provider = await prisma.provider.update({
        where: { userId: user.id },
        data: { status: "VERIFIED" },
      })
    }
  }

  // If user has a verified provider, synchronize user.role in DB to PROVIDER if not ADMIN
  if (provider && provider.status === "VERIFIED" && !isAdmin && user.role !== "PROVIDER") {
    await prisma.user
      .update({
        where: { id: user.id },
        data: { role: "PROVIDER" },
      })
      .catch(() => null)
  }

  return provider
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for")
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim()
    if (first) return first
  }
  const realIp = req.headers.get("x-real-ip")?.trim()
  if (realIp) return realIp
  return "unknown"
}

export async function checkIpRateLimit(
  req: NextRequest,
  scope: string,
  maxRequests = 10,
  windowMs = 15 * 60 * 1000
): Promise<{ allowed: boolean }> {
  const ip = getClientIp(req)
  const now = new Date()
  const identifier = `rate-limit:${scope}:${ip}`

  return prisma.$transaction(async (tx) => {
    await tx.verificationToken.deleteMany({
      where: {
        identifier,
        expires: { lt: now },
      },
    })

    const activeCount = await tx.verificationToken.count({
      where: {
        identifier,
        expires: { gte: now },
      },
    })

    if (activeCount >= maxRequests) {
      return { allowed: false }
    }

    await tx.verificationToken.create({
      data: {
        identifier,
        token: `rl:${scope}:${crypto.randomBytes(16).toString("hex")}`,
        expires: new Date(now.getTime() + windowMs),
      },
    })

    return { allowed: true }
  })
}

export function normalizePhoneE164(rawPhone: string): string | null {
  const trimmed = rawPhone.trim()
  const hasPlus = trimmed.startsWith("+")
  const digits = trimmed.replace(/\D/g, "").replace(/^0+/, "")
  if (digits.length < 10 || digits.length > 15) return null
  if (digits.length === 10 && !hasPlus) {
    return `+91${digits}`
  }
  return `+${digits}`
}

export function hashOtpHmac(phone: string, otp: string): string {
  const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "travely-otp-secret"
  return crypto.createHmac("sha256", secret).update(`${phone}:${otp}`).digest("hex")
}

export function maskBankAccountNumber(account?: string | null): string | null {
  if (!account) return null
  const clean = account.replace(/\s+/g, "")
  if (clean.length <= 4) return "****"
  return `****${clean.slice(-4)}`
}

export function maskTaxId(value?: string | null): string | null {
  if (!value) return null
  const clean = value.replace(/\s+/g, "")
  if (clean.length <= 4) return "****"
  return `${"*".repeat(clean.length - 4)}${clean.slice(-4)}`
}
