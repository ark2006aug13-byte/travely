import type { Metadata } from "next"
import Link from "next/link"
import { Lock, Database, Eye, UserCheck, Mail } from "lucide-react"

export const metadata: Metadata = {
  title: "Privacy Policy | Travelytrip",
  description:
    "How Travelytrip collects, safeguards, and lets you manage or delete your personal travel profile and booking records.",
  alternates: { canonical: "/privacy" },
}

const SECTIONS = [
  {
    icon: Database,
    title: "1. Information We Collect",
    body: "We collect information you provide when creating an account, saving wishlists, submitting trip inquiries, or completing a booking — including your name, email address, phone number, traveler count, and booking references. Payment card and UPI details are processed directly through Razorpay and are never stored on Travelytrip servers.",
  },
  {
    icon: Eye,
    title: "2. How We Use Your Data",
    body: "Your data is used strictly to coordinate confirmed departures, share booking vouchers with verified tour providers, personalize AI itinerary recommendations you initiate, send booking status notifications, and deliver 24/7 on-trip customer support.",
  },
  {
    icon: Lock,
    title: "3. Data Protection & Third-Party Sharing",
    body: "We never sell your personal contact information to third-party marketers. Essential booking details are shared solely with the assigned verified tour provider for the package you book and with our payment gateway partner for transaction settlement and fraud prevention.",
  },
  {
    icon: UserCheck,
    title: "4. Your Rights & Account Deletion",
    body: "You can inspect your bookings, update profile preferences, or permanently soft-delete your account and active sessions at any time from your Profile settings. Upon deletion, personal identifiers are anonymized while retaining mandatory statutory financial audit logs.",
  },
  {
    icon: Mail,
    title: "5. Privacy & Security Contact",
    body: "For data access requests, privacy questions, or security disclosures, contact our privacy officer through the Travelytrip Contact page or at privacy@travely.com.",
  },
]

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pt-6 pb-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-6">
          <Link href="/" className="hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
            Home
          </Link>
          <span className="text-slate-300 dark:text-slate-600">/</span>
          <span className="text-slate-700 dark:text-slate-200 font-semibold">Privacy Policy</span>
        </nav>

        <div className="mb-10">
          <span className="text-blue-600 dark:text-blue-400 text-[11px] font-semibold tracking-wide uppercase mb-2 inline-block">
            Trust &amp; Privacy
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
            Privacy Policy
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-2">
            Last Updated: January 1, 2026 · Travelytrip Technologies Inc.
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
              Manage your account preferences
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Update your personal details or request account removal anytime.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/profile"
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
            >
              Account Settings
            </Link>
            <Link
              href="/contact"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition shadow-xs"
            >
              Privacy Support
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
