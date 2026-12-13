import Link from "next/link"
import { Plane, ArrowLeft, Compass } from "lucide-react"

export default function FlightsComingSoon() {
  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pt-10 pb-16 px-4 sm:px-6">
      <div className="max-w-xl mx-auto">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-4">
          <Link href="/" className="hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
            Home
          </Link>
          <span className="text-slate-300 dark:text-slate-600">/</span>
          <span className="text-slate-700 dark:text-slate-200 font-semibold">Flights</span>
        </nav>

        <div className="text-center p-8 sm:p-10 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm relative overflow-hidden">
          <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-xs">
            <Plane className="w-8 h-8 rotate-45" />
          </div>

          <div className="inline-block px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/50 dark:border-blue-800/50 text-blue-600 dark:text-blue-400 text-[11px] font-semibold tracking-wide uppercase mb-3">
            Coming Soon • Super-App Integration
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-heading mb-3">
            Domestic & International Flights
          </h1>

          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-normal mb-6 leading-relaxed">
            We are integrating direct airfare feeds with zero convenience fees, instant rescheduling, and curated flight + package combos.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <Link
              href="/packages"
              className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-md shadow-blue-600/20 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <Compass className="w-4 h-4" />
              <span>Explore Flight-Inclusive Packages</span>
            </Link>

            <Link
              href="/"
              className="w-full sm:w-auto py-3 px-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back Home</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
