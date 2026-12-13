import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { safeMediaUrlSchema } from "@/lib/urlSecurity"

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/
const UPI_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/

const optionalNullableUrl = z
  .union([safeMediaUrlSchema, z.literal(""), z.null()])
  .optional()
  .transform((v) => (v === undefined ? undefined : v && v.trim() ? v.trim() : null))

const optionalNullableText = (maxLen: number) =>
  z
    .union([z.string().trim().max(maxLen), z.null()])
    .optional()
    .transform((v) => (v === undefined ? undefined : v && v.trim() ? v.trim() : null))

const optionalNullableInt = (min: number, max: number, label: string) =>
  z
    .union([
      z.literal(""),
      z.null(),
      z.coerce.number().int().min(min, `${label} must be at least ${min}`).max(max),
    ])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "" || v === null ? null : v))

const optionalRegexField = (regex: RegExp, message: string, uppercase = false) =>
  z
    .union([z.string().trim(), z.null()])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined
      if (v === null) return null
      const trimmed = uppercase ? v.trim().toUpperCase() : v.trim()
      return trimmed.length > 0 ? trimmed : null
    })
    .refine((v) => v === undefined || v === null || regex.test(v), { message })

const providerExtendedFields = {
  website: optionalNullableUrl,
  logo: optionalNullableUrl,
  baseCity: optionalNullableText(100),
  yearsInBusiness: optionalNullableInt(0, 150, "Years in business"),
  destinationsCovered: z.array(z.string().trim().min(1).max(100)).max(50).optional(),
  specializations: z.array(z.string().trim().min(1).max(100)).max(30).optional(),
  languages: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
  maxGroupCapacity: optionalNullableInt(1, 1000, "Max group capacity"),
  panNumber: optionalRegexField(PAN_REGEX, "Invalid PAN format (e.g. ABCDE1234F)", true),
  gstin: optionalRegexField(GSTIN_REGEX, "Invalid GSTIN format (15-character GSTIN)", true),
  tourismLicenseNo: optionalNullableText(100),
  documents: z.array(safeMediaUrlSchema).max(10).optional(),
  bankAccountHolder: optionalNullableText(120),
  bankAccountNumber: z
    .union([z.string().trim(), z.null()])
    .optional()
    .transform((v) => (v === undefined ? undefined : v && v.trim() ? v.trim() : null))
    .refine(
      (v) => v === undefined || v === null || /^[0-9A-Za-z]{6,30}$/.test(v),
      { message: "Bank account number must be 6–30 alphanumeric characters" }
    ),
  bankIfsc: optionalRegexField(IFSC_REGEX, "Invalid IFSC format (e.g. HDFC0001234)", true),
  upiId: optionalRegexField(UPI_REGEX, "Invalid UPI ID format (e.g. name@bank)"),
}

const providerRegisterSchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(2000),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().email().max(254),
  ...providerExtendedFields,
})

const providerPatchSchema = z.object({
  businessName: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().min(10).max(2000).optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  email: z.string().trim().email().max(254).optional(),
  ...providerExtendedFields,
})

function serializeProvider<T extends { avgRating: unknown }>(provider: T) {
  return {
    ...provider,
    avgRating: Number(provider.avgRating),
  }
}

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const provider = await prisma.provider.findUnique({
      where: { userId: session.user.id },
    })

    return NextResponse.json({
      provider: provider ? serializeProvider(provider) : null,
    })
  } catch (error) {
    console.error("Get provider profile error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = providerRegisterSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Missing or invalid fields" },
        { status: 400 }
      )
    }

    const existing = await prisma.provider.findUnique({
      where: { userId: session.user.id },
    })

    if (existing) {
      return NextResponse.json({ error: "You already have a provider account" }, { status: 409 })
    }

    const d = parsed.data
    const provider = await prisma.$transaction(async (tx) => {
      const created = await tx.provider.create({
        data: {
          userId: session.user.id,
          businessName: d.businessName,
          description: d.description,
          phone: d.phone,
          email: d.email.toLowerCase(),
          website: d.website ?? null,
          logo: d.logo ?? null,
          status: "PENDING",
          baseCity: d.baseCity ?? null,
          yearsInBusiness: d.yearsInBusiness ?? null,
          destinationsCovered: d.destinationsCovered ?? [],
          specializations: d.specializations ?? [],
          languages: d.languages ?? [],
          maxGroupCapacity: d.maxGroupCapacity ?? null,
          panNumber: d.panNumber ?? null,
          gstin: d.gstin ?? null,
          tourismLicenseNo: d.tourismLicenseNo ?? null,
          documents: d.documents ?? [],
          bankAccountHolder: d.bankAccountHolder ?? null,
          bankAccountNumber: d.bankAccountNumber ?? null,
          bankIfsc: d.bankIfsc ?? null,
          upiId: d.upiId ?? null,
        },
      })

      const admins = await tx.user.findMany({
        where: { role: "ADMIN", deletedAt: null },
        select: { id: true },
      })

      if (admins.length > 0) {
        await tx.appNotification.createMany({
          data: admins.map((admin) => ({
            userId: admin.id,
            category: "PROVIDER",
            title: "New Provider Application",
            body: `${created.businessName} applied to join Travelytrip as a verified tour operator.`,
            href: "/admin/providers",
          })),
        })
      }

      return created
    })

    return NextResponse.json(
      {
        message: "Application submitted successfully",
        provider: serializeProvider(provider),
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Provider register error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const existing = await prisma.provider.findUnique({
      where: { userId: session.user.id },
    })

    if (!existing) {
      return NextResponse.json({ error: "Provider account not found" }, { status: 404 })
    }

    if (existing.status === "SUSPENDED") {
      return NextResponse.json(
        { error: "Suspended provider accounts cannot self-resubmit. Please contact support." },
        { status: 403 }
      )
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = providerPatchSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid provider profile fields" },
        { status: 400 }
      )
    }

    const d = parsed.data
    const isResubmission = existing.status === "REJECTED"
    const sensitiveFieldChanged =
      existing.status === "VERIFIED" &&
      ((d.panNumber !== undefined && d.panNumber !== existing.panNumber) ||
        (d.gstin !== undefined && d.gstin !== existing.gstin) ||
        (d.tourismLicenseNo !== undefined && d.tourismLicenseNo !== existing.tourismLicenseNo) ||
        (d.bankAccountNumber !== undefined && d.bankAccountNumber !== existing.bankAccountNumber) ||
        (d.bankIfsc !== undefined && d.bankIfsc !== existing.bankIfsc) ||
        (d.upiId !== undefined && d.upiId !== existing.upiId))
    const requiresAdminReview = isResubmission || sensitiveFieldChanged

    const updated = await prisma.$transaction(async (tx) => {
      const nextProvider = await tx.provider.update({
        where: { id: existing.id },
        data: {
          ...(d.businessName !== undefined ? { businessName: d.businessName } : {}),
          ...(d.description !== undefined ? { description: d.description } : {}),
          ...(d.phone !== undefined ? { phone: d.phone } : {}),
          ...(d.email !== undefined ? { email: d.email.toLowerCase() } : {}),
          ...(d.website !== undefined ? { website: d.website } : {}),
          ...(d.logo !== undefined ? { logo: d.logo } : {}),
          ...(d.baseCity !== undefined ? { baseCity: d.baseCity } : {}),
          ...(d.yearsInBusiness !== undefined ? { yearsInBusiness: d.yearsInBusiness } : {}),
          ...(d.destinationsCovered !== undefined
            ? { destinationsCovered: d.destinationsCovered }
            : {}),
          ...(d.specializations !== undefined ? { specializations: d.specializations } : {}),
          ...(d.languages !== undefined ? { languages: d.languages } : {}),
          ...(d.maxGroupCapacity !== undefined ? { maxGroupCapacity: d.maxGroupCapacity } : {}),
          ...(d.panNumber !== undefined ? { panNumber: d.panNumber } : {}),
          ...(d.gstin !== undefined ? { gstin: d.gstin } : {}),
          ...(d.tourismLicenseNo !== undefined ? { tourismLicenseNo: d.tourismLicenseNo } : {}),
          ...(d.documents !== undefined ? { documents: d.documents } : {}),
          ...(d.bankAccountHolder !== undefined
            ? { bankAccountHolder: d.bankAccountHolder }
            : {}),
          ...(d.bankAccountNumber !== undefined
            ? { bankAccountNumber: d.bankAccountNumber }
            : {}),
          ...(d.bankIfsc !== undefined ? { bankIfsc: d.bankIfsc } : {}),
          ...(d.upiId !== undefined ? { upiId: d.upiId } : {}),
          ...(isResubmission ? { status: "PENDING", rejectionReason: null } : {}),
          ...(sensitiveFieldChanged ? { status: "PENDING" } : {}),
        },
      })

      if (requiresAdminReview) {
        const admins = await tx.user.findMany({
          where: { role: "ADMIN", deletedAt: null },
          select: { id: true },
        })

        if (admins.length > 0) {
          await tx.appNotification.createMany({
            data: admins.map((admin) => ({
              userId: admin.id,
              category: "PROVIDER",
              title: sensitiveFieldChanged
                ? "Verified Provider Updated Compliance/Payout Details"
                : "Provider Application Resubmitted",
              body: sensitiveFieldChanged
                ? `${nextProvider.businessName} modified sensitive KYC or bank/UPI details and requires re-verification.`
                : `${nextProvider.businessName} updated their KYC/profile and resubmitted for verification.`,
              href: "/admin/providers",
            })),
          })
        }
      }

      return nextProvider
    })

    return NextResponse.json({
      message: sensitiveFieldChanged
        ? "Compliance or payout details updated. Your provider status has been set to PENDING for admin re-verification."
        : isResubmission
          ? "Application resubmitted for review"
          : "Provider profile updated successfully",
      requiresReverification: sensitiveFieldChanged,
      provider: serializeProvider(updated),
    })
  } catch (error) {
    console.error("Provider patch error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
