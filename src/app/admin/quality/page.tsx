import { auth } from "@/auth"
import { isAdminRole } from "@/lib/authRoles"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import AdminQualityClient, {
  type AuditLogItem,
  type DisputeItem,
  type FlaggedProviderItem,
} from "@/components/admin/AdminQualityClient"

export const metadata = {
  title: "Quality Radar & Disputes | Admin | Travelytrip",
}

export default async function AdminQualityPage() {
  const session = await auth()
  if (!session?.user?.id || !isAdminRole(session.user.role)) redirect("/")

  const [providers, disputes, auditLogs] = await Promise.all([
    prisma.provider.findMany({
      include: {
        packages: {
          select: {
            bookings: {
              select: { status: true },
            },
          },
        },
        disputes: {
          where: { status: { in: ["OPEN", "UNDER_REVIEW", "ESCALATED"] } },
          select: { id: true },
        },
      },
    }),
    prisma.disputeTicket.findMany({
      include: {
        user: { select: { name: true, email: true } },
        provider: { select: { id: true, businessName: true } },
        booking: {
          select: {
            totalAmount: true,
            paidAmount: true,
            status: true,
            package: { select: { title: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.adminAuditLog.findMany({
      include: {
        admin: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ])

  const flaggedProviders: FlaggedProviderItem[] = providers
    .map((prov) => {
      const allBookings = prov.packages.flatMap((pkg) => pkg.bookings)
      const totalBookings = allBookings.length
      const cancelledBookings = allBookings.filter(
        (b) => b.status === "CANCELLED" || b.status === "REJECTED" || b.status === "REFUNDED"
      ).length
      const cancellationRate =
        totalBookings > 0 ? (cancelledBookings / totalBookings) * 100 : 0
      const avgRating = Number(prov.avgRating || 0)
      const openDisputesCount = prov.disputes.length

      const flags: string[] = []
      if (avgRating > 0 && avgRating < 3.5) {
        flags.push(`Low Service Rating (${avgRating.toFixed(1)}★)`)
      }
      if (totalBookings >= 2 && cancellationRate >= 25) {
        flags.push(`High Cancellation Rate (${cancellationRate.toFixed(0)}%)`)
      }
      if (openDisputesCount > 0) {
        flags.push(`${openDisputesCount} Open Dispute${openDisputesCount > 1 ? "s" : ""}`)
      }

      return {
        id: prov.id,
        businessName: prov.businessName,
        status: prov.status,
        avgRating,
        totalReviews: prov.totalReviews,
        totalBookings,
        cancelledBookings,
        cancellationRate,
        openDisputesCount,
        flags,
      }
    })
    .filter((p) => p.flags.length > 0)

  const serializedDisputes: DisputeItem[] = disputes.map((d) => ({
    id: d.id,
    referenceCode: d.referenceCode,
    bookingId: d.bookingId,
    category: d.category,
    description: d.description,
    status: d.status,
    resolutionNotes: d.resolutionNotes,
    refundAmount: d.refundAmount !== null ? Number(d.refundAmount) : null,
    createdAt: d.createdAt.toISOString(),
    user: d.user,
    provider: d.provider,
    booking: {
      totalAmount: Number(d.booking.totalAmount),
      paidAmount: Number(d.booking.paidAmount),
      status: d.booking.status,
      packageTitle: d.booking.package.title,
    },
  }))

  const serializedLogs: AuditLogItem[] = auditLogs.map((log) => ({
    id: log.id,
    action: log.action,
    targetType: log.targetType,
    targetId: log.targetId,
    reason: log.reason,
    createdAt: log.createdAt.toISOString(),
    adminName: log.admin.name,
    adminEmail: log.admin.email,
  }))

  return (
    <div className="max-w-6xl mx-auto">
      <AdminQualityClient
        flaggedProviders={flaggedProviders}
        disputes={serializedDisputes}
        auditLogs={serializedLogs}
      />
    </div>
  )
}
