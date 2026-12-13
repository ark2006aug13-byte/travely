// src/app/api/provider/packages/[id]/dates/route.ts
import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { isUserAdmin } from "@/lib/providerAuth"
import { z } from "zod"
import { readJson } from "@/lib/http"

const createDateSchema = z.object({
  startDate: z.string().min(1),
  endDate: z.string().min(1),
  spotsLeft: z.coerce.number().int().min(1).max(500),
})

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const { id } = await params
    const isAdmin = isUserAdmin(session.user.role, session.user.email)

    const provider = isAdmin
      ? null
      : await prisma.provider.findUnique({ where: { userId: session.user.id } })
    if (!isAdmin && !provider) return NextResponse.json({ error: "Provider not found" }, { status: 404 })

    const pkg = await prisma.package.findFirst({
      where: { id, deletedAt: null, ...(isAdmin ? {} : { providerId: provider!.id }) },
    })
    if (!pkg) return NextResponse.json({ error: "Package not found" }, { status: 404 })

    const dates = await prisma.availableDate.findMany({
      where: { packageId: id },
      orderBy: { startDate: "asc" },
    })

    return NextResponse.json({ dates })
  } catch (error) {
    console.error("Get dates error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = createDateSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json({ error: "Missing or invalid date fields" }, { status: 400 })
    }

    const startDate = new Date(parsed.data.startDate)
    const endDate = new Date(parsed.data.endDate)
    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate < startDate
    ) {
      return NextResponse.json({ error: "Invalid startDate or endDate" }, { status: 400 })
    }

    const { id } = await params
    const isAdmin = isUserAdmin(session.user.role, session.user.email)

    const provider = isAdmin
      ? null
      : await prisma.provider.findUnique({ where: { userId: session.user.id } })
    if (!isAdmin && (!provider || provider.status !== "VERIFIED")) {
      return NextResponse.json({ error: "Provider not verified" }, { status: 403 })
    }

    const pkg = await prisma.package.findFirst({
      where: { id, deletedAt: null, ...(isAdmin ? {} : { providerId: provider!.id }) },
    })
    if (!pkg) return NextResponse.json({ error: "Package not found" }, { status: 404 })

    const date = await prisma.availableDate.create({
      data: {
        packageId: id,
        startDate,
        endDate,
        spotsLeft: parsed.data.spotsLeft,
        isAvailable: true,
      },
    })

    return NextResponse.json({ date }, { status: 201 })
  } catch (error) {
    console.error("Add date error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
