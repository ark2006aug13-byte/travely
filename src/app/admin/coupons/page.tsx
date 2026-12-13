"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  ArrowLeft, Plus, Tag, Settings, DollarSign,
  Pause, Play, Save, FileText, Loader2, Sparkles, HelpCircle
} from "lucide-react"

interface Coupon {
  id: string
  code: string
  title: string
  description: string | null
  fundedBy: "ADMIN" | "PROVIDER"
  providerId: string | null
  discountType: "FLAT" | "PERCENTAGE"
  discountValue: number
  maxDiscountCap: number | null
  minBookingValue: number
  startDate: string
  endDate: string
  usageLimitTotal: number | null
  usageLimitPerUser: number
  firstBookingOnly: boolean
  allowedPaymentMethods: string[]
  status: "DRAFT" | "ACTIVE" | "PAUSED" | "EXPIRED"
  stackingAllowed: boolean
  priority: number
  budgetCap: number | null
  budgetSpent: number
}

interface CommissionAdjustment {
  id: string
  bookingId: string
  providerId: string
  originalPrice: number
  discountAmount: number
  discountFundedBy: "ADMIN" | "PROVIDER"
  originalCommission: number
  adjustedCommission: number
  adjustedPayout: number
  isActive: boolean
  createdAt: string
  booking: {
    id: string
    totalAmount: number
    status: string
  }
  provider: {
    businessName: string
  }
}

export default function AdminCouponsPage() {
  const [activeTab, setActiveTab] = useState<"coupons" | "offers" | "commissions" | "settings">("coupons")
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [commissions, setCommissions] = useState<CommissionAdjustment[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [successMessage, setSuccessMessage] = useState("")

  // Form states for Coupon Creation
  const [code, setCode] = useState("")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [discountType, setDiscountType] = useState<"FLAT" | "PERCENTAGE">("PERCENTAGE")
  const [discountValue, setDiscountValue] = useState("")
  const [maxDiscountCap, setMaxDiscountCap] = useState("")
  const [minBookingValue, setMinBookingValue] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [usageLimitTotal, setUsageLimitTotal] = useState("")
  const usageLimitPerUser = "1"
  const [firstBookingOnly, setFirstBookingOnly] = useState(false)
  const [budgetCap, setBudgetCap] = useState("")
  const [stackingAllowed, setStackingAllowed] = useState(false)

  // Settings states
  const [commissionPolicy, setCommissionPolicy] = useState("COMMISSION_ON_GROSS")
  const [maxProviderDiscount, setMaxProviderDiscount] = useState("50")

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      const res = await fetch("/api/admin/coupons")
      if (!res.ok) throw new Error("Failed to retrieve admin details")
      const json = await res.json()
      setCoupons(json.coupons || [])
      setCommissions(json.commissionAdjustments || [])

      const settingsList = (json.systemSettings || []) as Array<{ key: string; value: string }>
      const policy = settingsList.find((s) => s.key === "COMMISSION_POLICY")?.value
      if (policy) setCommissionPolicy(policy)

      const ceiling = settingsList.find((s) => s.key === "MAX_PROVIDER_DISCOUNT_PERCENT")?.value
      if (ceiling) setMaxProviderDiscount(ceiling)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load admin details")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSubmitting(true)
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          title,
          description,
          discountType,
          discountValue: parseFloat(discountValue),
          maxDiscountCap: maxDiscountCap ? parseFloat(maxDiscountCap) : null,
          minBookingValue: minBookingValue ? parseFloat(minBookingValue) : 0,
          startDate,
          endDate,
          usageLimitTotal: usageLimitTotal ? parseInt(usageLimitTotal, 10) : null,
          usageLimitPerUser: parseInt(usageLimitPerUser, 10) || 1,
          firstBookingOnly,
          budgetCap: budgetCap ? parseFloat(budgetCap) : null,
          stackingAllowed,
          status: "ACTIVE"
        })
      })

      if (!res.ok) {
        const body = await res.json()
        throw new Error(body.error || "Failed to create coupon")
      }

      // Reset form
      setCode("")
      setTitle("")
      setDescription("")
      setDiscountValue("")
      setMaxDiscountCap("")
      setMinBookingValue("")
      setStartDate("")
      setEndDate("")
      setUsageLimitTotal("")
      setBudgetCap("")
      setFirstBookingOnly(false)
      setStackingAllowed(false)

      await fetchData()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create coupon")
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdateStatus = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === "ACTIVE" ? "PAUSED" : "ACTIVE"
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: nextStatus })
      })
      if (!res.ok) throw new Error("Failed to toggle status")
      await fetchData()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to toggle status")
    }
  }

  const handleSaveSettings = async () => {
    setError("")
    setSuccessMessage("")
    setSubmitting(true)
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          settings: [
            { key: "COMMISSION_POLICY", value: commissionPolicy },
            { key: "MAX_PROVIDER_DISCOUNT_PERCENT", value: maxProviderDiscount }
          ]
        })
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error || "Failed to update system configurations")
      }
      setSuccessMessage("Settings updated successfully!")
      setTimeout(() => setSuccessMessage(""), 4000)
      await fetchData()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update system configurations")
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] pt-24 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-20">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        
        {/* Header */}
        <div className="space-y-4">
          <Link href="/admin" className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors font-semibold">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
          <div>
            <h1 className="text-4xl font-bold text-[var(--text)] font-heading">Discounts & Vouchers</h1>
            <p className="text-[var(--text-secondary)] mt-1">Manage global platform offers, provider ceilings, and audit payout records.</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[var(--border)] gap-6">
          {[
            { id: "coupons", label: "Campaign Coupons", icon: Tag },
            { id: "commissions", label: "Commission Audits", icon: FileText },
            { id: "settings", label: "Platform Rules", icon: Settings },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as "coupons" | "commissions" | "settings")}
              className={`pb-4 text-sm font-semibold transition-all flex items-center gap-2 border-b-2 cursor-pointer ${
                activeTab === tab.id
                  ? "border-[var(--accent)] text-[var(--accent)]"
                  : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text)]"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Error & Success Alerts */}
        {error && (
          <div className="p-4 rounded-xl border border-[color:var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)] text-xs font-semibold">
            {error}
          </div>
        )}
        {successMessage && (
          <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
            {successMessage}
          </div>
        )}

        {/* TAB 1: Coupons list & Create form */}
        {activeTab === "coupons" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Create form */}
            <form onSubmit={handleCreateCoupon} className="lg:col-span-5 p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm space-y-4">
              <h2 className="text-base font-bold text-[var(--text)] font-heading flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--accent)]" /> Create Admin Coupon
              </h2>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)] font-medium">Coupon Code</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g. TRAVELY500"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)] font-medium">Coupon Title</label>
                  <input
                    type="text"
                    required
                    placeholder="E.g. Welcome Deal"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)] font-medium">Description</label>
                <textarea
                  placeholder="Tell users what they get..."
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] resize-none focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)] font-medium">Type</label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as "PERCENTAGE" | "FLAT")}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FLAT">Flat Rate (₹)</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)] font-medium">Value</label>
                  <input
                    type="number"
                    required
                    placeholder="E.g. 10 or 500"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)] font-medium">Min Order Value (₹)</label>
                  <input
                    type="number"
                    placeholder="E.g. 1999"
                    value={minBookingValue}
                    onChange={(e) => setMinBookingValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)] font-medium">Max Cap (₹)</label>
                  <input
                    type="number"
                    placeholder="E.g. 1000"
                    value={maxDiscountCap}
                    onChange={(e) => setMaxDiscountCap(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)] font-medium">Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)] font-medium">End Date</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)] font-medium">Total Limit</label>
                  <input
                    type="number"
                    placeholder="Usage limit"
                    value={usageLimitTotal}
                    onChange={(e) => setUsageLimitTotal(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)] font-medium">Budget Cap (₹)</label>
                  <input
                    type="number"
                    placeholder="Max campaign spend"
                    value={budgetCap}
                    onChange={(e) => setBudgetCap(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-4 pt-2">
                <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] font-medium cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={firstBookingOnly}
                    onChange={(e) => setFirstBookingOnly(e.target.checked)}
                    className="w-4 h-4 rounded border-[var(--border)] accent-[var(--accent)]"
                  />
                  First Booking Only
                </label>

                <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] font-medium cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={stackingAllowed}
                    onChange={(e) => setStackingAllowed(e.target.checked)}
                    className="w-4 h-4 rounded border-[var(--border)] accent-[var(--accent)]"
                  />
                  Allow Stacking
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer mt-2"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Create Coupon
              </button>
            </form>

            {/* List */}
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-base font-bold text-[var(--text)] font-heading">Active Coupons</h2>
              {coupons.length === 0 ? (
                <div className="p-12 text-center rounded-3xl border border-[var(--border)] bg-[var(--surface)]">
                  <Tag className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
                  <p className="text-xs text-[var(--text-secondary)] font-medium">No coupons generated yet</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {coupons.map((coupon) => (
                    <div key={coupon.id} className="p-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] flex items-center justify-between gap-4 hover:shadow-sm transition-all">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-bold font-sans tabular-nums">
                            {coupon.code}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            coupon.status === "ACTIVE" 
                              ? "bg-green-500/10 text-green-600 border border-green-500/20" 
                              : "bg-[var(--warning-soft)] text-[var(--warning)] border border-[color:var(--warning-border)]"
                          }`}>
                            {coupon.status}
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)] font-semibold uppercase">
                            {coupon.fundedBy} Funded
                          </span>
                        </div>
                        <h3 className="text-xs font-bold text-[var(--text)] mt-1">{coupon.title}</h3>
                        <p className="text-[10px] text-[var(--text-secondary)] max-w-md">{coupon.description}</p>
                        
                        <div className="flex items-center gap-4 pt-1.5 text-[10px] text-[var(--text-secondary)] font-medium">
                          <span>Value: <strong>{coupon.discountType === "PERCENTAGE" ? `${coupon.discountValue}%` : `₹${coupon.discountValue}`}</strong></span>
                          {coupon.budgetCap && (
                            <span>Spent: <strong>₹{coupon.budgetSpent}</strong> / ₹{coupon.budgetCap}</span>
                          )}
                          <span>Ends: <strong>{new Date(coupon.endDate).toLocaleDateString()}</strong></span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleUpdateStatus(coupon.id, coupon.status)}
                          className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] hover:bg-[var(--surface-3)] text-[var(--text-secondary)] transition-all cursor-pointer"
                          title={coupon.status === "ACTIVE" ? "Pause Coupon" : "Activate Coupon"}
                        >
                          {coupon.status === "ACTIVE" ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 text-green-600" />}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* TAB 2: Commission Adjustments Audits */}
        {activeTab === "commissions" && (
          <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-[var(--text)] font-heading flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-[var(--accent)]" /> Commission & Payout Reports
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">Reconciliation audit records matching booking payouts and commission splits.</p>

            {commissions.length === 0 ? (
              <div className="p-12 text-center border border-dashed border-[var(--border)] rounded-2xl">
                <FileText className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
                <p className="text-xs text-[var(--text-secondary)]">No commission adjustments logged yet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[var(--border)] text-[10px] uppercase font-bold text-[var(--text-secondary)] tracking-wider">
                      <th className="py-3 px-4">Booking ID</th>
                      <th className="py-3 px-4">Provider</th>
                      <th className="py-3 px-4">Original (₹)</th>
                      <th className="py-3 px-4">Discount (₹)</th>
                      <th className="py-3 px-4">Funded By</th>
                      <th className="py-3 px-4">Final Commission (₹)</th>
                      <th className="py-3 px-4 text-right">Provider Payout (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)] text-xs text-[var(--text)]">
                    {commissions.map((c) => (
                      <tr key={c.id} className="hover:bg-[var(--surface-2)]/30 transition-colors">
                        <td className="py-3.5 px-4 font-sans tabular-nums font-medium">{c.bookingId.slice(0, 8)}...</td>
                        <td className="py-3.5 px-4 font-semibold">{c.provider.businessName}</td>
                        <td className="py-3.5 px-4">₹{Number(c.originalPrice).toLocaleString()}</td>
                        <td className="py-3.5 px-4 text-[var(--danger)]">-₹{Number(c.discountAmount).toLocaleString()}</td>
                        <td className="py-3.5 px-4">
                          <span className="text-[10px] uppercase font-bold text-[var(--text-secondary)]">
                            {c.discountFundedBy}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-green-600">₹{Number(c.adjustedCommission).toLocaleString()}</td>
                        <td className="py-3.5 px-4 text-right font-bold text-[var(--accent)]">₹{Number(c.adjustedPayout).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: Settings */}
        {activeTab === "settings" && (
          <div className="max-w-xl p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-[var(--text)] font-heading flex items-center gap-2">
              <Settings className="w-5 h-5 text-[var(--accent)]" /> Platform Campaign Settings
            </h2>

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-[var(--text)] font-semibold flex items-center gap-1.5">
                  Platform Commission Policy
                  <span title="How platform commissions are calculated on provider-funded discounts.">
                    <HelpCircle className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                  </span>
                </label>
                <select
                  value={commissionPolicy}
                  onChange={(e) => setCommissionPolicy(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                >
                  <option value="COMMISSION_ON_GROSS">Commission on Gross Price (Calculate commission on original price)</option>
                  <option value="COMMISSION_ON_NET">Commission on Net Price (Calculate commission on price after discount)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[var(--text)] font-semibold">
                  Max Allowed Provider Discount (%)
                </label>
                <input
                  type="number"
                  placeholder="E.g. 50"
                  value={maxProviderDiscount}
                  onChange={(e) => setMaxProviderDiscount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                />
                <p className="text-[10px] text-[var(--text-muted)]">Providers cannot create percentage coupons that exceed this discount rate.</p>
              </div>

              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={submitting}
                className="w-full py-3 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Save Platform Settings
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
