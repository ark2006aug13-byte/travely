import { auth } from "@/auth"
import { isAdminRole } from "@/lib/authRoles"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import Image from "next/image"
import PackageToggle from "@/components/admin/PackageToggle"
import { Eye, MapPin, Clock, Star, ShieldAlert } from "lucide-react"

const MODERATION_TABS = [
  { key: "ALL", label: "All" },
  { key: "PENDING_REVIEW", label: "Pending Review" },
  { key: "APPROVED", label: "Approved" },
  { key: "CHANGES_REQUESTED", label: "Changes Requested" },
  { key: "SUSPENDED", label: "Suspended" },
] as const

const moderationBadgeStyles: Record<string, string> = {
  APPROVED: "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]",
  PENDING_REVIEW: "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]",
  CHANGES_REQUESTED: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
  SUSPENDED: "bg-[var(--danger-soft)] text-[var(--danger)] border-[color:var(--danger-border)]",
  DRAFT: "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)]",
}

const moderationLabels: Record<string, string> = {
  APPROVED: "Approved",
  PENDING_REVIEW: "Pending Review",
  CHANGES_REQUESTED: "Changes Requested",
  SUSPENDED: "Suspended",
  DRAFT: "Draft",
}

export default async function AdminPackagesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; moderation?: string }>
}) {
  const session = await auth()
  if (!session?.user?.id || !isAdminRole(session.user.role)) redirect("/")

  const resolvedParams = await searchParams
  const q = resolvedParams.q?.trim() || ""
  const activeTab = resolvedParams.moderation?.toUpperCase() || "ALL"

  const allPackages = await prisma.package.findMany({
    where: {
      deletedAt: null,
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { destination: { contains: q, mode: "insensitive" } },
              {
                provider: {
                  businessName: { contains: q, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    },
    include: {
      provider: { select: { id: true, businessName: true, status: true } },
      _count: { select: { bookings: true, reviews: true } },
    },
    orderBy: { createdAt: "desc" },
  })

  const filteredPackages =
    activeTab === "ALL"
      ? allPackages
      : allPackages.filter((p) => p.moderationStatus === activeTab)

  const counts: Record<string, number> = {
    ALL: allPackages.length,
    PENDING_REVIEW: allPackages.filter((p) => p.moderationStatus === "PENDING_REVIEW").length,
    APPROVED: allPackages.filter((p) => p.moderationStatus === "APPROVED").length,
    CHANGES_REQUESTED: allPackages.filter((p) => p.moderationStatus === "CHANGES_REQUESTED").length,
    SUSPENDED: allPackages.filter((p) => p.moderationStatus === "SUSPENDED").length,
  }

  const formatPrice = (price: unknown) => `₹${Number(price).toLocaleString("en-IN")}`

  const buildTabHref = (tabKey: string) => {
    const params = new URLSearchParams()
    if (q) params.set("q", q)
    if (tabKey !== "ALL") params.set("moderation", tabKey)
    const qs = params.toString()
    return qs ? `/admin/packages?${qs}` : "/admin/packages"
  }

  return (
    <div className="space-y-6">
      <div className="h-2"></div>
      <div>
        <h1 className="text-3xl font-bold text-[var(--text)] font-heading">Packages &amp; Moderation</h1>
        <p className="text-[var(--text-secondary)] mt-1">
          {allPackages.length} total · {allPackages.filter((p) => p.isActive).length} active ·{" "}
          {counts.PENDING_REVIEW} pending review
        </p>
      </div>

      {/* Moderation Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {MODERATION_TABS.map((tab) => {
          const isCurrent = activeTab === tab.key
          return (
            <Link
              key={tab.key}
              href={buildTabHref(tab.key)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                isCurrent
                  ? "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]"
                  : "bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                  isCurrent ? "bg-white/20 text-white" : "bg-[var(--surface-2)] text-[var(--text-muted)]"
                }`}
              >
                {counts[tab.key] ?? 0}
              </span>
            </Link>
          )
        })}
      </div>

      {filteredPackages.length === 0 ? (
        <div className="p-10 text-center rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <p className="text-[var(--text-secondary)] text-sm">No packages match this moderation filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPackages.map((pkg) => (
            <div
              key={pkg.id}
              className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] transition-all"
            >
              <div className="relative w-full sm:w-20 h-32 sm:h-20 rounded-xl overflow-hidden bg-[var(--surface-2)] flex-shrink-0">
                {pkg.images[0] && (
                  <Image src={pkg.images[0]} alt={pkg.title} fill unoptimized className="object-cover" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-[var(--text)] font-semibold text-sm font-heading line-clamp-1">
                      {pkg.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-0.5">
                      <Link
                        href={`/admin/providers/${pkg.provider.id}`}
                        className="text-[var(--accent)] hover:underline text-xs font-medium"
                      >
                        {pkg.provider.businessName}
                      </Link>
                      {pkg.provider.status !== "VERIFIED" && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--warning)]">
                          <ShieldAlert className="w-3 h-3" />
                          Provider {pkg.provider.status.toLowerCase()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                    <span
                      className={`px-2.5 py-1 rounded-full border text-xs font-medium ${
                        moderationBadgeStyles[pkg.moderationStatus] ?? moderationBadgeStyles.DRAFT
                      }`}
                    >
                      {moderationLabels[pkg.moderationStatus] ?? pkg.moderationStatus}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full border text-xs font-medium ${
                        pkg.isActive
                          ? "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]"
                          : "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)]"
                      }`}
                    >
                      {pkg.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 mt-2 text-[var(--text-secondary)] text-xs">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {pkg.destination}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {pkg.durationDays} days
                  </span>
                  <span className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-[var(--warning)]" />
                    {Number(pkg.avgRating).toFixed(1)}
                  </span>
                  <span>{pkg._count.bookings} bookings</span>
                  <span className="text-[var(--text-secondary)] font-medium">
                    {formatPrice(pkg.pricePerPerson)}/person
                  </span>
                </div>

                {pkg.moderationNotes && (
                  <div className="mt-2.5 px-3 py-2 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text-secondary)]">
                    <strong className="text-[var(--text)]">Moderation Note:</strong> {pkg.moderationNotes}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-start gap-3 mt-3 pt-3 border-t border-[var(--border)]">
                  <Link
                    href={`/packages/${pkg.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text)] text-xs transition-colors shrink-0 py-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </Link>
                  <PackageToggle
                    packageId={pkg.id}
                    isActive={pkg.isActive}
                    moderationStatus={pkg.moderationStatus}
                    moderationNotes={pkg.moderationNotes}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
