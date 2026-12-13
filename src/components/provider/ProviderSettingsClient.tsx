"use client"

import { useState } from "react"
import {
  Building2,
  ShieldCheck,
  Landmark,
  Plus,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Star,
  Clock,
  Save,
  FileText,
} from "lucide-react"

export interface ProviderProfileData {
  id: string
  businessName: string
  description: string
  phone: string
  email: string
  website: string
  baseCity: string
  yearsInBusiness: string
  destinationsCovered: string[]
  specializations: string[]
  languages: string[]
  maxGroupCapacity: string
  panNumber: string
  gstin: string
  tourismLicenseNo: string
  documents: string[]
  bankAccountHolder: string
  bankAccountNumber: string
  bankIfsc: string
  upiId: string
  status: string
  rejectionReason: string | null
  suspensionReason: string | null
  avgRating: number
  totalReviews: number
  avgResponseMinutes: number | null
  createdAtIso: string
  updatedAtIso: string
}

export const SPECIALIZATION_OPTIONS = [
  "Adventure & Trekking",
  "Honeymoon & Romantic",
  "Family Holidays",
  "Cultural & Heritage",
  "Beach & Island",
  "Wildlife & Safari",
  "Pilgrimage & Spiritual",
  "Luxury Escapes",
  "Budget Backpacking",
  "Fixed Group Departures",
  "Corporate & Offsites",
  "Eco & Sustainable Travel",
] as const

export const LANGUAGE_OPTIONS = [
  "English",
  "Hindi",
  "Bengali",
  "Marathi",
  "Tamil",
  "Telugu",
  "Kannada",
  "Malayalam",
  "Gujarati",
  "Punjabi",
  "Nepali",
  "Tibetan",
] as const

export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
export const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/
export const UPI_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/

export function isValidSafeUrlInput(raw: string): boolean {
  const trimmed = raw.trim()
  if (!trimmed) return true
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//") && !trimmed.includes("\\")
  }
  try {
    const u = new URL(trimmed)
    return u.protocol === "https:" && Boolean(u.hostname)
  } catch {
    return false
  }
}

export function validateStep1(data: ProviderProfileData): string | null {
  if (data.businessName.trim().length < 2) {
    return "Business name must be at least 2 characters."
  }
  if (data.description.trim().length < 10) {
    return "Please describe your business in at least 10 characters."
  }
  if (data.phone.trim().length < 7 || data.phone.trim().length > 20) {
    return "Enter a valid phone number (7-20 characters)."
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
    return "Enter a valid support email address."
  }
  if (data.website.trim() && !isValidSafeUrlInput(data.website)) {
    return "Website must be a valid https:// URL."
  }
  if (data.yearsInBusiness.trim()) {
    const years = Number(data.yearsInBusiness)
    if (!Number.isInteger(years) || years < 0 || years > 150) {
      return "Years in operation must be a whole number between 0 and 150."
    }
  }
  if (data.maxGroupCapacity.trim()) {
    const cap = Number(data.maxGroupCapacity)
    if (!Number.isInteger(cap) || cap < 1 || cap > 1000) {
      return "Max group capacity must be between 1 and 1000."
    }
  }
  return null
}

export function validateStep2(data: ProviderProfileData): string | null {
  const pan = data.panNumber.trim().toUpperCase()
  if (pan && !PAN_REGEX.test(pan)) {
    return "PAN number must match format ABCDE1234F."
  }
  const gstin = data.gstin.trim().toUpperCase()
  if (gstin && !GSTIN_REGEX.test(gstin)) {
    return "GSTIN must be a valid 15-character Indian GST number."
  }
  for (const doc of data.documents) {
    if (doc.trim() && !isValidSafeUrlInput(doc)) {
      return `Invalid document URL "${doc}". Use a valid https:// link or relative / path.`
    }
  }
  return null
}

export function validateStep3(data: ProviderProfileData): string | null {
  const acct = data.bankAccountNumber.trim()
  if (acct && (acct.length < 6 || acct.length > 30)) {
    return "Bank account number must be between 6 and 30 characters."
  }
  const ifsc = data.bankIfsc.trim().toUpperCase()
  if (ifsc && !IFSC_REGEX.test(ifsc)) {
    return "IFSC code must match format e.g. HDFC0001234."
  }
  const upi = data.upiId.trim()
  if (upi && !UPI_REGEX.test(upi)) {
    return "UPI ID must look like name@bank."
  }
  return null
}

export function buildProviderPayload(
  data: ProviderProfileData,
  pendingDestination = "",
  pendingDoc = ""
) {
  const extraDestinations = pendingDestination
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
  const destinationsCovered = Array.from(
    new Set([...data.destinationsCovered, ...extraDestinations])
  )
  const documents = Array.from(
    new Set(
      [...data.documents, pendingDoc.trim()]
        .map((d) => d.trim())
        .filter(Boolean)
    )
  )

  return {
    businessName: data.businessName.trim(),
    description: data.description.trim(),
    phone: data.phone.trim(),
    email: data.email.trim(),
    website: data.website.trim() || null,
    baseCity: data.baseCity.trim() || null,
    yearsInBusiness: data.yearsInBusiness.trim()
      ? Number.parseInt(data.yearsInBusiness.trim(), 10)
      : null,
    destinationsCovered,
    specializations: data.specializations,
    languages: data.languages,
    maxGroupCapacity: data.maxGroupCapacity.trim()
      ? Number.parseInt(data.maxGroupCapacity.trim(), 10)
      : null,
    panNumber: data.panNumber.trim().toUpperCase() || null,
    gstin: data.gstin.trim().toUpperCase() || null,
    tourismLicenseNo: data.tourismLicenseNo.trim() || null,
    documents,
    bankAccountHolder: data.bankAccountHolder.trim() || null,
    bankAccountNumber: data.bankAccountNumber.trim() || null,
    bankIfsc: data.bankIfsc.trim().toUpperCase() || null,
    upiId: data.upiId.trim() || null,
  }
}

const inputClass =
  "w-full px-4 py-3 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)] transition-all text-sm font-sans"

const labelClass = "text-[var(--text-secondary)] text-sm font-medium block mb-1.5 font-sans"

export function ProviderBusinessFields({
  data,
  onChange,
  destinationInput,
  onDestinationInputChange,
}: {
  data: ProviderProfileData
  onChange: (patch: Partial<ProviderProfileData>) => void
  destinationInput: string
  onDestinationInputChange: (val: string) => void
}) {
  const [customLanguage, setCustomLanguage] = useState("")

  const addDestinations = (raw: string) => {
    const items = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
    if (items.length === 0) return
    onChange({
      destinationsCovered: Array.from(new Set([...data.destinationsCovered, ...items])),
    })
    onDestinationInputChange("")
  }

  const toggleChip = (field: "specializations" | "languages", value: string) => {
    const list = data[field]
    const next = list.includes(value) ? list.filter((i) => i !== value) : [...list, value]
    onChange({ [field]: next })
  }

  const addCustomLanguage = () => {
    const trimmed = customLanguage.trim()
    if (!trimmed) return
    if (!data.languages.includes(trimmed)) {
      onChange({ languages: [...data.languages, trimmed] })
    }
    setCustomLanguage("")
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Business Name *</label>
          <input
            type="text"
            value={data.businessName}
            onChange={(e) => onChange({ businessName: e.target.value })}
            placeholder="e.g. Himalayan Adventures"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Base City</label>
          <input
            type="text"
            value={data.baseCity}
            onChange={(e) => onChange({ baseCity: e.target.value })}
            placeholder="e.g. Manali, Himachal Pradesh"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>About Your Business *</label>
        <textarea
          rows={4}
          value={data.description}
          onChange={(e) => onChange({ description: e.target.value })}
          placeholder="Tell travelers about your company, guiding team, safety standards, and experience..."
          className={`${inputClass} resize-none`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className={labelClass}>Support Phone *</label>
          <input
            type="tel"
            value={data.phone}
            onChange={(e) => onChange({ phone: e.target.value })}
            placeholder="+91 98765 43210"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Support Email *</label>
          <input
            type="email"
            value={data.email}
            onChange={(e) => onChange({ email: e.target.value })}
            placeholder="support@agency.com"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Website (optional)</label>
          <input
            type="url"
            value={data.website}
            onChange={(e) => onChange({ website: e.target.value })}
            placeholder="https://yourwebsite.com"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Years in Operation</label>
          <input
            type="number"
            min={0}
            max={150}
            value={data.yearsInBusiness}
            onChange={(e) => onChange({ yearsInBusiness: e.target.value })}
            placeholder="e.g. 6"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Max Group Capacity (travelers)</label>
          <input
            type="number"
            min={1}
            max={1000}
            value={data.maxGroupCapacity}
            onChange={(e) => onChange({ maxGroupCapacity: e.target.value })}
            placeholder="e.g. 24"
            className={inputClass}
          />
        </div>
      </div>

      {/* Destinations Covered */}
      <div>
        <label className={labelClass}>Destinations Covered</label>
        <div className="flex gap-2">
          <input
            type="text"
            value={destinationInput}
            onChange={(e) => onDestinationInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault()
                addDestinations(destinationInput)
              }
            }}
            placeholder="Type destinations (comma-separated) e.g. Ladakh, Spiti, Kashmir"
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => addDestinations(destinationInput)}
            className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[color:var(--accent-border-strong)] text-[var(--text)] text-xs font-medium flex items-center gap-1 flex-shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
        {data.destinationsCovered.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2.5">
            {data.destinationsCovered.map((dest) => (
              <span
                key={dest}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--accent-soft)] border border-[color:var(--accent-border)] text-[var(--accent)] text-xs font-medium"
              >
                {dest}
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      destinationsCovered: data.destinationsCovered.filter((d) => d !== dest),
                    })
                  }
                  aria-label={`Remove ${dest}`}
                  className="hover:text-[var(--danger)] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Specializations */}
      <div>
        <label className={labelClass}>Specializations</label>
        <div className="flex flex-wrap gap-2">
          {SPECIALIZATION_OPTIONS.map((spec) => {
            const selected = data.specializations.includes(spec)
            return (
              <button
                key={spec}
                type="button"
                onClick={() => toggleChip("specializations", spec)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  selected
                    ? "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]"
                    : "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]"
                }`}
              >
                {spec}
              </button>
            )
          })}
        </div>
      </div>

      {/* Spoken Languages */}
      <div>
        <label className={labelClass}>Spoken Languages</label>
        <div className="flex flex-wrap gap-2 mb-2.5">
          {Array.from(new Set([...LANGUAGE_OPTIONS, ...data.languages])).map((lang) => {
            const selected = data.languages.includes(lang)
            return (
              <button
                key={lang}
                type="button"
                onClick={() => toggleChip("languages", lang)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  selected
                    ? "bg-[var(--accent-soft)] text-[var(--accent)] border-[color:var(--accent-border-strong)]"
                    : "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]"
                }`}
              >
                {lang}
              </button>
            )
          })}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={customLanguage}
            onChange={(e) => setCustomLanguage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                addCustomLanguage()
              }
            }}
            placeholder="Add another language..."
            className={inputClass}
          />
          <button
            type="button"
            onClick={addCustomLanguage}
            className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-xs font-medium flex-shrink-0 cursor-pointer"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  )
}

export function ProviderKycFields({
  data,
  onChange,
  docInput,
  onDocInputChange,
}: {
  data: ProviderProfileData
  onChange: (patch: Partial<ProviderProfileData>) => void
  docInput: string
  onDocInputChange: (val: string) => void
}) {
  const addDocumentUrl = () => {
    const trimmed = docInput.trim()
    if (!trimmed) return
    if (!data.documents.includes(trimmed)) {
      onChange({ documents: [...data.documents, trimmed] })
    }
    onDocInputChange("")
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className={labelClass}>PAN Number</label>
          <input
            type="text"
            maxLength={10}
            value={data.panNumber}
            onChange={(e) => onChange({ panNumber: e.target.value.toUpperCase() })}
            placeholder="ABCDE1234F"
            className={`${inputClass} uppercase font-sans tabular-nums`}
          />
        </div>
        <div>
          <label className={labelClass}>GSTIN (optional)</label>
          <input
            type="text"
            maxLength={15}
            value={data.gstin}
            onChange={(e) => onChange({ gstin: e.target.value.toUpperCase() })}
            placeholder="22ABCDE1234F1Z5"
            className={`${inputClass} uppercase font-sans tabular-nums`}
          />
        </div>
        <div>
          <label className={labelClass}>Tourism / MSME License No</label>
          <input
            type="text"
            value={data.tourismLicenseNo}
            onChange={(e) => onChange({ tourismLicenseNo: e.target.value })}
            placeholder="e.g. HP-TRM-2024-8812"
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Verification Document URLs (Registration / Govt ID)</label>
        <p className="text-[var(--text-muted)] text-xs mb-2">
          Paste public HTTPS links to your Business Registration Certificate, Tourism License, or PAN/ID scan.
        </p>
        <div className="flex gap-2">
          <input
            type="url"
            value={docInput}
            onChange={(e) => onDocInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                addDocumentUrl()
              }
            }}
            placeholder="https://drive.google.com/... or https://cdn.example.com/license.pdf"
            className={inputClass}
          />
          <button
            type="button"
            onClick={addDocumentUrl}
            className="px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:border-[color:var(--accent-border-strong)] text-[var(--text)] text-xs font-medium flex items-center gap-1 flex-shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add URL
          </button>
        </div>

        {data.documents.length > 0 && (
          <div className="space-y-2 mt-3">
            {data.documents.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[var(--accent)] flex-shrink-0" />
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-[var(--text)] hover:text-[var(--accent)] truncate"
                  >
                    {url}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      documents: data.documents.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-[var(--text-muted)] hover:text-[var(--danger)] flex-shrink-0 cursor-pointer"
                  aria-label="Remove document"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function ProviderBankFields({
  data,
  onChange,
}: {
  data: ProviderProfileData
  onChange: (patch: Partial<ProviderProfileData>) => void
}) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Account Holder Name</label>
          <input
            type="text"
            value={data.bankAccountHolder}
            onChange={(e) => onChange({ bankAccountHolder: e.target.value })}
            placeholder="Legal name or Business name"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Bank Account Number</label>
          <input
            type="text"
            value={data.bankAccountNumber}
            onChange={(e) => onChange({ bankAccountNumber: e.target.value })}
            placeholder="e.g. 50200012345678"
            className={`${inputClass} font-sans tabular-nums`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>IFSC Code</label>
          <input
            type="text"
            maxLength={11}
            value={data.bankIfsc}
            onChange={(e) => onChange({ bankIfsc: e.target.value.toUpperCase() })}
            placeholder="e.g. HDFC0001234"
            className={`${inputClass} uppercase font-sans tabular-nums`}
          />
        </div>
        <div>
          <label className={labelClass}>UPI ID (optional)</label>
          <input
            type="text"
            value={data.upiId}
            onChange={(e) => onChange({ upiId: e.target.value })}
            placeholder="e.g. himalayan@okicici"
            className={inputClass}
          />
        </div>
      </div>
    </div>
  )
}

export default function ProviderSettingsClient({
  initialProvider,
}: {
  initialProvider: ProviderProfileData
}) {
  const [form, setForm] = useState<ProviderProfileData>(initialProvider)
  const [destinationInput, setDestinationInput] = useState("")
  const [docInput, setDocInput] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [successMsg, setSuccessMsg] = useState("")

  const updateForm = (patch: Partial<ProviderProfileData>) => {
    setForm((prev) => ({ ...prev, ...patch }))
    setSuccessMsg("")
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccessMsg("")

    const tempForm: ProviderProfileData = {
      ...form,
      destinationsCovered: destinationInput.trim()
        ? Array.from(
            new Set([
              ...form.destinationsCovered,
              ...destinationInput
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            ])
          )
        : form.destinationsCovered,
      documents: docInput.trim()
        ? Array.from(new Set([...form.documents, docInput.trim()]))
        : form.documents,
    }

    const err =
      validateStep1(tempForm) || validateStep2(tempForm) || validateStep3(tempForm)
    if (err) {
      setError(err)
      return
    }

    setSaving(true)
    try {
      const payload = buildProviderPayload(form, destinationInput, docInput)
      const res = await fetch("/api/provider/register", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error || "Failed to save settings.")
        return
      }

      setForm((prev) => ({
        ...prev,
        destinationsCovered: payload.destinationsCovered,
        documents: payload.documents,
      }))
      setDestinationInput("")
      setDocInput("")
      setSuccessMsg(json.message || "Provider settings & KYC details updated successfully.")
    } catch {
      setError("Network error while saving settings. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="h-5" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text)] font-heading">
            Settings &amp; KYC
          </h1>
          <p className="text-[var(--text-secondary)] mt-1 text-sm">
            Manage your business profile, operational capabilities, tax documents, and payout bank details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--success-soft)] border border-[color:var(--success-border)] text-[var(--success)] text-xs font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> {form.status}
          </span>
          {form.avgRating > 0 && (
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] text-xs font-medium">
              <Star className="w-3.5 h-3.5 text-[var(--warning)]" />
              {form.avgRating.toFixed(1)} ({form.totalReviews})
            </span>
          )}
          {form.avgResponseMinutes !== null && (
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--text-secondary)] text-xs">
              <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
              ~{form.avgResponseMinutes} min avg reply
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[var(--danger-soft)] border border-[color:var(--danger-border)] text-[var(--danger)] text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-[var(--success-soft)] border border-[color:var(--success-border)] text-[var(--success)] text-sm">
          <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Section 1: Business Info & Capabilities */}
        <section className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border)]">
            <div className="p-2 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[var(--text)] font-semibold font-heading">
                Business Profile &amp; Capabilities
              </h2>
              <p className="text-[var(--text-muted)] text-xs">
                Shown to travelers looking for trusted local experts
              </p>
            </div>
          </div>

          <ProviderBusinessFields
            data={form}
            onChange={updateForm}
            destinationInput={destinationInput}
            onDestinationInputChange={setDestinationInput}
          />
        </section>

        {/* Section 2: KYC & Tax Verification */}
        <section className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border)]">
            <div className="p-2 rounded-lg bg-[var(--info-soft)] text-[var(--info)]">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[var(--text)] font-semibold font-heading">
                KYC &amp; Tax Verification
              </h2>
              <p className="text-[var(--text-muted)] text-xs">
                Used for GST compliance, TDS reporting, and trust verification
              </p>
            </div>
          </div>

          <ProviderKycFields
            data={form}
            onChange={updateForm}
            docInput={docInput}
            onDocInputChange={setDocInput}
          />
        </section>

        {/* Section 3: Bank & Payout Setup */}
        <section className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border)]">
            <div className="p-2 rounded-lg bg-[var(--success-soft)] text-[var(--success)]">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-[var(--text)] font-semibold font-heading">
                Bank &amp; Payout Details
              </h2>
              <p className="text-[var(--text-muted)] text-xs">
                Where your escrow settlements are transferred after trip completion
              </p>
            </div>
          </div>

          <ProviderBankFields data={form} onChange={updateForm} />
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving Changes...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Save Settings &amp; KYC
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
