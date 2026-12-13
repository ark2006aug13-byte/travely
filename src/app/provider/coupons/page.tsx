"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
  ArrowLeft, Plus, Tag, DollarSign,
  Pause, Play, Loader2, Sparkles, AlertCircle, ShoppingBag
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
  status: "DRAFT" | "ACTIVE" | "PAUSED" | "EXPIRED"
  applicabilities: { id: string; type: string; value: string }[]
  budgetCap: number | null
  budgetSpent: number
}

interface Package {
  id: string
  title: string
}

interface CommissionAdjustment {
  id: string
  bookingId: string
  originalPrice: number
  discountAmount: number
  adjustedPayout: number
  isActive: boolean
  createdAt: string
  booking: {
    status: string
  }
}

export default function ProviderCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [packages, setPackages] = useState<Package[]>([])
  const [commissions, setCommissions] = useState<CommissionAdjustment[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")

  // Form states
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
  const [usageLimitPerUser, setUsageLimitPerUser] = useState("1")
  const [selectedPackageId, setSelectedPackageId] = useState("")
  const [budgetCap, setBudgetCap] = useState("")

  useEffect(() => {
    fetchData()
  }, [])

  async function fetchData() {
    try {
      const [resCoupons, resPackages] = await Promise.all([
        fetch("/api/provider/coupons"),
        fetch("/api/provider/packages")
      ])

      if (!resCoupons.ok || !resPackages.ok) {
        throw new Error("Failed to load provider credentials or listings")
      }

      const jsonCoupons = await resCoupons.json()
      const jsonPackages = await resPackages.json()

      setCoupons(jsonCoupons.coupons || [])
      setCommissions(jsonCoupons.commissionAdjustments || [])
      setPackages(jsonPackages.packages || [])
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load coupons")
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSubmitting(true)
    try {
      const applicabilities = selectedPackageId
        ? [{ type: "LISTING", value: selectedPackageId }]
        : []

      const res = await fetch("/api/provider/coupons", {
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
          status: "ACTIVE",
          applicabilities,
          budgetCap: budgetCap ? parseFloat(budgetCap) : null
        })
      })

      if (!res.ok) {
        const body = await res.json()
        throw new Error(body.error || "Failed to create coupon")
      }

      // Reset Form
      setCode("")
      setTitle("")
      setDescription("")
      setDiscountValue("")
      setMaxDiscountCap("")
      setMinBookingValue("")
      setStartDate("")
      setEndDate("")
      setUsageLimitTotal("")
      setSelectedPackageId("")
      setBudgetCap("")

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
      const res = await fetch("/api/provider/coupons", {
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

  // Analytics helper calculations
  const totalCost = commissions
    .filter(c => c.isActive && c.booking.status === "CONFIRMED")
    .reduce((sum, c) => sum + Number(c.discountAmount), 0)

  const activeRedemptions = commissions.length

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
          <Link href="/provider" className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors font-semibold">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
          <div>
            <h1 className="text-4xl font-bold text-[var(--text)] font-heading">My Coupons</h1>
            <p className="text-[var(--text-secondary)] mt-1">Manage promotions for your packages and monitor payout deduction impacts.</p>
          </div>
        </div>

        {/* Analytics row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)] flex-shrink-0">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-[var(--text-secondary)] font-medium">Coupon Redemptions</p>
              <p className="text-2xl font-bold text-[var(--text)] font-heading mt-0.5">{activeRedemptions}</p>
            </div>
          </div>

          <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--danger-soft)] flex items-center justify-center text-[var(--danger)] flex-shrink-0">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-[var(--text-secondary)] font-medium">Total Discount Deducted</p>
              <p className="text-2xl font-bold text-[var(--text)] font-heading mt-0.5">₹{totalCost.toLocaleString("en-IN")}</p>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl border border-[color:var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)] text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Create Form */}
          <form onSubmit={handleCreateCoupon} className="lg:col-span-5 p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm space-y-4">
            <h2 className="text-base font-bold text-[var(--text)] font-heading flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent)]" /> Create Coupon
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)] font-medium">Promo Code</label>
                <input
                  type="text"
                  required
                  placeholder="E.g. DEALS20"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)] font-medium">Title</label>
                <input
                  type="text"
                  required
                  placeholder="E.g. Summer Special"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)] font-medium">Description</label>
              <textarea
                placeholder="Give details about your offer..."
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] resize-none focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)] font-medium">Applicable Package</label>
              <select
                value={selectedPackageId}
                onChange={(e) => setSelectedPackageId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
              >
                <option value="">Apply to all my packages</option>
                {packages.map((pkg) => (
                  <option key={pkg.id} value={pkg.id}>{pkg.title}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)] font-medium">Discount Type</label>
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
                <label className="text-xs text-[var(--text-secondary)] font-medium">Discount Value</label>
                <input
                  type="number"
                  required
                  placeholder="E.g. 10 or 250"
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)] font-medium">Min Booking Value (₹)</label>
                <input
                  type="number"
                  placeholder="E.g. 2999"
                  value={minBookingValue}
                  onChange={(e) => setMinBookingValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)] font-medium">Max Cap (₹)</label>
                <input
                  type="number"
                  placeholder="E.g. 500"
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
                <label className="text-xs text-[var(--text-secondary)] font-medium">Usage Limit Total</label>
                <input
                  type="number"
                  placeholder="E.g. 100"
                  value={usageLimitTotal}
                  onChange={(e) => setUsageLimitTotal(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)] font-medium">Limit per User</label>
                <input
                  type="number"
                  placeholder="E.g. 1"
                  value={usageLimitPerUser}
                  onChange={(e) => setUsageLimitPerUser(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)] font-medium">Budget Cap (₹) (Optional)</label>
              <input
                type="number"
                placeholder="E.g. 10000 (total discount pool)"
                value={budgetCap}
                onChange={(e) => setBudgetCap(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] text-xs text-[var(--text)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-2xl bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer mt-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              Publish Coupon
            </button>
          </form>

          {/* List */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-base font-bold text-[var(--text)] font-heading">My Scoped Coupons</h2>
            {coupons.length === 0 ? (
              <div className="p-12 text-center rounded-3xl border border-[var(--border)] bg-[var(--surface)]">
                <Tag className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
                <p className="text-xs text-[var(--text-secondary)] font-medium">You haven&apos;t generated any coupons yet</p>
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
                        {coupon.applicabilities.length > 0 && (
                          <span className="text-[10px] text-[var(--text-muted)] font-semibold uppercase">
                            Specific Listing
                          </span>
                        )}
                      </div>
                      <h3 className="text-xs font-bold text-[var(--text)] mt-1">{coupon.title}</h3>
                      <p className="text-[10px] text-[var(--text-secondary)] max-w-md">{coupon.description}</p>
                      
                      <div className="flex flex-wrap items-center gap-4 pt-1.5 text-[10px] text-[var(--text-secondary)] font-medium">
                        <span>Value: <strong>{coupon.discountType === "PERCENTAGE" ? `${coupon.discountValue}%` : `₹${coupon.discountValue}`}</strong></span>
                        {coupon.maxDiscountCap && (
                          <span>Max Cap: <strong>₹{coupon.maxDiscountCap}</strong></span>
                        )}
                        <span>Ends: <strong>{new Date(coupon.endDate).toLocaleDateString()}</strong></span>
                        {coupon.budgetCap && (
                          <span className="text-[var(--accent)] font-semibold">
                            Spent: ₹{coupon.budgetSpent} / ₹{coupon.budgetCap}
                          </span>
                        )}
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

      </div>
    </div>
  )
}
