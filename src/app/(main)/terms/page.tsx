import type { Metadata } from "next"
import Link from "next/link"
import { FileText, ShieldCheck, CreditCard, AlertCircle, Scale } from "lucide-react"

export const metadata: Metadata = {
  title: "Terms of Service | Travelytrip",
  description:
    "Review the Travelytrip Terms of Service governing curated holiday bookings, ₹999 seat locks, verified providers, and traveler responsibilities.",
  alternates: { canonical: "/terms" },
}

const SECTIONS = [
  {
    icon: FileText,
    title: "1. Platform Role & Verified Curators",
    body: "Travelytrip Technologies Inc. ('Travelytrip') operates a curated travel marketplace connecting travelers with manually verified independent tour providers across India and international destinations. Every package displayed on Travelytrip undergoes provider identity, safety, and pricing transparency verification before publication.",
  },
  {
    icon: CreditCard,
    title: "2. Bookings, Seat Locks & Pricing Transparency",
    body: "Travelers may either complete full payment upfront or lock a departure batch with a ₹999 per-person Seat Lock deposit. For Seat Lock bookings, the remaining trip balance is due 7 days prior to departure. All taxes, inclusions, and exclusions are explicitly disclosed prior to checkout with zero hidden charges.",
  },
  {
    icon: ShieldCheck,
    title: "3. Cancellations & Refunds",
    body: "Travelytrip verified packages include Free cancellation up to 7 days before departure. Refunds for eligible cancellations and ₹999 lock adjustments are processed back to your original payment method in accordance with our Refund & Cancellation Policy.",
  },
  {
    icon: AlertCircle,
    title: "4. Traveler Conduct & Documentation",
    body: "Travelers are responsible for carrying valid government-issued photo identification, applicable visas, permits, and medical fitness clearances for high-altitude or adventure itineraries. Departure timings and route sequences may be adapted by ground captains for weather or safety reasons.",
  },
  {
    icon: Scale,
    title: "5. Liability & Dispute Resolution",
    body: "While Travelytrip coordinates 24/7 traveler support and mediates disputes fairly, on-ground transport, accommodation, and adventure operations are delivered by the respective verified partner. Any disputes shall be governed by applicable Indian law with jurisdiction in New Delhi.",
  },
]

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pt-6 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-6">
          <Link href="/" className="hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
            Home
          </Link>
          <span className="text-slate-300 dark:text-slate-600">/</span>
          <span className="text-slate-700 dark:text-slate-200 font-semibold">Terms of Service</span>
        </nav>

        <div className="mb-10">
          <span className="text-blue-600 dark:text-blue-400 text-[11px] font-semibold tracking-wide uppercase mb-2 inline-block">
            Legal &amp; Compliance
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
            Terms of Service
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-2">
            Effective Date: January 1, 2026 · Travelytrip Technologies Inc.
          </p>
        </div>

        <div className="space-y-4">
          {SECTIONS.map((sec) => {
            const Icon = sec.icon
            return (
              <section
                key={sec.title}
                className="p-6 sm:p-7 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs"
              >
                <div className="flex items-center gap-3 mb-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white font-heading">
                    {sec.title}
                  </h2>
                </div>
                <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed">
                  {sec.body}
                </p>
              </section>
            )
          })}
        </div>

        <div className="mt-10 p-6 rounded-2xl border border-blue-100 dark:border-slate-800 bg-gradient-to-r from-blue-50/60 to-white dark:from-slate-900 dark:to-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white font-heading">
              Questions about these terms?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Reach our compliance &amp; support desk anytime or review our Refund Policy.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/refund"
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
            >
              Refund Policy
            </Link>
            <Link
              href="/contact"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition shadow-xs"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
