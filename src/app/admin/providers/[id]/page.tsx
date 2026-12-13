import { auth } from "@/auth"
import { isAdminRole } from "@/lib/authRoles"
import { redirect, notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import {
  ArrowLeft,
  Mail,
  Phone,
  Globe,
  Package,
  Star,
  CalendarCheck,
  Users,
  Shield,
  FileText,
  ExternalLink,
  MapPin,
  Clock,
  Landmark,
  AlertTriangle,
  Award,
} from "lucide-react"
import AdminPackageAccordion from "@/components/admin/AdminPackageAccordion"
import ProviderActions from "@/components/admin/ProviderActions"

function maskBankAccount(account?: string | null): string {
  if (!account) return "Not provided"
  const clean = account.replace(/\s+/g, "")
  if (clean.length <= 4) return clean
  return `•••• •••• ${clean.slice(-4)}`
}

export default async function AdminProviderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user?.id || !isAdminRole(session.user.role)) redirect("/")

  const { id } = await params

  const [provider, activeDisputesCount] = await Promise.all([
    prisma.provider.findUnique({
      where: { id },
      include: {
        user: { select: { name: true, email: true, image: true, createdAt: true } },
        packages: {
          include: {
            bookings: {
              include: {
                user: { select: { name: true, email: true, image: true } },
                availableDate: true,
              },
              orderBy: { createdAt: "desc" },
            },
            _count: { select: { reviews: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    }),
    prisma.disputeTicket.count({
      where: {
        providerId: id,
        status: { in: ["OPEN", "UNDER_REVIEW", "ESCALATED"] },
      },
    }),
  ])

  if (!provider) notFound()

  const totalBookings = provider.packages.reduce((sum, pkg) => sum + pkg.bookings.length, 0)
  const totalRevenue = provider.packages.reduce(
    (sum, pkg) =>
      sum +
      pkg.bookings
        .filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED")
        .reduce((s, b) => s + Number(b.totalAmount), 0),
    0
  )
  const packageReviewsCount = provider.packages.reduce((sum, pkg) => sum + pkg.totalReviews, 0)
  const packageAvgRating =
    packageReviewsCount > 0
      ? provider.packages.reduce(
          (sum, pkg) => sum + Number(pkg.avgRating) * pkg.totalReviews,
          0
        ) / packageReviewsCount
      : 0

  const providerServiceAvg = Number(provider.avgRating || 0)
  const providerServiceReviews = provider.totalReviews || 0

  const formatDate = (date: Date) =>
    new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
  const formatPrice = (price: unknown) => `₹${Number(price).toLocaleString("en-IN")}`

  const statusColors: Record<string, string> = {
    PENDING: "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]",
    VERIFIED: "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]",
    REJECTED: "bg-[var(--danger-soft)] text-[var(--danger)] border-[color:var(--danger-border)]",
    SUSPENDED: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="h-2"></div>

      {/* Back */}
      <div>
        <Link
          href="/admin/providers"
          className="inline-flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text)] text-sm mb-4 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to providers
        </Link>
        <h1 className="text-3xl font-bold text-[var(--text)] font-heading">Provider Details</h1>
      </div>

      {/* Provider Info Card */}
      <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--accent-soft)] border border-[color:var(--accent-border)] flex items-center justify-center flex-shrink-0">
              <span className="text-[var(--accent)] font-bold text-2xl">
                {provider.businessName[0]}
              </span>
            </div>
            <div>
              <h2 className="text-[var(--text)] text-xl font-bold font-heading">
                {provider.businessName}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-medium ${statusColors[provider.status]}`}
                >
                  <Shield className="w-3 h-3" />
                  {provider.status.charAt(0) + provider.status.slice(1).toLowerCase()}
                </span>
                {provider.baseCity && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)] text-xs">
                    <MapPin className="w-3 h-3" />
                    {provider.baseCity}
                  </span>
                )}
              </div>
            </div>
          </div>

          <ProviderActions
            providerId={provider.id}
            currentStatus={provider.status}
            userId={provider.userId}
          />
        </div>

        {(provider.rejectionReason || provider.suspensionReason) && (
          <div className="p-3.5 rounded-xl border border-[color:var(--danger-border)] bg-[var(--danger-soft)] text-xs text-[var(--danger)] space-y-1">
            <p className="font-semibold">
              {provider.status === "REJECTED" ? "Rejection Reason" : "Suspension Reason"}:
            </p>
            <p>{provider.suspensionReason || provider.rejectionReason}</p>
          </div>
        )}

        {provider.description && (
          <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
            {provider.description}
          </p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--border)]">
          <div className="flex items-center gap-2 text-[var(--text-secondary)] text-sm">
            <Mail className="w-4 h-4 text-[var(--text-muted)]" />
            <a
              href={`mailto:${provider.email || provider.user.email}`}
              className="hover:text-[var(--accent)] transition-colors truncate"
            >
              {provider.email || provider.user.email}
            </a>
          </div>
          {provider.phone && (
            <div className="flex items-center gap-2 text-[var(--text-secondary)] text-sm">
              <Phone className="w-4 h-4 text-[var(--text-muted)]" />
              <a href={`tel:${provider.phone}`} className="hover:text-[var(--accent)] transition-colors">
                {provider.phone}
              </a>
            </div>
          )}
          {provider.website && (
            <div className="flex items-center gap-2 text-[var(--text-secondary)] text-sm">
              <Globe className="w-4 h-4 text-[var(--text-muted)]" />
              <a
                href={provider.website}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--accent)] transition-colors truncate"
              >
                {provider.website}
              </a>
            </div>
          )}
        </div>

        <div className="pt-2 border-t border-[var(--border)] text-[var(--text-muted)] text-xs">
          Account owner: {provider.user.name} ({provider.user.email}) · Joined{" "}
          {formatDate(provider.user.createdAt)}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        {[
          { label: "Packages", value: provider.packages.length, icon: Package },
          { label: "Total Bookings", value: totalBookings, icon: CalendarCheck },
          { label: "Total Revenue", value: formatPrice(totalRevenue), icon: Users },
          {
            label: `Service Rating (${providerServiceReviews || packageReviewsCount})`,
            value:
              providerServiceReviews > 0
                ? `${providerServiceAvg.toFixed(1)} ★`
                : packageReviewsCount > 0
                  ? `${packageAvgRating.toFixed(1)} ★`
                  : "N/A",
            icon: Star,
          },
          {
            label: "Active Disputes",
            value: activeDisputesCount,
            icon: AlertTriangle,
            highlight: activeDisputesCount > 0,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`p-4 rounded-xl border text-center ${
              stat.highlight
                ? "border-[color:var(--danger-border)] bg-[var(--danger-soft)]"
                : "border-[var(--border)] bg-[var(--surface)]"
            }`}
          >
            <p
              className={`text-xl font-bold font-heading ${
                stat.highlight ? "text-[var(--danger)]" : "text-[var(--text)]"
              }`}
            >
              {stat.value}
            </p>
            <p className="text-[var(--text-secondary)] text-xs mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* KYC, Capabilities & Payout Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* KYC Details */}
        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
          <div className="flex items-center gap-2 text-[var(--text)] font-semibold text-sm font-heading">
            <FileText className="w-4 h-4 text-[var(--accent)]" />
            <h3>KYC &amp; Tax Compliance</h3>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between gap-2 py-1 border-b border-[var(--border)]">
              <span className="text-[var(--text-muted)]">PAN Number</span>
              <span className="font-sans tabular-nums font-medium text-[var(--text)]">
                {provider.panNumber || "Not provided"}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-[var(--border)]">
              <span className="text-[var(--text-muted)]">GSTIN</span>
              <span className="font-sans tabular-nums font-medium text-[var(--text)]">
                {provider.gstin || "Not provided"}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-[var(--border)]">
              <span className="text-[var(--text-muted)]">Tourism License</span>
              <span className="font-sans tabular-nums font-medium text-[var(--text)]">
                {provider.tourismLicenseNo || "Not provided"}
              </span>
            </div>
            <div className="pt-1 space-y-1.5">
              <p className="text-[var(--text-muted)]">Verification Documents ({provider.documents.length})</p>
              {provider.documents.length === 0 ? (
                <p className="text-[var(--text-secondary)]">No documents uploaded</p>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {provider.documents.map((docUrl, idx) => (
                    <a
                      key={`${docUrl}-${idx}`}
                      href={docUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-[var(--accent)] hover:underline truncate"
                    >
                      <span className="truncate">Document #{idx + 1}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Capabilities */}
        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
          <div className="flex items-center gap-2 text-[var(--text)] font-semibold text-sm font-heading">
            <Award className="w-4 h-4 text-[var(--accent)]" />
            <h3>Operator Capabilities</h3>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between gap-2 py-1 border-b border-[var(--border)]">
              <span className="text-[var(--text-muted)]">Base City</span>
              <span className="font-medium text-[var(--text)]">
                {provider.baseCity || "Not specified"}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-[var(--border)]">
              <span className="text-[var(--text-muted)]">Years in Business</span>
              <span className="font-medium text-[var(--text)]">
                {provider.yearsInBusiness !== null ? `${provider.yearsInBusiness} yrs` : "N/A"}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-[var(--border)]">
              <span className="text-[var(--text-muted)]">Max Group Capacity</span>
              <span className="font-medium text-[var(--text)]">
                {provider.maxGroupCapacity !== null ? `${provider.maxGroupCapacity} pax` : "N/A"}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-[var(--border)]">
              <span className="text-[var(--text-muted)] flex items-center gap-1">
                <Clock className="w-3 h-3" /> Avg Response
              </span>
              <span className="font-medium text-[var(--text)]">
                {provider.avgResponseMinutes !== null ? `~${provider.avgResponseMinutes} mins` : "N/A"}
              </span>
            </div>
            {provider.destinationsCovered.length > 0 && (
              <div className="pt-1">
                <p className="text-[var(--text-muted)] mb-1">Destinations Covered</p>
                <div className="flex flex-wrap gap-1">
                  {provider.destinationsCovered.map((d) => (
                    <span key={d} className="px-2 py-0.5 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-[11px] text-[var(--text-secondary)]">
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {provider.specializations.length > 0 && (
              <div className="pt-1">
                <p className="text-[var(--text-muted)] mb-1">Specializations</p>
                <div className="flex flex-wrap gap-1">
                  {provider.specializations.map((s) => (
                    <span key={s} className="px-2 py-0.5 rounded-full bg-[var(--accent-soft)] border border-[color:var(--accent-border)] text-[11px] text-[var(--accent)]">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {provider.languages.length > 0 && (
              <div className="pt-1">
                <p className="text-[var(--text-muted)] mb-1">Languages</p>
                <p className="text-[var(--text-secondary)]">{provider.languages.join(", ")}</p>
              </div>
            )}
          </div>
        </div>

        {/* Bank / UPI Payout Summary */}
        <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-3">
          <div className="flex items-center gap-2 text-[var(--text)] font-semibold text-sm font-heading">
            <Landmark className="w-4 h-4 text-[var(--accent)]" />
            <h3>Payout Bank / UPI</h3>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between gap-2 py-1 border-b border-[var(--border)]">
              <span className="text-[var(--text-muted)]">Account Holder</span>
              <span className="font-medium text-[var(--text)]">
                {provider.bankAccountHolder || "Not provided"}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-[var(--border)]">
              <span className="text-[var(--text-muted)]">Account Number</span>
              <span className="font-sans tabular-nums font-medium text-[var(--text)]">
                {maskBankAccount(provider.bankAccountNumber)}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1 border-b border-[var(--border)]">
              <span className="text-[var(--text-muted)]">IFSC Code</span>
              <span className="font-sans tabular-nums font-medium text-[var(--text)]">
                {provider.bankIfsc || "Not provided"}
              </span>
            </div>
            <div className="flex justify-between gap-2 py-1">
              <span className="text-[var(--text-muted)]">UPI ID</span>
              <span className="font-sans tabular-nums font-medium text-[var(--text)]">
                {provider.upiId || "Not provided"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Packages with Registrations */}
      <div className="space-y-4">
        <h2 className="text-[var(--text)] font-semibold text-lg font-heading">
          Packages ({provider.packages.length})
        </h2>

        {provider.packages.length === 0 ? (
          <div className="text-center py-12 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
            <p className="text-[var(--text-muted)] text-sm">No packages listed yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {provider.packages.map((pkg) => (
              <AdminPackageAccordion
                key={pkg.id}
                pkg={{
                  id: pkg.id,
                  title: pkg.title,
                  slug: pkg.slug,
                  destination: pkg.destination,
                  country: pkg.country,
                  durationDays: pkg.durationDays,
                  pricePerPerson: Number(pkg.pricePerPerson),
                  images: pkg.images,
                  isActive: pkg.isActive,
                  avgRating: Number(pkg.avgRating),
                  totalReviews: pkg.totalReviews,
                  category: pkg.category,
                  bookingsCount: pkg.bookings.length,
                  reviewsCount: pkg._count.reviews,
                  bookings: pkg.bookings.map((b) => ({
                    id: b.id,
                    status: b.status,
                    travelers: b.travelers,
                    totalAmount: Number(b.totalAmount),
                    createdAt: b.createdAt,
                    notes: b.notes,
                    startDate: b.availableDate.startDate,
                    endDate: b.availableDate.endDate,
                    user: b.user,
                  })),
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
