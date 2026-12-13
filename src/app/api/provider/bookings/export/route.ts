import { NextRequest, NextResponse, connection } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { isUserAdmin } from "@/lib/providerAuth"
import { BookingStatus, Prisma } from "@prisma/client"

const VALID_BOOKING_STATUSES = new Set<string>(Object.values(BookingStatus))

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '""'
  let str = String(value).replace(/\r?\n/g, " ")
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  return `"${str.replace(/"/g, '""')}"`
}

function formatDateIso(date: Date | null | undefined): string {
  if (!date) return ""
  return new Date(date).toISOString().split("T")[0]
}

export async function GET(req: NextRequest) {
  await connection()
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const isAdmin = isUserAdmin(session.user.role, session.user.email)
    const provider = isAdmin
      ? null
      : await prisma.provider.findUnique({
          where: { userId: session.user.id },
          select: { id: true, status: true },
        })

    if (!isAdmin && (!provider || provider.status !== "VERIFIED")) {
      return NextResponse.json(
        { error: "Forbidden: Verified provider access required" },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(req.url)
    const statusParam = searchParams.get("status")?.trim()
    const packageIdParam = searchParams.get("packageId")?.trim()
    const providerIdParam = isAdmin ? searchParams.get("providerId")?.trim() : undefined
    const fromParam = searchParams.get("from")?.trim()
    const toParam = searchParams.get("to")?.trim()

    if (statusParam && !VALID_BOOKING_STATUSES.has(statusParam)) {
      return NextResponse.json({ error: "Invalid status filter" }, { status: 400 })
    }

    const targetProviderId = isAdmin ? providerIdParam : provider!.id

    const where: Prisma.BookingWhereInput = {
      ...(targetProviderId ? { package: { providerId: targetProviderId } } : {}),
      ...(packageIdParam ? { packageId: packageIdParam } : {}),
      ...(statusParam ? { status: statusParam as BookingStatus } : {}),
    }

    if (fromParam || toParam) {
      const startFilter: Prisma.DateTimeFilter = {}
      if (fromParam) {
        const d = new Date(fromParam)
        if (!Number.isNaN(d.getTime())) startFilter.gte = d
      }
      if (toParam) {
        const d = new Date(toParam)
        if (!Number.isNaN(d.getTime())) startFilter.lte = d
      }
      if (Object.keys(startFilter).length > 0) {
        where.availableDate = { startDate: startFilter }
      }
    }

    const bookings = await prisma.booking.findMany({
      where,
      include: {
        user: { select: { name: true, phone: true, email: true } },
        package: { select: { title: true, destination: true } },
        availableDate: { select: { startDate: true, endDate: true } },
        bookingTravelers: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    })

    const headers = [
      "Booking ID",
      "Status",
      "Package",
      "Destination",
      "Departure Date",
      "End Date",
      "Travelers Count",
      "Primary Contact Name",
      "Primary Contact Phone",
      "Primary Contact Email",
      "Plan Type",
      "Total Amount (INR)",
      "Paid Amount (INR)",
      "Balance Due (INR)",
      "Traveler Manifest",
      "Notes",
      "Booked At",
    ]

    const rows = bookings.map((b) => {
      const manifestText = b.bookingTravelers
        .map((t) => {
          const meta = [
            t.age !== null ? `Age ${t.age}` : null,
            t.gender || null,
            t.idType && t.idNumber ? `${t.idType}: ${t.idNumber}` : null,
          ]
            .filter(Boolean)
            .join(", ")
          return meta ? `${t.fullName} (${meta})` : t.fullName
        })
        .join(" | ")

      return [
        b.id,
        b.status,
        b.package.title,
        b.package.destination,
        formatDateIso(b.customDate ?? b.availableDate.startDate),
        formatDateIso(b.availableDate.endDate),
        b.travelers,
        b.user.name || "",
        b.user.phone || "",
        b.user.email || "",
        b.planType,
        Number(b.totalAmount),
        Number(b.paidAmount),
        Number(b.balanceDue),
        manifestText,
        b.notes || "",
        new Date(b.createdAt).toISOString(),
      ]
        .map(escapeCsvCell)
        .join(",")
    })

    const csvContent = [headers.map(escapeCsvCell).join(","), ...rows].join("\r\n")

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="travely-manifest.csv"',
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    console.error("Export provider bookings CSV error:", error)
    return NextResponse.json({ error: "Failed to export bookings manifest" }, { status: 500 })
  }
}
