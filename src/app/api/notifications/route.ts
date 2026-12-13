import { NextRequest, NextResponse, connection } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { z } from "zod"
import { readJson } from "@/lib/http"

const markReadSchema = z
  .object({
    notificationId: z.string().trim().min(1).optional(),
    markAllRead: z.boolean().optional(),
  })
  .refine((d) => Boolean(d.notificationId) || d.markAllRead === true, {
    message: "Provide notificationId or markAllRead: true",
  })

export async function GET() {
  try {
    await connection()
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const [notifications, unreadCount] = await Promise.all([
      prisma.appNotification.findMany({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
      prisma.appNotification.count({
        where: { userId: session.user.id, isRead: false },
      }),
    ])

    return NextResponse.json({ notifications, unreadCount })
  } catch (error) {
    console.error("Get notifications error:", error)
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

    const parsed = markReadSchema.safeParse(parsedBody.data)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid notification update payload" },
        { status: 400 }
      )
    }

    const { notificationId, markAllRead } = parsed.data

    if (markAllRead) {
      await prisma.appNotification.updateMany({
        where: { userId: session.user.id, isRead: false },
        data: { isRead: true },
      })
    } else if (notificationId) {
      await prisma.appNotification.updateMany({
        where: { id: notificationId, userId: session.user.id },
        data: { isRead: true },
      })
    }

    const unreadCount = await prisma.appNotification.count({
      where: { userId: session.user.id, isRead: false },
    })

    return NextResponse.json({ success: true, unreadCount })
  } catch (error) {
    console.error("Update notifications error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
