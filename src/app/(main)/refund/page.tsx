import type { Metadata } from "next"
import Link from "next/link"
import { ShieldCheck, Clock, RefreshCw, CheckCircle2 } from "lucide-react"

export const metadata: Metadata = {
  title: "Cancellation & Refund Policy | Travelytrip",
  description:
    "Free cancellation up to 7 days before departure. Transparent ₹999 Seat Lock and full-payment refund timelines on Travelytrip.",
  alternates: { canonical: "/refund" },
}

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pt-6 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-6">
          <Link href="/" className="hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
            Home
          </Link>
          <span className="text-slate-300 dark:text-slate-600">/</span>
          <span className="text-slate-700 dark:text-slate-200 font-semibold">Cancellation &amp; Refund Policy</span>
        </nav>

        <div className="mb-8">
          <span className="text-blue-600 dark:text-blue-400 text-[11px] font-semibold tracking-wide uppercase mb-2 inline-block">
            Traveler Protection Guarantee
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
            Cancellation &amp; Refund Policy
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-2 max-w-2xl leading-relaxed">
            Every verified trip on Travelytrip comes with clear, upfront terms and zero hidden cancellation fees.
          </p>
        </div>

        {/* Highlight Banner */}
        <div className="mb-8 p-5 sm:p-6 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-emerald-950 dark:text-emerald-200 font-heading">
              Free cancellation up to 7 days before departure
            </h2>
            <p className="text-xs sm:text-sm text-emerald-800 dark:text-emerald-300/90 mt-1 leading-relaxed">
              Cancel 7 or more days ahead of your scheduled batch start date and receive a 100% refund with zero deductions — whether you paid in full or reserved with a ₹999 Seat Lock.
            </p>
          </div>
        </div>

        {/* Refund Tiers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                ₹999 Seat Lock Deposit
              </h3>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <li>
                <strong className="text-slate-900 dark:text-white">7+ days before departure:</strong> 100% refund of your ₹999 lock deposit &amp; debited wallet credits (or free batch reschedule at zero penalty).
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Balance due window:</strong> Remaining trip fare is payable 15 days before departure to confirm final vouchers.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">3 to 7 days before departure:</strong> ₹999 lock deposit is retained (if only the lock deposit was paid) + 100% of debited wallet credits refunded.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Under 72 hours (3 days) before departure:</strong> Non-refundable once hotel &amp; transport allocations are finalized, unless cancelled by the provider.
              </li>
            </ul>
          </div>

          <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white font-heading">
                Full-Payment Bookings
              </h3>
            </div>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <li>
                <strong className="text-slate-900 dark:text-white">7+ days before departure:</strong> 100% full refund of cash paid &amp; debited wallet credits — Free cancellation up to 7 days before departure.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">3 to 7 days before departure:</strong> 50% refund of cash paid + 100% of debited wallet credits.
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Less than 72 hours (3 days) / no-show:</strong> Non-refundable once hotel &amp; transport allocations are finalized.
              </li>
            </ul>
          </div>
        </div>

        {/* Provider Cancellation & Timeline */}
        <div className="p-6 sm:p-7 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
          <div className="flex items-center gap-2.5">
            <RefreshCw className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading">
              Refund Processing &amp; Provider Cancellations
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            If a verified provider declines or cancels a departure due to weather, minimum group size, or operational reasons, you receive a 100% instant refund regardless of how close it is to departure. Approved refunds are initiated within 24 hours back to your original UPI, card, or bank account and settle within 5–7 business days.
          </p>
        </div>

        <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Need help cancelling or rescheduling an upcoming trip?
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/bookings"
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
            >
              View My Bookings
            </Link>
            <Link
              href="/contact"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition shadow-xs"
            >
              Contact 24/7 Support
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
