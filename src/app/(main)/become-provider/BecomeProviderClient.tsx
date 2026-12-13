"use client"

import { useState } from "react"
import Link from "next/link"
import {
  Building2,
  ShieldCheck,
  Landmark,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Loader2,
  FileText,
  LogIn,
  Edit3,
  Zap,
} from "lucide-react"
import {
  ProviderProfileData,
  ProviderBusinessFields,
  ProviderKycFields,
  ProviderBankFields,
  validateStep1,
  validateStep2,
  validateStep3,
  buildProviderPayload,
} from "@/components/provider/ProviderSettingsClient"

interface Props {
  isAuthenticated: boolean
  userEmail: string
  initialProvider: ProviderProfileData | null
}

const STEPS = [
  { id: 1, title: "Business & Capabilities", icon: Building2 },
  { id: 2, title: "KYC & Tax Verification", icon: ShieldCheck },
  { id: 3, title: "Bank & Payout Setup", icon: Landmark },
] as const

function createEmptyForm(userEmail: string): ProviderProfileData {
  return {
    id: "",
    businessName: "",
    description: "",
    phone: "",
    email: userEmail,
    website: "",
    baseCity: "",
    yearsInBusiness: "",
    destinationsCovered: [],
    specializations: [],
    languages: [],
    maxGroupCapacity: "",
    panNumber: "",
    gstin: "",
    tourismLicenseNo: "",
    documents: [],
    bankAccountHolder: "",
    bankAccountNumber: "",
    bankIfsc: "",
    upiId: "",
    status: "NEW",
    rejectionReason: null,
    suspensionReason: null,
    avgRating: 0,
    totalReviews: 0,
    avgResponseMinutes: null,
    createdAtIso: "",
    updatedAtIso: "",
  }
}

export default function BecomeProviderClient({
  isAuthenticated,
  userEmail,
  initialProvider,
}: Props) {
  const [provider, setProvider] = useState<ProviderProfileData | null>(initialProvider)
  const [editingExisting, setEditingExisting] = useState(
    initialProvider?.status === "REJECTED"
  )
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [form, setForm] = useState<ProviderProfileData>(
    initialProvider ?? createEmptyForm(userEmail)
  )
  const [destinationInput, setDestinationInput] = useState("")
  const [docInput, setDocInput] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  // Demo Switch State
  const [switchingDemo, setSwitchingDemo] = useState(false)
  const [demoError, setDemoError] = useState("")

  const handleInstantDemo = async () => {
    setSwitchingDemo(true)
    setDemoError("")
    try {
      const res = await fetch("/api/user/switch-role", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: "PROVIDER" }),
      })
      const data = await res.json()
      if (!res.ok) {
        setDemoError(data.error || "Failed to switch to Operator Mode")
        setSwitchingDemo(false)
        return
      }
      window.location.href = "/provider/dashboard"
    } catch {
      setDemoError("Network error. Please try again.")
      setSwitchingDemo(false)
    }
  }

  const renderDemoBanner = () => {
    if (!isAuthenticated) return null
    return (
      <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-slate-900 border border-slate-800 text-white shadow-xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-start sm:items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center shrink-0 text-amber-400">
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                  Instant Demo Sandbox
                </span>
                <span className="text-xs text-slate-400">Zero paperwork or waiting</span>
              </div>
              <h2 className="text-sm sm:text-base font-bold text-white mt-1 font-heading">
                ✨ Looking to test or demo the Tour Operator Portal for friends?
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Skip verification and instantly explore live manifests with traveler phone numbers &amp; emails, earnings tracking, and package publishing tools.
              </p>
              {demoError && (
                <p className="text-xs text-amber-400 font-semibold mt-1.5">{demoError}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleInstantDemo}
            disabled={switchingDemo}
            className="shrink-0 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-600 text-white font-bold text-xs shadow-lg hover:shadow-blue-500/25 transition-all disabled:opacity-60 cursor-pointer self-stretch sm:self-auto text-center"
          >
            {switchingDemo ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Launching Operator Mode...</span>
              </>
            ) : (
              <>
                <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                <span>⚡ Switch to Operator Mode in 1-Click (Instant Demo)</span>
              </>
            )}
          </button>
        </div>
      </div>
    )
  }

  const updateForm = (patch: Partial<ProviderProfileData>) => {
    setForm((prev) => ({ ...prev, ...patch }))
    setError("")
  }

  const commitPendingInputs = () => {
    const extraDest = destinationInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    const nextDest =
      extraDest.length > 0
        ? Array.from(new Set([...form.destinationsCovered, ...extraDest]))
        : form.destinationsCovered

    const nextDocs = docInput.trim()
      ? Array.from(new Set([...form.documents, docInput.trim()]))
      : form.documents

    const updated: ProviderProfileData = {
      ...form,
      destinationsCovered: nextDest,
      documents: nextDocs,
    }
    setForm(updated)
    setDestinationInput("")
    setDocInput("")
    return updated
  }

  const handleNext = () => {
    setError("")
    const current = commitPendingInputs()
    if (step === 1) {
      const err = validateStep1(current)
      if (err) {
        setError(err)
        return
      }
      setStep(2)
    } else if (step === 2) {
      const err = validateStep2(current)
      if (err) {
        setError(err)
        return
      }
      setStep(3)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    const current = commitPendingInputs()
    const err =
      validateStep1(current) || validateStep2(current) || validateStep3(current)
    if (err) {
      setError(err)
      return
    }

    setSubmitting(true)
    try {
      const isPatch = Boolean(provider)
      const payload = buildProviderPayload(current)
      const res = await fetch("/api/provider/register", {
        method: isPatch ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error || "Something went wrong while submitting your application.")
        return
      }

      const returned = json.provider as Partial<ProviderProfileData> | undefined
      const updatedProvider: ProviderProfileData = {
        ...current,
        id: returned?.id ?? current.id,
        status: returned?.status ?? "PENDING",
        rejectionReason: null,
        createdAtIso:
          (returned as { createdAt?: string } | undefined)?.createdAt ??
          (current.createdAtIso || new Date().toISOString()),
        updatedAtIso: new Date().toISOString(),
      }
      setProvider(updatedProvider)
      setForm(updatedProvider)
      setEditingExisting(false)
      setStep(1)
    } catch {
      setError("Network error. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  // Unauthenticated gate
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[var(--bg)] pt-24 px-6 pb-16">
        <div className="max-w-2xl mx-auto py-8 space-y-8">
          <div>
            <h1 className="text-4xl font-bold text-[var(--text)] font-heading mb-2">
              Become a Provider
            </h1>
            <p className="text-[var(--text-secondary)]">
              List your travel packages and reach thousands of travelers on Travelytrip.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: "🌍", title: "Pan-India Reach", desc: "Connect with verified high-intent travelers" },
              { icon: "💳", title: "Escrow Payouts", desc: "Reliable bank/UPI settlements post trip" },
              { icon: "📊", title: "Operations Hub", desc: "Manage manifests, leads & earnings" },
            ].map((item) => (
              <div
                key={item.title}
                className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-center"
              >
                <span className="text-2xl">{item.icon}</span>
                <p className="text-[var(--text)] text-sm font-medium mt-2">{item.title}</p>
                <p className="text-[var(--text-muted)] text-xs mt-1">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] border border-[color:var(--accent-border)] flex items-center justify-center mx-auto">
              <LogIn className="w-6 h-6 text-[var(--accent)]" />
            </div>
            <h2 className="text-xl font-bold text-[var(--text)] font-heading">
              Sign in to start onboarding
            </h2>
            <p className="text-[var(--text-secondary)] text-sm max-w-md mx-auto">
              Sign in or create a Travelytrip account to submit your business details, KYC verification, and payout setup.
            </p>
            <Link
              href="/login?callbackUrl=/become-provider"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-sm font-semibold transition-colors"
            >
              Sign In to Continue <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Verified state
  if (provider?.status === "VERIFIED") {
    return (
      <div className="min-h-screen bg-[var(--bg)] pt-24 flex items-center justify-center px-6 pb-16">
        <div className="max-w-lg w-full p-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-center space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-[var(--success-soft)] border border-[color:var(--success-border)] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-[var(--success)]" />
          </div>
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--success-soft)] border border-[color:var(--success-border)] text-[var(--success)] text-xs font-medium mb-3">
              Verified Provider
            </span>
            <h1 className="text-2xl font-bold text-[var(--text)] font-heading">
              {provider.businessName}
            </h1>
            <p className="text-[var(--text-secondary)] text-sm mt-2 leading-relaxed">
              Your provider account is verified and active. Manage your packages, bookings, inquiries, and payouts from your operations hub.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link
              href="/provider/dashboard"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-sm font-semibold transition-colors"
            >
              Go to Provider Dashboard <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/provider/settings"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[color:var(--accent-border-strong)] text-[var(--text)] text-sm font-medium transition-colors"
            >
              Settings &amp; KYC
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Suspended state
  if (provider?.status === "SUSPENDED") {
    return (
      <div className="min-h-screen bg-[var(--bg)] pt-24 flex items-center justify-center px-6 pb-16">
        <div className="max-w-lg w-full p-8 rounded-2xl border border-[color:var(--danger-border)] bg-[var(--surface)] space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--danger-soft)] border border-[color:var(--danger-border)] flex items-center justify-center flex-shrink-0">
              <XCircle className="w-6 h-6 text-[var(--danger)]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[var(--text)] font-heading">
                Provider Account Suspended
              </h1>
              <p className="text-[var(--text-secondary)] text-xs mt-0.5">
                {provider.businessName}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--danger-soft)] border border-[color:var(--danger-border)] text-sm">
            <p className="font-semibold text-[var(--danger)] mb-1">Reason from Admin</p>
            <p className="text-[var(--text)] leading-relaxed">
              {provider.suspensionReason ||
                "Your provider account has been suspended due to policy or compliance review."}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-sm font-semibold transition-colors"
            >
              Contact Support <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text)] text-sm font-medium transition-colors"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Pending Verification Tracker
  if (provider?.status === "PENDING" && !editingExisting) {
    const submittedDate = provider.createdAtIso
      ? new Date(provider.createdAtIso).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "Recently"

    const hasBusiness = Boolean(provider.businessName && provider.phone && provider.email)
    const hasKyc = Boolean(
      provider.panNumber ||
        provider.gstin ||
        provider.tourismLicenseNo ||
        provider.documents.length > 0
    )
    const hasBank = Boolean(
      (provider.bankAccountHolder && provider.bankAccountNumber && provider.bankIfsc) ||
        provider.upiId
    )

    const checklist = [
      {
        title: "Application Received",
        desc: `Submitted on ${submittedDate} for ${provider.businessName}`,
        done: true,
      },
      {
        title: "Business Profile & Capabilities",
        desc: `${provider.baseCity || "Base city pending"} · ${provider.destinationsCovered.length} destination(s) · ${provider.specializations.length} specialization(s)`,
        done: hasBusiness,
      },
      {
        title: "KYC & Tax Verification",
        desc: hasKyc
          ? `${provider.panNumber ? "PAN added" : "PAN optional"} · ${provider.documents.length} document link(s) attached`
          : "No KYC/document URLs added yet (recommended for faster approval)",
        done: hasKyc,
      },
      {
        title: "Bank & Payout Setup",
        desc: hasBank
          ? `${provider.bankIfsc ? `IFSC ${provider.bankIfsc}` : ""} ${provider.upiId ? `· UPI ${provider.upiId}` : ""}`.trim()
          : "Add bank account or UPI ID for automated payouts",
        done: hasBank,
      },
    ]

    return (
      <div className="min-h-screen bg-[var(--bg)] pt-24 px-6 pb-16">
        <div className="max-w-2xl mx-auto py-8 space-y-6">
          {renderDemoBanner()}
          <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[var(--warning-soft)] border border-[color:var(--warning-border)] flex items-center justify-center flex-shrink-0">
                  <Clock className="w-6 h-6 text-[var(--warning)]" />
                </div>
                <div>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[var(--warning-soft)] border border-[color:var(--warning-border)] text-[var(--warning)] text-xs font-medium">
                    Verification Pending
                  </span>
                  <h1 className="text-2xl font-bold text-[var(--text)] font-heading mt-1">
                    {provider.businessName}
                  </h1>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setEditingExisting(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[color:var(--accent-border-strong)] text-[var(--text)] text-xs font-medium transition-colors cursor-pointer self-start"
              >
                <Edit3 className="w-3.5 h-3.5" /> Update Details
              </button>
            </div>

            <p className="text-[var(--text-secondary)] text-sm leading-relaxed">
              Our trust &amp; verification team reviews new travel operators within 1–2 business days. You&apos;ll receive a notification as soon as your account is approved.
            </p>

            {/* Verification Tracker Checklist */}
            <div className="space-y-3 pt-2 font-sans">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] font-heading">
                Application Verification Tracker
              </h2>
              {checklist.map((item) => (
                <div
                  key={item.title}
                  className="flex items-start gap-3 p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]"
                >
                  {item.done ? (
                    <CheckCircle2 className="w-5 h-5 text-[var(--success)] flex-shrink-0 mt-0.5" />
                  ) : (
                    <Clock className="w-5 h-5 text-[var(--warning)] flex-shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="text-[var(--text)] text-sm font-medium">{item.title}</p>
                    <p className="text-[var(--text-secondary)] text-xs mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border)]">
              <span className="text-xs text-[var(--text-muted)]">
                Support email: {provider.email}
              </span>
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-sm font-medium transition-colors"
              >
                Back to Home <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // 3-step onboarding / resubmission form
  const isRejected = provider?.status === "REJECTED"
  const isUpdatingPending = provider?.status === "PENDING" && editingExisting

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 px-6 pb-16">
      <div className="max-w-3xl mx-auto py-8">
        {renderDemoBanner()}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold text-[var(--text)] font-heading mb-2">
              {isRejected
                ? "Update & Resubmit Application"
                : isUpdatingPending
                ? "Update Provider Application"
                : "Become a Provider"}
            </h1>
            <p className="text-[var(--text-secondary)]">
              Complete your business capabilities, KYC verification, and payout setup to go live on Travelytrip.
            </p>
          </div>
          {isUpdatingPending && (
            <button
              type="button"
              onClick={() => setEditingExisting(false)}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text)] underline self-start sm:self-auto cursor-pointer"
            >
              Back to Tracker
            </button>
          )}
        </div>

        {/* Rejected Banner with Admin Reason */}
        {isRejected && (
          <div className="mb-6 p-5 rounded-2xl bg-[var(--danger-soft)] border border-[color:var(--danger-border)] flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[var(--danger)] flex-shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--danger)] font-heading">
                Application Changes Requested by Admin
              </h2>
              <p className="text-sm text-[var(--text)] mt-1 leading-relaxed">
                {provider.rejectionReason ||
                  "Your previous application was rejected. Please review your details and resubmit."}
              </p>
            </div>
          </div>
        )}

        {/* Benefits (only for fresh applications) */}
        {!provider && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            {[
              { icon: "🌍", title: "Pan-India Reach", desc: "Access to thousands of travelers" },
              { icon: "💳", title: "Easy Payouts", desc: "Escrow-backed bank & UPI settlements" },
              { icon: "📊", title: "Operations Hub", desc: "Track bookings, leads & revenue" },
            ].map((item) => (
              <div
                key={item.title}
                className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-center"
              >
                <span className="text-2xl">{item.icon}</span>
                <p className="text-[var(--text)] text-sm font-medium mt-2">{item.title}</p>
                <p className="text-[var(--text-muted)] text-xs mt-1">{item.desc}</p>
              </div>
            ))}
          </div>
        )}

        {/* 3-Step Stepper */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 mb-6">
          {STEPS.map((s) => {
            const Icon = s.icon
            const active = step === s.id
            const completed = step > s.id
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  if (s.id < step) setStep(s.id)
                }}
                className={`p-3 sm:p-4 rounded-2xl border text-left transition-all ${
                  active
                    ? "bg-[var(--accent-soft)] border-[color:var(--accent-border-strong)]"
                    : completed
                    ? "bg-[var(--surface)] border-[color:var(--success-border)] cursor-pointer"
                    : "bg-[var(--surface)] border-[var(--border)] opacity-75"
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className={`text-xs font-semibold ${
                      active
                        ? "text-[var(--accent)]"
                        : completed
                        ? "text-[var(--success)]"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    Step {s.id}
                  </span>
                  {completed ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--success)]" />
                  ) : (
                    <Icon
                      className={`w-4 h-4 ${
                        active ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                      }`}
                    />
                  )}
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[var(--text)] truncate">
                  {s.title}
                </p>
              </button>
            )
          })}
        </div>

        {error && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-[var(--danger-soft)] border border-[color:var(--danger-border)] text-[var(--danger)] text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-5">
            {step === 1 && (
              <>
                <h2 className="text-[var(--text)] font-semibold flex items-center gap-2 font-heading">
                  <Building2 className="w-4 h-4 text-[var(--accent)]" />
                  Step 1: Business Info &amp; Capabilities
                </h2>
                <ProviderBusinessFields
                  data={form}
                  onChange={updateForm}
                  destinationInput={destinationInput}
                  onDestinationInputChange={setDestinationInput}
                />
              </>
            )}

            {step === 2 && (
              <>
                <h2 className="text-[var(--text)] font-semibold flex items-center gap-2 font-heading">
                  <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
                  Step 2: KYC &amp; Tax Verification
                </h2>
                <ProviderKycFields
                  data={form}
                  onChange={updateForm}
                  docInput={docInput}
                  onDocInputChange={setDocInput}
                />
              </>
            )}

            {step === 3 && (
              <>
                <h2 className="text-[var(--text)] font-semibold flex items-center gap-2 font-heading">
                  <Landmark className="w-4 h-4 text-[var(--accent)]" />
                  Step 3: Bank &amp; Payout Setup
                </h2>
                <ProviderBankFields data={form} onChange={updateForm} />

                <div className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]">
                  <div className="flex items-start gap-3">
                    <FileText className="w-4 h-4 text-[var(--text-muted)] mt-0.5 flex-shrink-0" />
                    <p className="text-[var(--text-muted)] text-xs leading-relaxed">
                      By submitting, you confirm that your business, KYC, and payout details are accurate and agree to Travelytrip&apos;s provider terms. Applications are reviewed within 1–2 business days.
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-2)] text-[var(--text)] text-sm font-medium transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-sm font-semibold transition-colors cursor-pointer"
              >
                Continue <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {isRejected ? "Resubmitting..." : "Submitting..."}
                  </>
                ) : (
                  <>
                    {isRejected
                      ? "Resubmit Application"
                      : isUpdatingPending
                      ? "Save Updated Application"
                      : "Submit Application"}
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}
