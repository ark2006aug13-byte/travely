import Link from "next/link"
import { Shield, Star, Headphones, CreditCard, ArrowRight, Users, Package, Globe } from "lucide-react"

export default function AboutPage() {
  const team = [
    { name: "Aryan Raj", role: "Founder & CEO", initial: "A" },
    { name: "Meera Kapoor", role: "Head of Curation", initial: "M" },
    { name: "Rohan Deshmukh", role: "Customer Success Lead", initial: "R" },
  ]

  const faqs = [
    {
      q: "How does Travelytrip verify tour providers?",
      a: "Every provider submits business registration, GST/PAN documentation, and operational references. Our trust team reviews every listing before it goes live.",
    },
    {
      q: "What is the ₹999 Seat Lock plan?",
      a: "You can reserve your preferred departure batch for just ₹999 per person today and pay the remaining balance 7 days before departure with zero hidden charges.",
    },
    {
      q: "What is Travelytrip's cancellation and refund policy?",
      a: "Free cancellation up to 7 days before departure on all verified Travelytrip packages. Cancellations between 2–6 days qualify for a 50% refund.",
    },
    {
      q: "How do I reach 24/7 trip support?",
      a: "Call +91 98765 43210, chat via our AI Travel Concierge, or submit an inquiry on our Contact page for instant callback assistance.",
    },
  ]

  const values = [
    {
      icon: <Shield className="w-5 h-5 text-[var(--accent)]" />,
      title: "Trust & Safety",
      desc: "Every provider is manually verified. We run background checks and review documentation before anyone can list a package on Travelytrip.",
    },
    {
      icon: <Star className="w-5 h-5 text-[var(--accent)]" />,
      title: "Quality First",
      desc: "We curate only the best travel experiences. Our team personally vets packages for quality, accuracy, and value for money.",
    },
    {
      icon: <Headphones className="w-5 h-5 text-[var(--accent)]" />,
      title: "Always Here",
      desc: "Travel plans change. Our support team is available around the clock to help you before, during, and after your trip.",
    },
    {
      icon: <CreditCard className="w-5 h-5 text-[var(--accent)]" />,
      title: "Transparent Pricing",
      desc: "No hidden fees. What you see is what you pay. We show you exactly what's included and excluded in every package.",
    },
  ]

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pt-6">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-400 font-medium mb-4">
          <Link href="/" className="hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
            Home
          </Link>
          <span className="text-slate-300 dark:text-slate-600">/</span>
          <span className="text-slate-700 dark:text-slate-200 font-semibold">About Us</span>
        </nav>
      </div>

      {/* Hero */}
      <section className="relative py-16 sm:py-20 px-4 sm:px-6 overflow-hidden">
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-[120px]" />
        </div>
        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <span className="text-blue-600 dark:text-blue-400 text-[11px] font-semibold tracking-wide uppercase mb-3 inline-block">
            Our Story
          </span>
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-slate-900 dark:text-white font-heading leading-tight mb-4 sm:mb-6">
            We believe travel<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-500">
              changes lives.
            </span>
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed font-normal">
            Travelytrip was built to make quality travel accessible to everyone — by connecting travelers with trusted local providers who know their destinations best.
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="px-4 sm:px-6 pb-16 sm:pb-20 relative z-10">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
          {[
            { icon: <Package className="w-5 h-5" />, value: "500+", label: "Packages" },
            { icon: <Users className="w-5 h-5" />, value: "12,000+", label: "Happy travelers" },
            { icon: <Globe className="w-5 h-5" />, value: "50+", label: "Destinations" },
            { icon: <Star className="w-5 h-5" />, value: "4.8★", label: "Average rating" },
          ].map((stat) => (
            <div key={stat.label} className="p-5 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:shadow-md transition-all duration-300 text-center group shadow-xs">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center mx-auto mb-3 text-blue-600 dark:text-blue-400 group-hover:scale-110 transition-transform duration-300">
                {stat.icon}
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white font-heading tracking-tight">{stat.value}</p>
              <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1 font-normal">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Mission */}
      <section className="px-4 sm:px-6 pb-16 sm:pb-20 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 items-center">
            <div>
              <span className="text-blue-600 dark:text-blue-400 text-[11px] font-semibold tracking-wide uppercase mb-2 inline-block">
                Our Mission
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white font-heading mb-4 sm:mb-6 leading-tight">
                Making great travel experiences accessible to all
              </h2>
              <div className="space-y-3 sm:space-y-4 text-slate-500 dark:text-slate-400 text-xs sm:text-sm leading-relaxed font-normal">
                <p>
                  We started Travelytrip because we saw a gap — travelers couldn&apos;t find trustworthy, curated packages, and small travel providers couldn&apos;t reach their audience. We built a platform that solves both problems.
                </p>
                <p>
                  Today, Travelytrip connects thousands of travelers with verified local experts across India and beyond. Every package is handpicked, every provider is verified, and every booking is secure.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {["Kerala Backwaters", "Rajasthan Forts", "Himalayan Trek", "Maldives Escape"].map((dest, i) => (
                <div key={dest} className={`rounded-2xl overflow-hidden aspect-square border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow duration-300 ${i === 1 ? "mt-4 sm:mt-6" : ""} ${i === 2 ? "-mt-4 sm:-mt-6" : ""}`}>
                  <div className="w-full h-full bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-800 dark:to-slate-900 flex items-end p-4 relative group cursor-default">
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent opacity-80" />
                    <p className="text-white text-xs sm:text-sm font-semibold tracking-wide relative z-10 group-hover:-translate-y-1 transition-transform duration-300">{dest}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="px-4 sm:px-6 pb-16 sm:pb-20 border-t border-slate-100 dark:border-slate-800 pt-16 sm:pt-20 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10 sm:mb-12">
            <span className="text-blue-600 dark:text-blue-400 text-[11px] font-semibold tracking-wide uppercase mb-2 inline-block">
              What We Stand For
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
              Our Values
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {values.map((val) => (
              <div key={val.title} className="p-6 sm:p-8 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:shadow-md transition-all duration-300 shadow-xs">
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-blue-50 dark:bg-blue-950/60 flex items-center justify-center mb-4 text-blue-600 dark:text-blue-400">
                  {val.icon}
                </div>
                <h3 className="text-slate-900 dark:text-white font-bold text-base sm:text-lg font-heading mb-2">{val.title}</h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm leading-relaxed font-normal">{val.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Team */}
      <section className="px-4 sm:px-6 pb-16 sm:pb-20 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10 sm:mb-12">
            <span className="text-blue-600 dark:text-blue-400 text-[11px] font-semibold tracking-wide uppercase mb-2 inline-block">
              The People
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
              Meet the Team
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            {team.map((member) => (
              <div key={member.name} className="p-6 sm:p-8 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:shadow-md transition-shadow duration-300 text-center shadow-xs">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/50 dark:border-blue-800/50 flex items-center justify-center mx-auto mb-4 shadow-xs">
                  <span className="text-blue-600 dark:text-blue-400 text-2xl sm:text-3xl font-bold font-heading">{member.initial}</span>
                </div>
                <h3 className="text-slate-900 dark:text-white font-bold text-base sm:text-lg font-heading">{member.name}</h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1 font-normal">{member.role}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section id="faqs" className="py-12 sm:py-16 px-4 sm:px-6 relative z-10 scroll-mt-24">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8 sm:mb-10">
            <span className="text-blue-600 dark:text-blue-400 text-[11px] font-semibold tracking-wide uppercase mb-2 inline-block">
              Help &amp; Policies
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3 sm:space-y-4">
            {faqs.map((item) => (
              <div
                key={item.q}
                className="p-5 sm:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs"
              >
                <h3 className="text-slate-900 dark:text-white font-bold text-sm sm:text-base font-heading mb-1.5">
                  {item.q}
                </h3>
                <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm leading-relaxed">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 sm:px-6 pb-16 sm:pb-20 relative z-10">
        <div className="max-w-4xl mx-auto text-center p-8 sm:p-12 md:p-16 rounded-3xl border border-blue-100 dark:border-slate-800 bg-gradient-to-b from-blue-50/50 to-white dark:from-slate-900 dark:to-slate-950 shadow-sm relative overflow-hidden group">
          <div className="relative z-10">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white font-heading mb-3 sm:mb-4 leading-tight">
              Ready to start your journey?
            </h2>
            <p className="text-slate-500 dark:text-slate-400 mb-6 sm:mb-8 text-xs sm:text-sm md:text-base font-normal max-w-xl mx-auto">
              Join thousands of travelers who trust Travelytrip for their adventures.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                href="/packages"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-blue-600/20 transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
              >
                <span>Browse Packages</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/become-provider"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs sm:text-sm hover:bg-slate-50 dark:hover:bg-slate-700 transition-all duration-300 active:scale-95 shadow-xs"
              >
                Become a Provider
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}