import { auth } from "@/auth"
import { isAdminRole } from "@/lib/authRoles"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import AdminPayoutsClient, { type AdminPayoutItem } from "@/components/admin/AdminPayoutsClient"

export const metadata = {
  title: "Payouts Console | Admin | Travelytrip",
}

function maskAccount(acct: string | null): string | null {
  if (!acct) return null
  const clean = acct.replace(/\s+/g, "")
  if (clean.length <= 4) return clean
  return `•••• ${clean.slice(-4)}`
}

export default async function AdminPayoutsPage() {
  const session = await auth()
  if (!session?.user?.id || !isAdminRole(session.user.role)) redirect("/")

  const payouts = await prisma.providerPayout.findMany({
    include: {
      provider: {
        select: {
          id: true,
          businessName: true,
          bankAccountHolder: true,
          bankAccountNumber: true,
          bankIfsc: true,
          upiId: true,
        },
      },
      booking: {
        select: {
          status: true,
          package: { select: { title: true } },
        },
      },
    },
    orderBy: [{ status: "asc" }, { eligibleAt: "asc" }],
    take: 150,
  })

  const serialized: AdminPayoutItem[] = payouts.map((p) => ({
    id: p.id,
    providerId: p.providerId,
    bookingId: p.bookingId,
    grossAmount: Number(p.grossAmount),
    commissionAmount: Number(p.commissionAmount),
    tdsAmount: Number(p.tdsAmount),
    netPayoutAmount: Number(p.netPayoutAmount),
    status: p.status,
    eligibleAt: p.eligibleAt.toISOString(),
    paidAt: p.paidAt ? p.paidAt.toISOString() : null,
    utrNumber: p.utrNumber,
    notes: p.notes,
    provider: {
      id: p.provider.id,
      businessName: p.provider.businessName,
      bankAccountHolder: p.provider.bankAccountHolder,
      bankAccountNumberMasked: maskAccount(p.provider.bankAccountNumber),
      bankIfsc: p.provider.bankIfsc,
      upiId: p.provider.upiId,
    },
    booking: {
      status: p.booking.status,
      packageTitle: p.booking.package.title,
    },
  }))

  return (
    <div className="max-w-6xl mx-auto">
      <AdminPayoutsClient payouts={serialized} />
    </div>
  )
}
