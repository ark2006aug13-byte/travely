// src/app/api/provider/packages/[id]/dates/[dateId]/route.ts
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { isUserAdmin } from "@/lib/providerAuth"

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; dateId: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id, dateId } = await params
    const isAdmin = isUserAdmin(session.user.role, session.user.email)

    const provider = isAdmin
      ? null
      : await prisma.provider.findUnique({ where: { userId: session.user.id } })
    if (!isAdmin && (!provider || provider.status !== "VERIFIED")) {
      return NextResponse.json(
        { error: "Forbidden: Verified provider access required" },
        { status: 403 }
      )
    }

    const pkg = await prisma.package.findFirst({
      where: { id, ...(isAdmin ? {} : { providerId: provider!.id }) },
    })
    if (!pkg) return NextResponse.json({ error: "Package not found" }, { status: 404 })

    const date = await prisma.availableDate.findFirst({
      where: { id: dateId, packageId: id },
    })
    if (!date) return NextResponse.json({ error: "Date not found" }, { status: 404 })

    const bookings = await prisma.booking.findFirst({
      where: {
        availableDateId: dateId,
        status: { in: ["CONFIRMED", "PENDING"] },
      },
    })

    if (bookings) {
      return NextResponse.json(
        { error: "Cannot delete a date with active bookings" },
        { status: 409 }
      )
    }

    await prisma.availableDate.delete({ where: { id: dateId } })

    return NextResponse.json({ message: "Date deleted" })
  } catch (error) {
    console.error("Delete date error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
