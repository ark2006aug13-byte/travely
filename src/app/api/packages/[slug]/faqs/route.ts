import { NextRequest, NextResponse, connection } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { isUserAdmin } from "@/lib/providerAuth"
import { z } from "zod"
import { readJson } from "@/lib/http"

const createFaqSchema = z.object({
  question: z
    .string()
    .trim()
    .min(5, "Question must be at least 5 characters")
    .max(500, "Question cannot exceed 500 characters"),
})

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    await connection()
    const { slug } = await params

    const pkg = await prisma.package.findFirst({
      where: {
        slug,
        isActive: true,
        deletedAt: null,
        moderationStatus: "APPROVED",
        provider: { status: "VERIFIED" },
      },
      select: { id: true },
    })

    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 })
    }

    const faqs = await prisma.packageFaq.findMany({
      where: { packageId: pkg.id, isPublished: true },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        question: true,
        answer: true,
        createdAt: true,
        user: { select: { name: true } },
      },
    })

    return NextResponse.json({ faqs })
  } catch (error) {
    console.error("Get package FAQs error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = createFaqSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid question" },
        { status: 400 }
      )
    }

    const { slug } = await params
    const pkg = await prisma.package.findFirst({
      where: {
        slug,
        isActive: true,
        deletedAt: null,
        moderationStatus: "APPROVED",
        provider: { status: "VERIFIED" },
      },
      select: {
        id: true,
        title: true,
        providerId: true,
        provider: { select: { userId: true } },
      },
    })

    if (!pkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 })
    }

    const faq = await prisma.$transaction(async (tx) => {
      const created = await tx.packageFaq.create({
        data: {
          packageId: pkg.id,
          providerId: pkg.providerId,
          userId: session.user.id,
          question: parsed.data.question,
          isPublished: false,
        },
        select: {
          id: true,
          question: true,
          answer: true,
          isPublished: true,
          createdAt: true,
        },
      })

      await tx.appNotification.create({
        data: {
          userId: pkg.provider.userId,
          category: "FAQ",
          title: `New Traveler Question on ${pkg.title}`,
          body: parsed.data.question,
          href: "/provider/inquiries",
        },
      })

      return created
    })

    return NextResponse.json({ success: true, faq }, { status: 201 })
  } catch (error) {
    console.error("Create package FAQ error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}

const answerFaqSchema = z.object({
  faqId: z.string().trim().min(1),
  answer: z
    .string()
    .trim()
    .min(5, "Answer must be at least 5 characters")
    .max(4000, "Answer cannot exceed 4000 characters"),
  isPublished: z.boolean().optional().default(true),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = answerFaqSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid FAQ answer payload" },
        { status: 400 }
      )
    }

    const { slug } = await params
    const faq = await prisma.packageFaq.findUnique({
      where: { id: parsed.data.faqId },
      include: {
        package: { select: { id: true, slug: true, title: true, providerId: true } },
      },
    })

    if (!faq || faq.package.slug !== slug) {
      return NextResponse.json({ error: "FAQ question not found for this package" }, { status: 404 })
    }

    const isAdmin = isUserAdmin(session.user.role, session.user.email)
    if (!isAdmin) {
      const provider = await prisma.provider.findUnique({
        where: { userId: session.user.id },
        select: { id: true, status: true },
      })
      if (!provider || provider.status !== "VERIFIED" || provider.id !== faq.providerId) {
        return NextResponse.json(
          { error: "Forbidden: Verified owning provider access required" },
          { status: 403 }
        )
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const saved = await tx.packageFaq.update({
        where: { id: faq.id },
        data: {
          answer: parsed.data.answer,
          isPublished: parsed.data.isPublished,
        },
        select: {
          id: true,
          packageId: true,
          question: true,
          answer: true,
          isPublished: true,
          createdAt: true,
        },
      })

      if (faq.userId && parsed.data.isPublished) {
        await tx.appNotification.create({
          data: {
            userId: faq.userId,
            category: "FAQ",
            title: `Operator Answered Your Question on ${faq.package.title}`,
            body: parsed.data.answer.slice(0, 200),
            href: `/packages/${faq.package.slug}`,
          },
        })
      }

      return saved
    })

    return NextResponse.json({ success: true, faq: updated })
  } catch (error) {
    console.error("Update package FAQ error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
