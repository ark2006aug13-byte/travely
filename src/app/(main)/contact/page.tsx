import type { Metadata } from "next"
import Link from "next/link"
import { Phone, Mail, Clock, MapPin } from "lucide-react"
import ContactFormClient from "@/components/contact/ContactFormClient"

export const metadata: Metadata = {
  title: "Contact & 24/7 Support | Travelytrip",
  description:
    "Reach Travelytrip's 24/7 travel support desk for custom quotes, booking assistance, cancellations, or provider partnerships.",
  alternates: { canonical: "/contact" },
}

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pt-6 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-6">
          <Link href="/" className="hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
            Home
          </Link>
          <span className="text-slate-300 dark:text-slate-600">/</span>
          <span className="text-slate-700 dark:text-slate-200 font-semibold">Contact &amp; Support</span>
        </nav>

        <div className="mb-10">
          <span className="text-blue-600 dark:text-blue-400 text-[11px] font-semibold tracking-wide uppercase mb-2 inline-block">
            24/7 Traveler Concierge
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
            Contact Travelytrip Support
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-2 max-w-2xl leading-relaxed">
            Have a question about an upcoming batch, custom family trip, or refund status? Send us a message below and receive an instant reference code.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Contact Form */}
          <div className="lg:col-span-2 p-6 sm:p-8 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white font-heading mb-4">
              Send Us a Message
            </h2>
            <ContactFormClient />
          </div>

          {/* Support Info Sidebar */}
          <div className="space-y-4">
            <div className="p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">24/7 Hotline</h3>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">+91 98765 43210</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Phone &amp; WhatsApp Desk</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Email</h3>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">support@travely.com</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Typical reply under 2 hours</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Support Hours</h3>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">24 Hours · 7 Days</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Dedicated on-trip captain help</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Headquarters</h3>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">New Delhi, India</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Travelytrip Technologies Inc.</p>
                </div>
              </div>
            </div>

            <div className="p-5 rounded-2xl border border-blue-100 dark:border-slate-800 bg-blue-50/50 dark:bg-slate-900 space-y-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white font-heading">
                Quick Policy Links
              </h3>
              <div className="flex flex-col gap-1.5 text-xs">
                <Link href="/refund" className="text-blue-600 dark:text-blue-400 hover:underline">
                  Free cancellation up to 7 days before departure →
                </Link>
                <Link href="/about#faqs" className="text-blue-600 dark:text-blue-400 hover:underline">
                  Frequently Asked Questions →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
