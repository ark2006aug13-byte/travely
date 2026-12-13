import { NextRequest, NextResponse, connection } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { isAdminRole } from "@/lib/authRoles"
import { maskBankAccountNumber, maskTaxId } from "@/lib/providerAuth"

export async function GET(_req: NextRequest) {
  void _req
  await connection()
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (!isAdminRole(session.user.role)) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, role: true },
    })

    const provider = user
      ? await prisma.provider.findUnique({ where: { userId: user.id } })
      : null

    const maskedProvider = provider
      ? {
          ...provider,
          bankAccountNumber: maskBankAccountNumber(provider.bankAccountNumber),
          panNumber: maskTaxId(provider.panNumber),
          gstin: maskTaxId(provider.gstin),
        }
      : null

    return NextResponse.json({
      session,
      dbUser: user,
      provider: maskedProvider,
    })
  } catch (error: unknown) {
    console.error("Diagnostic route error:", error)
    return NextResponse.json({ error: "Diagnostic check failed" }, { status: 500 })
  }
}
