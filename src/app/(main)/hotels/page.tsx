import Link from "next/link"
import { Building2, ArrowLeft, Bell } from "lucide-react"

export default function HotelsComingSoon() {
  return (
    <div className="min-h-screen bg-[var(--bg)] pt-32 pb-16 px-6 flex flex-col items-center justify-center text-center">
      <div className="max-w-md w-full premium-panel p-8 md:p-10 rounded-[2.5rem] relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--accent-soft)] rounded-full blur-[40px] -z-10 opacity-70" />
        
        <div className="w-20 h-20 bg-[var(--accent-soft)] text-[var(--accent)] rounded-3xl flex items-center justify-center mx-auto mb-8 animate-bounce">
          <Building2 className="w-10 h-10" />
        </div>

        <h1 className="text-3xl md:text-4xl font-bold text-[var(--text)] font-heading mb-4">
          Hotels Booking
        </h1>
        
        <div className="inline-block px-3 py-1 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold uppercase tracking-wider mb-6">
          Coming Soon
        </div>

        <p className="text-[var(--text-secondary)] text-base mb-8 leading-relaxed">
          We are building connections with premium hotels, resorts, and homestays worldwide to offer you curated stays. Stay tuned!
        </p>

        <div className="flex flex-col gap-3">
          <button className="w-full py-4 rounded-2xl brand-gradient text-[var(--on-accent)] font-semibold transition-all hover:shadow-[var(--shadow-lg)] flex items-center justify-center gap-2">
            <Bell className="w-4 h-4" />
            Notify Me When Available
          </button>
          
          <Link href="/" className="w-full py-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] font-semibold transition-all hover:bg-[var(--surface-2)] flex items-center justify-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  )
}
