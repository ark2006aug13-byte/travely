import { NextRequest, NextResponse, connection } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { isAdminRole } from "@/lib/authRoles"

export async function GET(req: NextRequest) {
  await connection()

  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (!isAdminRole(session.user.role)) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const rawLimit = parseInt(searchParams.get("limit") || "20", 10)
    const limit = Number.isFinite(rawLimit) ? Math.min(100, Math.max(1, rawLimit)) : 20

    const users = await prisma.user.findMany({
      where: { deletedAt: null },
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        createdAt: true,
      },
    })

    const sanitizedUsers = users.map((u) => ({
      id: u.id,
      name: u.name || "Traveler",
      email: u.email,
      role: u.role,
      image:
        u.image ||
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop",
      joinedDate: u.createdAt.toISOString().split("T")[0],
    }))

    return NextResponse.json({ users: sanitizedUsers }, { status: 200 })
  } catch (error) {
    console.error("GET /api/users error:", error)
    return NextResponse.json({ error: "Failed to fetch users" }, { status: 500 })
  }
}
