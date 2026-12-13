import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { z } from "zod"
import { readJson } from "@/lib/http"
import { safeMediaUrlSchema } from "@/lib/urlSecurity"

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be between 2 and 50 characters").max(50).optional(),
  image: safeMediaUrlSchema.optional(),
  avatarUrl: safeMediaUrlSchema.optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  bio: z.string().trim().max(500).optional().nullable(),
})

export async function GET() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        bio: true,
        role: true,
        deletedAt: true,
        createdAt: true,
        referralCode: true,
      },
    })

    if (!user || user.deletedAt) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const safeUser = { ...user }
    delete (safeUser as { deletedAt?: unknown }).deletedAt
    return NextResponse.json({ user: safeUser }, { status: 200 })
  } catch (error) {
    console.error("GET /api/user/profile error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const parsedBody = await readJson(req)
    if (!parsedBody.ok) return parsedBody.response

    const parsed = updateProfileSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid profile input" },
        { status: 400 }
      )
    }

    const { name, image, avatarUrl, phone, bio } = parsed.data
    const updateData: {
      name?: string
      image?: string
      phone?: string
      bio?: string | null
    } = {}

    if (name !== undefined) updateData.name = name
    const nextImage = image ?? avatarUrl
    if (nextImage !== undefined) updateData.image = nextImage
    if (phone !== undefined) updateData.phone = phone
    if (bio !== undefined) updateData.bio = bio

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ error: "No valid fields to update" }, { status: 400 })
    }

    const existing = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { deletedAt: true },
    })

    if (!existing || existing.deletedAt) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        bio: true,
        role: true,
      },
    })

    return NextResponse.json({ message: "Profile updated successfully", user: updatedUser })
  } catch (error: unknown) {
    if ((error as { code?: string })?.code === "P2002") {
      return NextResponse.json({ error: "Phone number already in use" }, { status: 409 })
    }
    console.error("Profile update error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}

export async function DELETE() {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const userId = session.user.id
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, deletedAt: true },
    })

    if (!user || user.deletedAt) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 })
    }

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: {
          deletedAt: new Date(),
          name: "Deleted User",
          email: null,
          phone: null,
          password: null,
          image: null,
          bio: null,
        },
      })
      await tx.session.deleteMany({ where: { userId } })
      await tx.account.deleteMany({ where: { userId } })
    })

    return NextResponse.json({ message: "Account deleted successfully" }, { status: 200 })
  } catch (error) {
    console.error("DELETE /api/user/profile error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
