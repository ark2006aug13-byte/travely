import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ensureVerifiedProvider, isUserAdmin } from "@/lib/providerAuth"
import Link from "next/link"
import {
  Clock,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Building2,
  ShieldCheck,
  CreditCard,
  MapPin,
} from "lucide-react"
import PartnerTopBar from "@/components/provider/PartnerTopBar"
import ProviderSidebar from "@/components/provider/ProviderSidebar"

export default async function ProviderLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login?callbackUrl=/provider/dashboard")

  const isAdmin = isUserAdmin(session.user.role, session.user.email)
  const provider = await ensureVerifiedProvider(session.user)

  if (!provider) redirect("/become-provider")

  // PENDING REVIEW STATE: Full Application Tracker & Submitted Dossier
  if (!isAdmin && provider.status === "PENDING") {
    const submittedDate = provider.createdAt
      ? new Date(provider.createdAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "Recently"

    const hasKyc = Boolean(
      provider.panNumber ||
        provider.gstin ||
        provider.tourismLicenseNo ||
        (provider.documents && provider.documents.length > 0)
    )

    const hasBank = Boolean(
      (provider.bankAccountHolder && provider.bankAccountNumber && provider.bankIfsc) ||
        provider.upiId
    )

    return (
      <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 pt-20 pb-16 flex items-center justify-center px-4 sm:px-6">
        <div className="max-w-2xl w-full p-6 sm:p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-6 shadow-xl">
          {/* Header */}
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900/60 flex items-center justify-center shrink-0">
              <Clock className="w-7 h-7 text-amber-500 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  Application Under Review
                </span>
                <span className="text-xs text-slate-400">ID: {provider.id.slice(-8).toUpperCase()}</span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white font-heading">
                {provider.businessName}
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">
                Submitted on {submittedDate}. Our partner operations desk typically verifies applications within 1–2 business days.
              </p>
            </div>
          </div>

          {/* 4-Step Interactive Application Tracker */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-850 border border-slate-200/80 dark:border-slate-800 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Application Tracker
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {/* Step 1 */}
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/50">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">1. Application Submitted</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Received on {submittedDate}</p>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/50">
                <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">2. Business Profile Review</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {provider.baseCity || "Base city"} · {provider.destinationsCovered.length} destination(s)
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {hasKyc ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">3. KYC &amp; Tax Verification</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {hasKyc ? "Documents submitted" : "Pending document submission"}
                  </p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                {hasBank ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">4. Payout Escrow Activation</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {hasBank ? "Settlement details configured" : "Pending bank/UPI setup"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Submitted Profile Dossier */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Submitted Profile Dossier
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
                  <Building2 className="w-3 h-3 text-blue-500" /> Business Details
                </span>
                <p className="font-bold text-slate-900 dark:text-white">{provider.businessName}</p>
                <p className="text-slate-500">{provider.baseCity ? `City: ${provider.baseCity}` : "City not provided"}</p>
                <p className="text-slate-500 tabular-nums">
                  {provider.yearsInBusiness ? `${provider.yearsInBusiness} Years in Operation` : "New Operator"}
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-emerald-500" /> Coverage &amp; Niches
                </span>
                <p className="font-bold text-slate-900 dark:text-white">
                  {provider.destinationsCovered.length > 0
                    ? provider.destinationsCovered.slice(0, 3).join(", ")
                    : "Pan-India"}
                </p>
                <p className="text-slate-500">
                  {provider.specializations.length > 0
                    ? provider.specializations.join(" • ")
                    : "Curated Tours"}
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3 text-amber-500" /> KYC &amp; Compliance
                </span>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  PAN: {provider.panNumber || "Not submitted"}
                </p>
                <p className="text-slate-500">
                  GSTIN: {provider.gstin || "N/A"} · Lic: {provider.tourismLicenseNo || "N/A"}
                </p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
                  <CreditCard className="w-3 h-3 text-purple-500" /> Payout Destination
                </span>
                <p className="font-semibold text-slate-800 dark:text-slate-200">
                  {provider.upiId ? `UPI: ${provider.upiId}` : provider.bankIfsc ? `Bank IFSC: ${provider.bankIfsc}` : "Pending Setup"}
                </p>
                <p className="text-slate-500">
                  {provider.bankAccountNumber ? `A/C: ****${provider.bankAccountNumber.slice(-4)}` : "Direct NEFT / UPI"}
                </p>
              </div>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="pt-2 flex flex-col sm:flex-row items-center gap-3 border-t border-slate-100 dark:border-slate-800">
            <Link
              href="/become-provider"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <span>Edit Application Details</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Back to Travelytrip
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // REJECTED OR SUSPENDED STATE
  if (!isAdmin && (provider.status === "REJECTED" || provider.status === "SUSPENDED")) {
    const isRejected = provider.status === "REJECTED"
    const reasonText = isRejected
      ? provider.rejectionReason
      : provider.suspensionReason

    return (
      <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 pt-20 flex items-center justify-center px-6">
        <div className="max-w-lg w-full p-8 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-5 shadow-xl">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900/60 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6 text-amber-500" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white font-heading">
                {isRejected ? "Application Requires Changes" : "Provider Account Suspended"}
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-0.5">
                {provider.businessName} · Status: {provider.status}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 text-sm">
            <p className="font-semibold text-amber-800 dark:text-amber-300 mb-1">
              {isRejected ? "Admin Rejection Reason" : "Suspension Reason"}
            </p>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-xs">
              {reasonText ||
                (isRejected
                  ? "Your application needs updates before verification. Please review your details and resubmit."
                  : "Your provider account has been suspended. Please contact support for assistance.")}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isRejected ? (
              <Link
                href="/become-provider"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
              >
                Edit &amp; Resubmit Application <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
              >
                Contact Support <ArrowRight className="w-4 h-4" />
              </Link>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white text-sm font-medium transition-colors"
            >
              Back to Travelytrip
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Exact live database counts for navigation badges — ZERO mock fallbacks
  const [packageCount, bookingCount, inquiryCount] = await Promise.all([
    prisma.package.count({
      where: { providerId: provider.id, deletedAt: null },
    }).catch(() => 0),
    prisma.booking.count({
      where: { package: { providerId: provider.id } },
    }).catch(() => 0),
    prisma.inquiry.count({
      where: { package: { providerId: provider.id } },
    }).catch(() => 0),
  ])

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 flex flex-col font-sans">
      {/* ── DEDICATED PARTNER TOP BAR ── */}
      <PartnerTopBar user={session.user} />

      <div className="flex flex-col md:flex-row flex-1 relative">
        {/* ── LEFT SIDEBAR & MOBILE NAV STRIP ── */}
        <ProviderSidebar
          provider={{
            id: provider.id,
            businessName: provider.businessName,
            avgRating: provider.avgRating ? Number(provider.avgRating) : 0,
            status: provider.status,
          }}
          counts={{
            packages: packageCount,
            bookings: bookingCount,
            inquiries: inquiryCount,
          }}
        />

        {/* ── MAIN CONTENT CONTAINER ── */}
        <main className="flex-1 md:ml-64 p-4 sm:p-6 lg:p-8 min-h-[calc(100vh-4rem)] bg-slate-50/60 dark:bg-slate-950">
          {children}
        </main>
      </div>
    </div>
  )
}
