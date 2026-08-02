import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"

export async function GET(req: NextRequest) {
  try {
    const session = await auth()
    if (!session) {
      return NextResponse.json({ error: "No session found" })
    }

    const user = await prisma.user.findUnique({
      where: { email: session.user?.email || "" },
      select: { id: true, role: true }
    })

    const provider = user 
      ? await prisma.provider.findUnique({ where: { userId: user.id } })
      : null

    return NextResponse.json({
      session,
      dbUser: user,
      provider
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message })
  }
}
