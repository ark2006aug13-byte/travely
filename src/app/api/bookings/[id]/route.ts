import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"

// IDOR-Protected Booking API Endpoint
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    if (!id) {
      return NextResponse.json({ error: "Booking ID is required" }, { status: 400 })
    }

    const booking = await prisma.booking.findUnique({
      where: { id },
      include: {
        package: {
          select: {
            id: true,
            title: true,
            slug: true,
            images: true,
            destination: true,
            country: true,
            durationDays: true,
            providerId: true,
          },
        },
        availableDate: true,
        payments: true,
        paymentTransactions: {
          orderBy: { createdAt: "desc" },
        },
        bookingTravelers: true,
      },
    })

    if (!booking) {
      return NextResponse.json({ error: "Booking not found" }, { status: 404 })
    }

    const isOwner = booking.userId === session.user.id
    const isAdmin =
      session.user.role === "ADMIN" || session.user.role === "SUPER_ADMIN"

    let isPackageProvider = false
    if (session.user.role === "PROVIDER") {
      const provider = await prisma.provider.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      })
      if (provider && provider.id === booking.package.providerId) {
        isPackageProvider = true
      }
    }

    if (!isOwner && !isAdmin && !isPackageProvider) {
      return NextResponse.json(
        { error: "Forbidden: You are not authorized to view this booking" },
        { status: 403 }
      )
    }

    return NextResponse.json({ booking }, { status: 200 })
  } catch (error) {
    console.error("GET /api/bookings/[id] error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
