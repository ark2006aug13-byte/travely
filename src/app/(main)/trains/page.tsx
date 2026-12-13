import Link from "next/link"
import { Train, ArrowLeft, Compass } from "lucide-react"

export default function TrainsComingSoon() {
  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pt-20 pb-16 px-4 sm:px-6">
      <div className="max-w-xl mx-auto text-center">
        <div className="p-8 sm:p-10 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xl relative overflow-hidden">
          <div className="w-16 h-16 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xs animate-bounce">
            <Train className="w-8 h-8" />
          </div>

          <div className="inline-block px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 text-[10px] font-black uppercase tracking-wider mb-4">
            Coming Soon • IRCTC Integration
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white font-heading mb-3">
            Train Tickets & Rail Tours
          </h1>

          <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mb-6 leading-relaxed">
            Direct authorized IRCTC train bookings, Vande Bharat expresses, and luxury heritage rail packages with zero payment gateway fees.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-2.5">
            <Link
              href="/packages"
              className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <Compass className="w-4 h-4" />
              <span>Explore Rail Packages</span>
            </Link>

            <Link
              href="/"
              className="w-full sm:w-auto py-3 px-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center justify-center gap-1.5"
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
