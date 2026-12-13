"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  Phone,
  Mail,
  MessageSquare,
  Calendar,
  Users,
  Clock,
  CheckCircle2,
  Loader2,
  Search,
  HelpCircle,
  ExternalLink,
  Save,
} from "lucide-react"

export interface SerializedProviderInquiry {
  id: string
  referenceCode: string
  packageId: string | null
  packageTitle: string | null
  packageSlug: string | null
  type: string
  name: string
  phone: string | null
  email: string | null
  travelers: number | null
  preferredMonth: string | null
  message: string | null
  status: string
  providerNotes: string | null
  respondedAtIso: string | null
  createdAtIso: string
}

export interface SerializedPackageFaq {
  id: string
  packageId: string
  packageSlug?: string
  packageTitle: string
  question: string
  answer: string | null
  isPublished: boolean
  createdAtIso: string
}

const FILTER_TABS = [
  { label: "All", value: "ALL" },
  { label: "New", value: "NEW" },
  { label: "Contacted", value: "CONTACTED" },
  { label: "Quoted", value: "QUOTED" },
  { label: "Converted", value: "CONVERTED" },
  { label: "Closed", value: "CLOSED" },
] as const

const STATUS_OPTIONS = [
  "NEW",
  "CONTACTED",
  "QUOTED",
  "CONVERTED",
  "CLOSED",
  "ARCHIVED",
] as const

const statusBadgeMap: Record<string, string> = {
  NEW: "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]",
  CONTACTED: "bg-[var(--info-soft)] text-[var(--info)] border-[color:var(--info-border)]",
  QUOTED: "bg-[var(--accent-soft)] text-[var(--accent)] border-[color:var(--accent-border)]",
  CONVERTED: "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]",
  CLOSED: "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)]",
  ARCHIVED: "bg-[var(--surface-2)] text-[var(--text-muted)] border-[var(--border)]",
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })

function InquiryCard({
  inquiry,
  onSaved,
}: {
  inquiry: SerializedProviderInquiry
  onSaved: (
    updated: SerializedProviderInquiry,
    createdFaq: SerializedPackageFaq | null,
    avgResponseMinutes: number | null | undefined
  ) => void
}) {
  const [status, setStatus] = useState(inquiry.status)
  const [notes, setNotes] = useState(inquiry.providerNotes ?? "")
  const [publishAsFaq, setPublishAsFaq] = useState(false)
  const [faqQuestion, setFaqQuestion] = useState(
    inquiry.message?.trim() ||
      (inquiry.packageTitle ? `Question about ${inquiry.packageTitle}` : "")
  )
  const [faqAnswer, setFaqAnswer] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [savedToast, setSavedToast] = useState("")

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSavedToast("")

    if (publishAsFaq) {
      if (!inquiry.packageId) {
        setError("Cannot publish FAQ because this inquiry is not linked to a package.")
        return
      }
      if (faqAnswer.trim().length < 5) {
        setError("Please provide an FAQ answer of at least 5 characters.")
        return
      }
    }

    setSaving(true)
    try {
      const payload: {
        status: string
        providerNotes: string | null
        publishAsFaq?: boolean
        faqQuestion?: string
        faqAnswer?: string
      } = {
        status,
        providerNotes: notes.trim() ? notes.trim() : null,
      }

      if (publishAsFaq) {
        payload.publishAsFaq = true
        if (faqQuestion.trim()) payload.faqQuestion = faqQuestion.trim()
        payload.faqAnswer = faqAnswer.trim()
      }

      const res = await fetch(`/api/provider/inquiries/${inquiry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const json = await res.json()
      if (!res.ok) {
        setError(json.error || "Failed to update inquiry.")
        return
      }

      const nextInquiry: SerializedProviderInquiry = {
        ...inquiry,
        status: json.inquiry?.status ?? status,
        providerNotes:
          json.inquiry?.providerNotes !== undefined
            ? json.inquiry.providerNotes
            : payload.providerNotes,
        respondedAtIso:
          json.inquiry?.respondedAt ??
          inquiry.respondedAtIso ??
          new Date().toISOString(),
      }

      const createdFaq: SerializedPackageFaq | null = json.faq
        ? {
            id: json.faq.id,
            packageId: json.faq.packageId,
            packageTitle: inquiry.packageTitle ?? "Package",
            question: json.faq.question,
            answer: json.faq.answer ?? null,
            isPublished: Boolean(json.faq.isPublished),
            createdAtIso: json.faq.createdAt ?? new Date().toISOString(),
          }
        : null

      onSaved(nextInquiry, createdFaq, json.avgResponseMinutes)
      setPublishAsFaq(false)
      if (createdFaq) {
        setFaqAnswer("")
      }
      setSavedToast(
        createdFaq
          ? "Inquiry updated and Q&A published to package FAQs."
          : "Inquiry updated."
      )
    } catch {
      setError("Network error while updating inquiry.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-sans tabular-nums text-xs px-2 py-0.5 rounded-md bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-secondary)]">
              {inquiry.referenceCode}
            </span>
            <span className="text-xs px-2 py-0.5 rounded-md bg-[var(--accent-soft)] text-[var(--accent)] font-medium">
              {inquiry.type.replace(/_/g, " ")}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {formatDate(inquiry.createdAtIso)}
            </span>
          </div>
          <h3 className="text-base font-semibold text-[var(--text)] font-heading">
            {inquiry.name}
          </h3>
          {inquiry.packageTitle && (
            <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <span>Package:</span>
              {inquiry.packageSlug ? (
                <Link
                  href={`/packages/${inquiry.packageSlug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline font-medium"
                >
                  {inquiry.packageTitle}
                  <ExternalLink className="w-3 h-3" />
                </Link>
              ) : (
                <span className="font-medium text-[var(--text)]">{inquiry.packageTitle}</span>
              )}
            </div>
          )}
        </div>

        <span
          className={`px-2.5 py-1 rounded-full border text-xs font-medium flex-shrink-0 ${
            statusBadgeMap[inquiry.status] ?? statusBadgeMap.CLOSED
          }`}
        >
          {inquiry.status}
        </span>
      </div>

      {/* Contact & trip info */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
        {inquiry.phone && (
          <a
            href={`tel:${inquiry.phone}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent-soft)] border border-[color:var(--accent-border)] text-[var(--accent)] font-medium hover:bg-[var(--accent-soft-hover)] transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            Call {inquiry.phone}
          </a>
        )}
        {inquiry.email && (
          <a
            href={`mailto:${inquiry.email}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] hover:border-[color:var(--accent-border-strong)] transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-[var(--accent)]" />
            {inquiry.email}
          </a>
        )}
        {inquiry.travelers !== null && (
          <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
            <Users className="w-3.5 h-3.5" />
            {inquiry.travelers} traveler{inquiry.travelers === 1 ? "" : "s"}
          </span>
        )}
        {inquiry.preferredMonth && (
          <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
            <Calendar className="w-3.5 h-3.5" />
            Preferred: {inquiry.preferredMonth}
          </span>
        )}
        {inquiry.respondedAtIso && (
          <span className="inline-flex items-center gap-1 text-[var(--success)]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Responded {formatDate(inquiry.respondedAtIso)}
          </span>
        )}
      </div>

      {inquiry.message && (
        <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-sm text-[var(--text)] leading-relaxed">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-1">
            Traveler Message
          </p>
          {inquiry.message}
        </div>
      )}

      {/* Provider workflow form */}
      <form onSubmit={handleSave} className="space-y-3 pt-2 border-t border-[var(--border)]">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Lead Status
            </label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setSavedToast("")
              }}
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] text-xs font-medium focus:outline-none focus:border-[color:var(--accent-border-strong)]"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
              Provider Notes (internal follow-up)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value)
                setSavedToast("")
              }}
              placeholder="Log quote shared, callback outcome, or custom itinerary notes..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)] text-xs focus:outline-none focus:border-[color:var(--accent-border-strong)] resize-none"
            />
          </div>
        </div>

        {inquiry.packageId && (
          <div className="space-y-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text)] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={publishAsFaq}
                onChange={(e) => {
                  setPublishAsFaq(e.target.checked)
                  setError("")
                  setSavedToast("")
                }}
                className="rounded border-[var(--border)] accent-[var(--accent)]"
              />
              <HelpCircle className="w-3.5 h-3.5 text-[var(--accent)]" />
              Also publish Q&amp;A publicly on this package&apos;s FAQ section
            </label>

            {publishAsFaq && (
              <div className="p-3.5 rounded-xl bg-[var(--surface-2)] border border-[color:var(--accent-border)] space-y-3">
                <div>
                  <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                    Public FAQ Question
                  </label>
                  <input
                    type="text"
                    value={faqQuestion}
                    onChange={(e) => setFaqQuestion(e.target.value)}
                    placeholder="e.g. Is acclimatization rest included on Day 1?"
                    className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] text-xs focus:outline-none focus:border-[color:var(--accent-border-strong)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-[var(--text-secondary)] block mb-1">
                    Public FAQ Answer *
                  </label>
                  <textarea
                    rows={2}
                    value={faqAnswer}
                    onChange={(e) => setFaqAnswer(e.target.value)}
                    placeholder="Write a clear, helpful answer for future travelers..."
                    className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] text-xs focus:outline-none focus:border-[color:var(--accent-border-strong)] resize-none"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <p className="text-xs text-[var(--danger)]">{error}</p>
        )}
        {savedToast && (
          <p className="text-xs text-[var(--success)] flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> {savedToast}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" /> Save Update
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}

function FaqAnswerCard({
  faq,
  onSaved,
}: {
  faq: SerializedPackageFaq
  onSaved: (updated: SerializedPackageFaq) => void
}) {
  const [answer, setAnswer] = useState(faq.answer ?? "")
  const [isPublished, setIsPublished] = useState(faq.isPublished)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [savedNotice, setSavedNotice] = useState("")

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault()
    if (!faq.packageSlug) {
      setError("Package link missing for this FAQ")
      return
    }
    setSaving(true)
    setError("")
    setSavedNotice("")
    try {
      const res = await fetch(`/api/packages/${encodeURIComponent(faq.packageSlug)}/faqs`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          faqId: faq.id,
          answer,
          isPublished,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || "Failed to update FAQ")
        return
      }
      onSaved({
        ...faq,
        answer: data.faq?.answer ?? answer,
        isPublished: Boolean(data.faq?.isPublished ?? isPublished),
      })
      setSavedNotice("Saved!")
    } catch {
      setError("Network error while saving FAQ")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={handlePublish}
      className="p-4 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-[var(--accent)]">
          {faq.packageTitle}
        </span>
        <span
          className={`text-[11px] px-2 py-0.5 rounded-full border ${
            faq.isPublished
              ? "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]"
              : "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]"
          }`}
        >
          {faq.isPublished ? "Published" : "Needs Answer"}
        </span>
      </div>
      <p className="text-sm font-semibold text-[var(--text)]">Q: {faq.question}</p>
      {faq.packageSlug ? (
        <>
          <textarea
            rows={2}
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Write a clear answer for travelers..."
            className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] text-xs focus:outline-none focus:border-[color:var(--accent-border-strong)] resize-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="rounded border-[var(--border)]"
              />
              Publish on package page
            </label>
            <button
              type="submit"
              disabled={saving || answer.trim().length < 5}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--on-accent)] text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
              {faq.isPublished ? "Update FAQ" : "Answer & Publish"}
            </button>
          </div>
          {error && <p className="text-xs text-[var(--danger)]">{error}</p>}
          {savedNotice && <p className="text-xs text-[var(--success)]">{savedNotice}</p>}
        </>
      ) : (
        faq.answer && (
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
            A: {faq.answer}
          </p>
        )
      )}
    </form>
  )
}

export default function ProviderInquiriesClient({
  initialInquiries,
  initialFaqs,
  initialAvgResponseMinutes,
}: {
  initialInquiries: SerializedProviderInquiry[]
  initialFaqs: SerializedPackageFaq[]
  initialAvgResponseMinutes: number | null
}) {
  const [inquiries, setInquiries] = useState<SerializedProviderInquiry[]>(initialInquiries)
  const [faqs, setFaqs] = useState<SerializedPackageFaq[]>(initialFaqs)
  const [avgResponseMinutes, setAvgResponseMinutes] = useState<number | null>(
    initialAvgResponseMinutes
  )
  const [activeTab, setActiveTab] = useState<string>("ALL")
  const [search, setSearch] = useState("")

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: inquiries.length }
    for (const inq of inquiries) {
      counts[inq.status] = (counts[inq.status] ?? 0) + 1
    }
    return counts
  }, [inquiries])

  const filteredInquiries = useMemo(() => {
    const q = search.trim().toLowerCase()
    return inquiries.filter((inq) => {
      if (activeTab !== "ALL" && inq.status !== activeTab) return false
      if (!q) return true
      return (
        inq.name.toLowerCase().includes(q) ||
        inq.referenceCode.toLowerCase().includes(q) ||
        (inq.packageTitle ?? "").toLowerCase().includes(q) ||
        (inq.message ?? "").toLowerCase().includes(q)
      )
    })
  }, [inquiries, activeTab, search])

  const handleSaved = (
    updated: SerializedProviderInquiry,
    createdFaq: SerializedPackageFaq | null,
    nextAvgMinutes: number | null | undefined
  ) => {
    setInquiries((prev) => prev.map((i) => (i.id === updated.id ? updated : i)))
    if (createdFaq) {
      setFaqs((prev) => [createdFaq, ...prev])
    }
    if (nextAvgMinutes !== undefined) {
      setAvgResponseMinutes(nextAvgMinutes)
    }
  }

  const newCount = statusCounts.NEW ?? 0

  return (
    <div className="space-y-6">
      <div className="h-5" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-[var(--text)] font-heading">
            Inquiries &amp; Leads
          </h1>
          <p className="text-[var(--text-secondary)] mt-1 text-sm">
            {inquiries.length} total lead{inquiries.length === 1 ? "" : "s"}
            {newCount > 0 && (
              <>
                {" · "}
                <span className="text-[var(--warning)] font-medium">{newCount} new</span>
              </>
            )}
          </p>
        </div>

        {avgResponseMinutes !== null && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--text)] self-start sm:self-auto">
            <Clock className="w-4 h-4 text-[var(--accent)]" />
            <span>
              Avg response time: <strong>{avgResponseMinutes} min</strong>
            </span>
          </div>
        )}
      </div>

      {/* Filter tabs + search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Filter inquiries by status">
          {FILTER_TABS.map((tab) => {
            const isActive = activeTab === tab.value
            const count = statusCounts[tab.value] ?? 0
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.value)}
                className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium border transition-colors cursor-pointer ${
                  isActive
                    ? "bg-[var(--accent)] text-[var(--on-accent)] border-[var(--accent)]"
                    : "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]"
                }`}
              >
                {tab.label}
                <span className={`ml-1.5 text-xs ${isActive ? "opacity-80" : "text-[var(--text-muted)]"}`}>
                  ({count})
                </span>
              </button>
            )
          })}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search traveler, ref, package..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[color:var(--accent-border-strong)]"
          />
        </div>
      </div>

      {/* Inquiry list */}
      {filteredInquiries.length === 0 ? (
        <div className="text-center py-16 rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <MessageSquare className="w-10 h-10 text-[var(--text-muted)] mx-auto mb-3" />
          <h3 className="text-[var(--text)] text-lg font-medium mb-1">
            {inquiries.length === 0 ? "No inquiries yet" : "No matching inquiries"}
          </h3>
          <p className="text-[var(--text-muted)] text-sm">
            {inquiries.length === 0
              ? "Traveler callback requests and custom quote leads will appear here."
              : "Try switching filter tabs or clearing your search query."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredInquiries.map((inq) => (
            <InquiryCard key={inq.id} inquiry={inq} onSaved={handleSaved} />
          ))}
        </div>
      )}

      {/* Package FAQs section */}
      <div className="p-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[var(--accent)]" />
            <h2 className="text-[var(--text)] font-semibold font-heading">
              Package Questions &amp; Public FAQs ({faqs.length})
            </h2>
          </div>
        </div>

        {faqs.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-2">
            No FAQs published yet. Check &quot;Also publish Q&amp;A publicly&quot; on any inquiry above to turn common traveler questions into package FAQs.
          </p>
        ) : (
          <div className="space-y-3">
            {faqs.map((faq) => (
              <FaqAnswerCard
                key={faq.id}
                faq={faq}
                onSaved={(updatedFaq) =>
                  setFaqs((prev) =>
                    prev.map((item) => (item.id === updatedFaq.id ? updatedFaq : item))
                  )
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
