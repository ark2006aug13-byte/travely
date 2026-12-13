"use client"

import React, { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  Copy,
  Check,
  Share2,
  Users,
  Wallet,
  Clock,
  Gift,
  Info,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react"
import { formatINR } from "@/components/ui/PriceDisplay"

interface ReferredUser {
  id: string
  name: string
  email: string
  status: "PENDING" | "COMPLETED" | "EXPIRED"
  rewardAmount: number
  dateJoined: string
}

interface ReferralData {
  referralCode: string
  walletBalance: number
  referrals: ReferredUser[]
}

export default function ReferralDashboard() {
  const [data, setData] = useState<ReferralData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [authRequired, setAuthRequired] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [toastMessage, setToastMessage] = useState("")
  const [showTermsModal, setShowTermsModal] = useState(false)

  const fetchReferrals = useCallback(async () => {
    setLoading(true)
    setError("")
    setAuthRequired(false)
    try {
      const res = await fetch("/api/user/referrals")
      if (res.status === 401) {
        setAuthRequired(true)
        setData(null)
        return
      }
      if (!res.ok) {
        const errJson = (await res.json().catch(() => null)) as { error?: string } | null
        throw new Error(errJson?.error || "Failed to load referral details")
      }
      const json = (await res.json()) as ReferralData
      setData(json)
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to load referral details right now."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const run = async () => {
      await Promise.resolve()
      await fetchReferrals()
    }
    void run()
  }, [fetchReferrals])

  const referralCode = data?.referralCode || ""
  const referralLink =
    referralCode && typeof window !== "undefined"
      ? `${window.location.origin}/signup?ref=${referralCode}`
      : referralCode
        ? `https://travely.com/signup?ref=${referralCode}`
        : ""

  const showToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => setToastMessage(""), 3000)
  }

  // T14: Copy Code with Toast "Code copied"
  const handleCopyCode = async () => {
    if (!referralCode) return
    try {
      await navigator.clipboard.writeText(referralCode)
      setCopiedCode(true)
      showToast("Code copied to clipboard!")
      setTimeout(() => setCopiedCode(false), 2000)
    } catch {
      showToast("Failed to copy code")
    }
  }

  // T14: Copy Link with Toast
  const handleCopyLink = async () => {
    if (!referralLink) return
    try {
      await navigator.clipboard.writeText(referralLink)
      setCopiedLink(true)
      showToast("Referral link copied!")
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      showToast("Failed to copy link")
    }
  }

  // T14: Web Share API with clipboard fallback
  const handleWebShare = async () => {
    if (!referralCode || !referralLink) return
    const shareData = {
      title: "Join me on Travelytrip!",
      text: `Sign up using my code ${referralCode} and get ₹250 in your Travelytrip wallet instantly for your next trip!`,
      url: referralLink,
    }

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share(shareData)
        showToast("Shared successfully!")
      } catch (err: unknown) {
        if (!(err instanceof Error && err.name === "AbortError")) {
          handleCopyLink()
        }
      }
    } else {
      handleCopyLink()
    }
  }

  // Calculate Metrics
  const successfulReferrals = data?.referrals.filter((r) => r.status === "COMPLETED") || []
  const pendingReferrals = data?.referrals.filter((r) => r.status === "PENDING") || []
  const totalEarned = successfulReferrals.reduce((sum, r) => sum + r.rewardAmount, 0)
  const pendingRewards = pendingReferrals.reduce((sum, r) => sum + r.rewardAmount, 0)

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] font-sans pt-6 pb-20">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-8">
        
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-blue-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <button
            type="button"
            onClick={() => setShowTermsModal(true)}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <Info className="w-3.5 h-3.5" />
            <span>Terms & Conditions</span>
          </button>
        </div>

        {/* ── T14(b): HERO BAND: "Earn ₹500 per referral" ── */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 text-white p-6 sm:p-10 shadow-xl">
          {/* Ambient Glow Orbs */}
          <div className="absolute -top-12 -right-12 w-64 h-64 bg-cyan-400/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-white text-xs font-extrabold uppercase tracking-wider">
              <Gift className="w-3.5 h-3.5" />
              <span>Travelytrip Referral Program</span>
            </span>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-heading tracking-tight leading-tight">
              Earn ₹500 per referral
            </h1>

            <p className="text-sm sm:text-base text-white/90 leading-relaxed font-medium">
              Invite friends to Travelytrip! They receive <span className="font-bold text-cyan-200">₹250 wallet credit</span> on signup, and you earn <span className="font-bold text-cyan-200">₹500 cash reward</span> automatically once they complete their first trip.
            </p>
          </div>
        </section>

        {/* ── T14(b): 3-STEP HOW IT WORKS ── */}
        <section className="space-y-4">
          <div className="text-center sm:text-left">
            <h2 className="text-xl font-black font-heading tracking-tight text-slate-900 dark:text-white">
              How It Works
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Three simple steps to unlock unlimited travel credits
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Step 1 */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3 relative overflow-hidden group">
              <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 font-black flex items-center justify-center text-sm shadow-xs">
                01
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Share Your Code
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Send your unique referral code or link to friends, family, or travel buddies across WhatsApp & social media.
              </p>
            </div>

            {/* Step 2 */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3 relative overflow-hidden group">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 font-black flex items-center justify-center text-sm shadow-xs">
                02
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Friend Gets ₹250
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                When they sign up with your link, ₹250 wallet credit is automatically added to their account for their first booking.
              </p>
            </div>

            {/* Step 3 */}
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs space-y-3 relative overflow-hidden group">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 font-black flex items-center justify-center text-sm shadow-xs">
                03
              </div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                You Get ₹500
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                As soon as their first vacation trip is completed, ₹500 is credited straight into your wallet with zero fees.
              </p>
            </div>
          </div>
        </section>

        {/* ── T14(b): REFERRAL CODE BOX + SHARE BUTTONS ── */}
        {loading ? (
          <section className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm flex items-center justify-center gap-3 text-xs font-semibold text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            <span>Loading your personal referral code...</span>
          </section>
        ) : authRequired ? (
          <section className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Sign in to unlock your referral code
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Log in to your Travelytrip account to generate your invite code and track wallet rewards.
              </p>
            </div>
            <Link
              href="/login?callbackUrl=/dashboard/referrals"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition self-start sm:self-auto"
            >
              Sign In
            </Link>
          </section>
        ) : error ? (
          <section className="p-6 rounded-3xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchReferrals}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition cursor-pointer self-start sm:self-auto"
            >
              Retry
            </button>
          </section>
        ) : (
        <section className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                Your Personal Referral Code
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Share this code or your unique link directly
              </p>
            </div>

            {/* Web Share Button */}
            <button
              type="button"
              onClick={handleWebShare}
              disabled={!referralCode}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shadow-md shadow-blue-600/20 active:scale-95 transition cursor-pointer self-start sm:self-auto"
            >
              <Share2 className="w-4 h-4" />
              <span>Share Invite</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Code Box */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                  Referral Code
                </span>
                <span className="text-lg font-black font-sans tabular-nums text-blue-600 dark:text-blue-400 tracking-widest">
                  {referralCode}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-700 hover:bg-slate-100 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-600 text-xs font-bold transition cursor-pointer shadow-2xs"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? "Copied" : "Copy Code"}</span>
              </button>
            </div>

            {/* Link Box */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <div className="min-w-0 pr-3">
                <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                  Invite Link
                </span>
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate block">
                  {referralLink}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-700 hover:bg-slate-100 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-600 text-xs font-bold transition cursor-pointer shrink-0 shadow-2xs"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? "Copied" : "Copy Link"}</span>
              </button>
            </div>
          </div>
        </section>
        )}

        {/* ── T14(b): SUMMARY CARDS (Total earned, Pending, Successful referrals) ── */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Card 1: Total Earned */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center shrink-0">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-black font-heading text-slate-900 dark:text-white">
                {formatINR(totalEarned)}
              </p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Total Earned
              </p>
            </div>
          </div>

          {/* Card 2: Pending Rewards */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-black font-heading text-slate-900 dark:text-white">
                {formatINR(pendingRewards)}
              </p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Pending Rewards
              </p>
            </div>
          </div>

          {/* Card 3: Successful Referrals */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <p className="text-2xl font-black font-heading text-slate-900 dark:text-white">
                {successfulReferrals.length}
              </p>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Successful Referrals
              </p>
            </div>
          </div>
        </section>

        {/* ── REFERRAL ACTIVITY TABLE ── */}
        <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Referred Friends Activity
            </h3>
            <span className="text-xs text-slate-500">
              {data?.referrals.length || 0} total invites
            </span>
          </div>

          {(!data?.referrals || data.referrals.length === 0) ? (
            <div className="py-12 text-center space-y-2 text-slate-400">
              <Users className="w-10 h-10 mx-auto opacity-40" />
              <p className="text-xs font-semibold">No referrals yet</p>
              <p className="text-[11px]">Share your link above and start earning ₹500 per booking!</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.referrals.map((user) => (
                <div key={user.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-700 dark:text-slate-300">
                      {user.name[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {user.name}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Joined on {new Date(user.dateJoined).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        user.status === "COMPLETED"
                          ? "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 border border-emerald-200 dark:border-emerald-900"
                          : "bg-amber-50 dark:bg-amber-950/60 text-amber-600 border border-amber-200 dark:border-amber-900"
                      }`}
                    >
                      {user.status === "COMPLETED" ? "Earned ₹500" : "Pending Trip"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>

      {/* ── TOAST NOTIFICATION ── */}
      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-8 right-6 z-50 px-4 py-2.5 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-2xl flex items-center gap-2 border border-slate-800 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ── TERMS & CONDITIONS MODAL ── */}
      {showTermsModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setShowTermsModal(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Referral Program Terms & Conditions
              </h3>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2.5 leading-relaxed max-h-[350px] overflow-y-auto">
              <p>1. <strong>Eligibility:</strong> All registered Travelytrip travelers in good standing can refer friends.</p>
              <p>2. <strong>Referee Benefit:</strong> The referred friend receives ₹250 instant wallet credits upon signing up with a valid referral link or code.</p>
              <p>3. <strong>Referrer Reward:</strong> The referrer receives ₹500 cash credits into their Travelytrip wallet upon the successful completion of the referee&apos;s first booking (minimum booking value ₹5,000).</p>
              <p>4. <strong>Wallet Usage:</strong> Wallet credits can be used up to 100% on any hotel or tour package booking on Travelytrip.</p>
              <p>5. <strong>Non-Transferable:</strong> Referral rewards cannot be exchanged for physical cash or transferred to other user accounts.</p>
            </div>

            <button
              type="button"
              onClick={() => setShowTermsModal(false)}
              className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-bold text-xs"
            >
              I Understand
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
