import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { isUserAdmin } from "@/lib/providerAuth"
import { z } from "zod"
import { readJson } from "@/lib/http"

const replySchema = z.object({
  providerReply: z
    .string()
    .trim()
    .min(5, "Reply must be at least 5 characters")
    .max(2000, "Reply cannot exceed 2000 characters"),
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

    const parsed = replySchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reply payload" },
        { status: 400 }
      )
    }

    const { id } = await params
    const review = await prisma.review.findUnique({
      where: { id },
      include: {
        package: { select: { id: true, title: true, slug: true, providerId: true } },
      },
    })

    if (!review) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 })
    }

    const isAdmin = isUserAdmin(session.user.role, session.user.email)
    const provider = isAdmin
      ? null
      : await prisma.provider.findUnique({
          where: { userId: session.user.id },
          select: { id: true, businessName: true, status: true },
        })

    const reviewOwnerProviderId = review.providerId ?? review.package.providerId

    if (
      !isAdmin &&
      (!provider || provider.status !== "VERIFIED" || provider.id !== reviewOwnerProviderId)
    ) {
      return NextResponse.json(
        { error: "Forbidden: only a verified trip provider or admin can reply to this review" },
        { status: 403 }
      )
    }

    const updatedReview = await prisma.$transaction(async (tx) => {
      const updated = await tx.review.update({
        where: { id },
        data: {
          providerId: reviewOwnerProviderId,
          providerReply: parsed.data.providerReply,
          providerRepliedAt: new Date(),
        },
      })

      await tx.appNotification.create({
        data: {
          userId: review.userId,
          category: "REVIEW",
          title: `Operator Replied to Your Review on ${review.package.title}`,
          body: parsed.data.providerReply.slice(0, 160),
          href: `/packages/${review.package.slug}`,
        },
      })

      return updated
    })

    return NextResponse.json({ success: true, review: updatedReview })
  } catch (error) {
    console.error("Review reply error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
