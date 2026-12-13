import crypto from "crypto"
import { NextRequest, NextResponse, connection } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { DisputeStatus } from "@prisma/client"
import { z } from "zod"
import { readJson } from "@/lib/http"

const createDisputeSchema = z.object({
  bookingId: z.string().trim().min(1),
  category: z.string().trim().min(2, "Category is required").max(60),
  description: z
    .string()
    .trim()
    .min(15, "Please describe the issue in at least 15 characters")
    .max(4000),
})

const VALID_DISPUTE_STATUSES = new Set<string>(Object.values(DisputeStatus))

function generateDisputeCode(): string {
  return `TRV-DSP-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
}

export async function GET(req: NextRequest) {
  try {
    await connection()
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(req.url)
    const statusParam = searchParams.get("status")?.trim()
    if (statusParam && !VALID_DISPUTE_STATUSES.has(statusParam)) {
      return NextResponse.json({ error: "Invalid dispute status filter" }, { status: 400 })
    }

    const statusFilter = statusParam ? (statusParam as DisputeStatus) : undefined
    const role = session.user.role

    if (role === "ADMIN" || role === "SUPER_ADMIN") {
      const disputes = await prisma.disputeTicket.findMany({
        where: statusFilter ? { status: statusFilter } : undefined,
        include: {
          booking: {
            select: {
              id: true,
              totalAmount: true,
              paidAmount: true,
              package: { select: { id: true, title: true, slug: true } },
            },
          },
          user: { select: { id: true, name: true, email: true } },
          provider: { select: { id: true, businessName: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      })
      return NextResponse.json({
        disputes: disputes.map((d) => ({
          ...d,
          refundAmount: d.refundAmount !== null ? Number(d.refundAmount) : null,
          booking: {
            ...d.booking,
            totalAmount: Number(d.booking.totalAmount),
            paidAmount: Number(d.booking.paidAmount),
          },
        })),
      })
    }

    if (role === "PROVIDER") {
      const provider = await prisma.provider.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      })
      if (!provider) {
        return NextResponse.json({ disputes: [] })
      }
      const disputes = await prisma.disputeTicket.findMany({
        where: {
          providerId: provider.id,
          ...(statusFilter ? { status: statusFilter } : {}),
        },
        include: {
          booking: {
            select: {
              id: true,
              totalAmount: true,
              paidAmount: true,
              package: { select: { id: true, title: true, slug: true } },
            },
          },
          user: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      })
      return NextResponse.json({
        disputes: disputes.map((d) => ({
          ...d,
          refundAmount: d.refundAmount !== null ? Number(d.refundAmount) : null,
          booking: {
            ...d.booking,
            totalAmount: Number(d.booking.totalAmount),
            paidAmount: Number(d.booking.paidAmount),
          },
        })),
      })
    }

    const disputes = await prisma.disputeTicket.findMany({
      where: {
        userId: session.user.id,
        ...(statusFilter ? { status: statusFilter } : {}),
      },
      include: {
        booking: {
          select: {
            id: true,
            totalAmount: true,
            paidAmount: true,
            package: { select: { id: true, title: true, slug: true } },
          },
        },
        provider: { select: { id: true, businessName: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    })

    return NextResponse.json({
      disputes: disputes.map((d) => ({
        ...d,
        refundAmount: d.refundAmount !== null ? Number(d.refundAmount) : null,
        booking: {
          ...d.booking,
          totalAmount: Number(d.booking.totalAmount),
          paidAmount: Number(d.booking.paidAmount),
        },
      })),
    })
  } catch (error) {
    console.error("Get disputes error:", error)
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

    const parsed = createDisputeSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid dispute payload" },
        { status: 400 }
      )
    }

    const { bookingId, category, description } = parsed.data

    const booking = await prisma.booking.findFirst({
      where: {
        id: bookingId,
        userId: session.user.id,
        status: { in: ["CONFIRMED", "COMPLETED"] },
      },
      include: {
        package: {
          select: {
            title: true,
            providerId: true,
            provider: { select: { userId: true, businessName: true } },
          },
        },
      },
    })

    if (!booking) {
      return NextResponse.json(
        { error: "Disputes can only be opened on your CONFIRMED or COMPLETED bookings" },
        { status: 403 }
      )
    }

    const existingActiveDispute = await prisma.disputeTicket.findFirst({
      where: {
        bookingId: booking.id,
        status: { in: ["OPEN", "UNDER_REVIEW", "ESCALATED"] },
      },
      select: { id: true, referenceCode: true, status: true },
    })

    if (existingActiveDispute) {
      return NextResponse.json(
        {
          error: `An active dispute (${existingActiveDispute.referenceCode}) already exists for this booking`,
        },
        { status: 409 }
      )
    }

    let referenceCode = generateDisputeCode()
    for (let i = 0; i < 3; i++) {
      const exists = await prisma.disputeTicket.findUnique({
        where: { referenceCode },
        select: { id: true },
      })
      if (!exists) break
      referenceCode = generateDisputeCode()
    }

    const dispute = await prisma.$transaction(async (tx) => {
      const created = await tx.disputeTicket.create({
        data: {
          referenceCode,
          bookingId: booking.id,
          userId: session.user.id,
          providerId: booking.package.providerId,
          category,
          description,
          status: "OPEN",
        },
      })

      const admins = await tx.user.findMany({
        where: { role: "ADMIN", deletedAt: null },
        select: { id: true },
      })

      const notifTargets: Array<{
        userId: string
        category: string
        title: string
        body: string
        href: string
      }> = admins.map((admin) => ({
        userId: admin.id,
        category: "DISPUTE",
        title: `New Dispute Opened (${referenceCode})`,
        body: `${booking.package.title} — ${category}: ${description.slice(0, 120)}`,
        href: "/admin",
      }))

      const providerUserId = booking.package.provider?.userId
      if (providerUserId) {
        notifTargets.push({
          userId: providerUserId,
          category: "DISPUTE",
          title: `Booking Dispute Opened (${referenceCode})`,
          body: `A traveler opened a ${category} dispute on ${booking.package.title}.`,
          href: "/provider/bookings",
        })
      }

      if (notifTargets.length > 0) {
        await tx.appNotification.createMany({ data: notifTargets })
      }

      return created
    })

    return NextResponse.json(
      {
        success: true,
        dispute: {
          ...dispute,
          refundAmount: dispute.refundAmount !== null ? Number(dispute.refundAmount) : null,
        },
      },
      { status: 201 }
    )
  } catch (error) {
    console.error("Create dispute error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
