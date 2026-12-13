import crypto from "crypto"
import { NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { readJson } from "@/lib/http"
import { isUserAdmin } from "@/lib/providerAuth"
import { sendInquiryNotification } from "@/lib/notifications/index"

const INQUIRY_TYPES = ["CALLBACK", "EXPERT_CHAT", "AI_CONSULTATION", "CONTACT"] as const

const createInquirySchema = z
  .object({
    type: z.enum(INQUIRY_TYPES).optional(),
    name: z.string().trim().min(1).max(120).optional(),
    fullName: z.string().trim().min(1).max(120).optional(),
    phone: z.string().trim().min(6).max(24).optional().or(z.literal("")),
    email: z.string().trim().email("Please enter a valid email address").max(160).optional().or(z.literal("")),
    packageId: z.string().trim().max(100).optional().nullable(),
    packageSlug: z.string().trim().max(160).optional().nullable(),
    packageTitle: z.string().trim().max(200).optional(),
    travelers: z.coerce.number().int().min(1).max(50).optional(),
    guestCount: z.coerce.number().int().min(1).max(50).optional(),
    preferredMonth: z.string().trim().max(80).optional(),
    travelDate: z.string().trim().max(80).optional(),
    travelWindow: z.string().trim().max(80).optional(),
    message: z.string().trim().max(2000).optional(),
    notes: z.string().trim().max(2000).optional(),
    batchLabel: z.string().trim().max(120).optional(),
    paymentPlan: z.string().trim().max(40).optional(),
    source: z.string().trim().max(80).optional(),
    destination: z.string().trim().max(120).optional(),
  })
  .superRefine((val, ctx) => {
    const resolvedName = val.name || val.fullName
    if (!resolvedName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Name is required",
        path: ["name"],
      })
    }
    const hasPhone = Boolean(val.phone && val.phone.trim().length >= 6)
    const hasEmail = Boolean(val.email && val.email.trim().length > 0)
    if (!hasPhone && !hasEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please provide at least a phone number or an email address",
        path: ["phone"],
      })
    }
  })

// Simple in-memory rate limiter per IP (15 requests / 60s)
const inquiryRateMap = new Map<string, number[]>()

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const windowMs = 60_000
  const recent = (inquiryRateMap.get(ip) || []).filter((ts) => now - ts < windowMs)
  if (recent.length >= 15) {
    inquiryRateMap.set(ip, recent)
    return true
  }
  recent.push(now)
  inquiryRateMap.set(ip, recent)
  return false
}

function generateReferenceCode(): string {
  return `TRV-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "unknown"
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many inquiry requests. Please wait a minute and try again." },
        { status: 429 }
      )
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = createInquirySchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid inquiry details",
          issues: parsed.error.issues,
        },
        { status: 400 }
      )
    }

    const data = parsed.data
    const session = await auth().catch(() => null)

    const resolvedName = (data.name || data.fullName || "").trim()
    const resolvedPhone = data.phone?.trim() || null
    const resolvedEmail = data.email?.trim() || null
    const resolvedTravelers = data.travelers ?? data.guestCount ?? null
    const resolvedPreferredMonth =
      data.preferredMonth || data.travelDate || data.travelWindow || null
    const resolvedType =
      data.type ??
      (data.source === "ai-concierge-drawer" ? "AI_CONSULTATION" : "CALLBACK")

    const messageParts: string[] = []
    if (data.message || data.notes) {
      messageParts.push((data.message || data.notes)!.trim())
    }
    if (data.batchLabel) messageParts.push(`Batch: ${data.batchLabel}`)
    if (data.paymentPlan) messageParts.push(`Plan: ${data.paymentPlan}`)
    if (data.destination) messageParts.push(`Destination: ${data.destination}`)
    const resolvedMessage = messageParts.length > 0 ? messageParts.join(" | ") : null

    // Resolve packageId cleanly so non-DB mock IDs never violate foreign key constraints
    let resolvedPackageId: string | null = null
    let resolvedPackageSlug: string | null = data.packageSlug?.trim() || null
    let resolvedPackageTitle: string | null = data.packageTitle?.trim() || null

    if (data.packageId || resolvedPackageSlug) {
      const matchedPkg = await prisma.package.findFirst({
        where: {
          deletedAt: null,
          OR: [
            ...(data.packageId ? [{ id: data.packageId }] : []),
            ...(resolvedPackageSlug ? [{ slug: resolvedPackageSlug }] : []),
          ],
        },
        select: { id: true, slug: true, title: true },
      })
      if (matchedPkg) {
        resolvedPackageId = matchedPkg.id
        resolvedPackageSlug = matchedPkg.slug
        resolvedPackageTitle = matchedPkg.title
      }
    }

    // Ensure unique referenceCode
    let referenceCode = generateReferenceCode()
    for (let i = 0; i < 3; i++) {
      const exists = await prisma.inquiry.findUnique({
        where: { referenceCode },
        select: { id: true },
      })
      if (!exists) break
      referenceCode = generateReferenceCode()
    }

    const inquiry = await prisma.inquiry.create({
      data: {
        referenceCode,
        userId: session?.user?.id || null,
        packageId: resolvedPackageId,
        packageSlug: resolvedPackageSlug,
        type: resolvedType,
        name: resolvedName,
        phone: resolvedPhone,
        email: resolvedEmail,
        travelers: resolvedTravelers,
        preferredMonth: resolvedPreferredMonth,
        message: resolvedMessage,
        status: "NEW",
      },
    })

    // Fire dormant-safe notification
    await sendInquiryNotification({
      referenceCode: inquiry.referenceCode,
      type: inquiry.type,
      name: inquiry.name,
      email: inquiry.email,
      phone: inquiry.phone,
      packageTitle: resolvedPackageTitle,
      preferredMonth: inquiry.preferredMonth,
      message: inquiry.message,
    })

    return NextResponse.json(
      {
        success: true,
        id: inquiry.id,
        referenceCode: inquiry.referenceCode,
        inquiry,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("POST /api/inquiries error:", error)
    return NextResponse.json(
      { error: "Failed to submit inquiry. Please try again." },
      { status: 500 }
    )
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const role = (session.user as { role?: string }).role || "USER"
    const isAdmin = isUserAdmin(role, session.user.email)
    const { searchParams } = new URL(req.url)
    const statusFilter = searchParams.get("status")

    if (isAdmin) {
      const inquiries = await prisma.inquiry.findMany({
        where: statusFilter ? { status: statusFilter } : undefined,
        include: {
          package: { select: { id: true, title: true, slug: true, destination: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      })
      return NextResponse.json({ inquiries }, { status: 200 })
    }

    if (role === "PROVIDER") {
      const provider = await prisma.provider.findUnique({
        where: { userId: session.user.id },
        select: { id: true, status: true },
      })
      if (!provider || provider.status !== "VERIFIED") {
        return NextResponse.json({ inquiries: [] }, { status: 200 })
      }
      const inquiries = await prisma.inquiry.findMany({
        where: {
          package: { providerId: provider.id },
          ...(statusFilter ? { status: statusFilter } : {}),
        },
        include: {
          package: { select: { id: true, title: true, slug: true, destination: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      })
      return NextResponse.json({ inquiries }, { status: 200 })
    }

    // Standard authenticated USER sees only their own inquiries
    const inquiries = await prisma.inquiry.findMany({
      where: {
        userId: session.user.id,
        ...(statusFilter ? { status: statusFilter } : {}),
      },
      include: {
        package: { select: { id: true, title: true, slug: true, destination: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    })

    return NextResponse.json({ inquiries }, { status: 200 })
  } catch (error) {
    console.error("GET /api/inquiries error:", error)
    return NextResponse.json(
      { error: "Failed to fetch inquiries" },
      { status: 500 }
    )
  }
}
