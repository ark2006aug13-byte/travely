import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { isUserAdmin } from "@/lib/providerAuth"
import { z } from "zod"
import { readJson } from "@/lib/http"

const updateInquirySchema = z
  .object({
    status: z
      .enum(["NEW", "CONTACTED", "QUOTED", "CLOSED", "CONVERTED", "ARCHIVED"])
      .optional(),
    providerNotes: z.string().trim().max(4000).optional().nullable(),
    publishAsFaq: z.boolean().optional(),
    faqQuestion: z.string().trim().min(5).max(500).optional(),
    faqAnswer: z.string().trim().min(5).max(4000).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.publishAsFaq && (!val.faqAnswer || val.faqAnswer.trim().length < 5)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "An FAQ answer (at least 5 characters) is required when publishing as FAQ",
        path: ["faqAnswer"],
      })
    }
  })

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = updateInquirySchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid inquiry update payload" },
        { status: 400 }
      )
    }

    const { id } = await params
    const inquiry = await prisma.inquiry.findUnique({
      where: { id },
      include: {
        package: {
          select: {
            id: true,
            slug: true,
            title: true,
            providerId: true,
          },
        },
      },
    })

    if (!inquiry) {
      return NextResponse.json({ error: "Inquiry not found" }, { status: 404 })
    }

    const isAdmin = isUserAdmin(session.user.role, session.user.email)
    const provider = await prisma.provider.findUnique({
      where: { userId: session.user.id },
      select: { id: true, businessName: true, status: true },
    })

    if (!isAdmin) {
      if (!provider || provider.status !== "VERIFIED") {
        return NextResponse.json(
          { error: "Forbidden: Verified provider access required" },
          { status: 403 }
        )
      }
      if (!inquiry.package || inquiry.package.providerId !== provider.id) {
        return NextResponse.json(
          { error: "Forbidden: you do not own this inquiry's package" },
          { status: 403 }
        )
      }
    }

    const { status, providerNotes, publishAsFaq, faqQuestion, faqAnswer } = parsed.data
    const targetProviderId = inquiry.package?.providerId ?? provider?.id ?? null

    if (publishAsFaq && (!inquiry.packageId || !targetProviderId)) {
      return NextResponse.json(
        { error: "Cannot publish as FAQ: this inquiry is not linked to a package" },
        { status: 400 }
      )
    }

    const result = await prisma.$transaction(async (tx) => {
      const didRespond =
        (status !== undefined && status !== "NEW") ||
        (providerNotes !== undefined && providerNotes !== null && providerNotes.trim().length > 0) ||
        Boolean(publishAsFaq)

      const respondedAt = didRespond ? inquiry.respondedAt ?? new Date() : inquiry.respondedAt

      const updatedInquiry = await tx.inquiry.update({
        where: { id },
        data: {
          ...(status !== undefined ? { status } : {}),
          ...(providerNotes !== undefined ? { providerNotes } : {}),
          respondedAt,
        },
      })

      let avgResponseMinutes: number | null = null
      if (targetProviderId && respondedAt) {
        const respondedInquiries = await tx.inquiry.findMany({
          where: {
            package: { providerId: targetProviderId },
            respondedAt: { not: null },
          },
          select: { createdAt: true, respondedAt: true },
          take: 200,
          orderBy: { respondedAt: "desc" },
        })

        if (respondedInquiries.length > 0) {
          const totalMinutes = respondedInquiries.reduce((sum, item) => {
            const diffMs = Math.max(
              0,
              new Date(item.respondedAt!).getTime() - new Date(item.createdAt).getTime()
            )
            return sum + diffMs / 60_000
          }, 0)
          avgResponseMinutes = Math.max(1, Math.round(totalMinutes / respondedInquiries.length))

          await tx.provider.update({
            where: { id: targetProviderId },
            data: { avgResponseMinutes },
          })
        }
      }

      let createdFaq = null
      if (publishAsFaq && inquiry.packageId && targetProviderId && faqAnswer) {
        const resolvedQuestion =
          faqQuestion?.trim() ||
          inquiry.message?.trim() ||
          `Question regarding ${inquiry.package?.title ?? "this trip"}`

        createdFaq = await tx.packageFaq.create({
          data: {
            packageId: inquiry.packageId,
            providerId: targetProviderId,
            userId: inquiry.userId,
            question: resolvedQuestion.slice(0, 500),
            answer: faqAnswer.trim(),
            isPublished: true,
          },
        })
      }

      if (inquiry.userId && (providerNotes || publishAsFaq || (status && status !== inquiry.status))) {
        await tx.appNotification.create({
          data: {
            userId: inquiry.userId,
            category: "INQUIRY",
            title: `Update on Inquiry ${inquiry.referenceCode}`,
            body: providerNotes?.trim()
              ? providerNotes.trim()
              : `Your inquiry for ${inquiry.package?.title ?? "your trip"} has been updated to ${updatedInquiry.status}.`,
            href: inquiry.package?.slug ? `/packages/${inquiry.package.slug}` : "/bookings",
          },
        })
      }

      return { updatedInquiry, createdFaq, avgResponseMinutes }
    })

    return NextResponse.json({
      success: true,
      inquiry: result.updatedInquiry,
      faq: result.createdFaq,
      avgResponseMinutes: result.avgResponseMinutes,
    })
  } catch (error) {
    console.error("Update provider inquiry error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
