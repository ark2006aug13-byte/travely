"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { 
  ArrowLeft, Copy, Check, Share2, Users, Wallet, Clock, Gift, Info
} from "lucide-react"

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

const WhatsAppIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" className="w-4 h-4 fill-current">
    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.963C16.488 1.98 14.029.953 11.536.953c-5.447 0-9.875 4.372-9.88 9.802-.002 2.042.532 4.032 1.549 5.793L2.2 21.8l5.427-1.405c1.61.88 3.378 1.34 5.163 1.341z"></path>
  </svg>
)

export default function ReferralDashboard() {
  const [data, setData] = useState<ReferralData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [copied, setCopied] = useState(false)
  const [showToast, setShowToast] = useState(false)

  useEffect(() => {
    async function fetchReferrals() {
      try {
        const res = await fetch("/api/user/referrals")
        if (!res.ok) {
          throw new Error("Failed to load referral details")
        }
        const json = await res.json()
        setData(json)
      } catch (err: any) {
        setError(err.message || "Something went wrong")
      } finally {
        setLoading(false)
      }
    }

    fetchReferrals()
  }, [])

  const getReferralLink = () => {
    if (!data?.referralCode) return ""
    return `${window.location.origin}/signup?ref=${data.referralCode}`
  }

  const copyLinkToClipboard = async () => {
    const link = getReferralLink()
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setShowToast(true)
      setTimeout(() => setCopied(false), 2000)
      setTimeout(() => setShowToast(false), 3000)
    } catch (err) {
      console.error("Failed to copy link:", err)
    }
  }

  const shareOnWhatsApp = () => {
    const link = getReferralLink()
    const text = `Join me on Travely to explore amazing travel packages! Sign up using my referral link and get ₹250 instantly in your wallet: ${link}`
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer")
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center pt-24">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[var(--accent)] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-[var(--text-secondary)] font-semibold">Loading referrals...</p>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-[var(--bg)] pt-24">
        <div className="max-w-md mx-auto px-6 py-8 text-center bg-[var(--surface)] border border-[var(--border)] rounded-3xl mt-12 shadow-sm">
          <p className="text-4xl mb-3">⚠️</p>
          <h2 className="text-lg font-bold text-[var(--text)] font-heading">Failed to load referrals</h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1 mb-6">{error || "User session not active."}</p>
          <Link href="/login" className="px-6 py-2.5 rounded-full bg-[var(--accent)] text-white text-xs font-bold hover:bg-[var(--accent-hover)] transition-all">
            Log In
          </Link>
        </div>
      </div>
    )
  }

  const completedCount = data.referrals.filter(r => r.status === "COMPLETED").length
  const pendingCount = data.referrals.filter(r => r.status === "PENDING").length

  return (
    <div className="min-h-screen bg-[var(--bg)] pt-24 pb-20">
      <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
        
        {/* Header */}
        <div className="space-y-4">
          <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors font-semibold">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
          </Link>
          <div>
            <h1 className="text-4xl font-bold text-[var(--text)] font-heading">Refer & Earn</h1>
            <p className="text-[var(--text-secondary)] mt-1">Invite your friends to Travely and earn travel credits!</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--accent-soft)] flex items-center justify-center text-[var(--accent)] flex-shrink-0">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-[var(--text-secondary)] font-medium">Wallet Balance</p>
              <p className="text-2xl font-bold text-[var(--text)] font-heading mt-0.5">₹{data.walletBalance.toLocaleString("en-IN")}</p>
            </div>
          </div>

          <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center text-green-600 flex-shrink-0">
              <Check className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-[var(--text-secondary)] font-medium">Successful Referrals</p>
              <p className="text-2xl font-bold text-[var(--text)] font-heading mt-0.5">{completedCount}</p>
            </div>
          </div>

          <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--warning-soft)] flex items-center justify-center text-[var(--warning)] flex-shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-[var(--text-secondary)] font-medium">Pending Referrals</p>
              <p className="text-2xl font-bold text-[var(--text)] font-heading mt-0.5">{pendingCount}</p>
            </div>
          </div>
        </div>

        {/* Link Sharing & Rules Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Share Box */}
          <div className="lg:col-span-7 p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-[var(--text)] font-heading flex items-center gap-2">
                <Gift className="w-5 h-5 text-[var(--accent)]" /> Your Referral Link
              </h2>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Share this link with your friends. They will get ₹250 in their wallet when they sign up, and you will earn ₹500 once they complete their first booking payment!
              </p>
            </div>

            {/* Input field copy action */}
            <div className="flex gap-2.5">
              <input
                type="text"
                readOnly
                value={getReferralLink()}
                className="flex-1 px-4 py-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] text-[var(--text-secondary)] text-xs font-semibold focus:outline-none"
              />
              <button
                onClick={copyLinkToClipboard}
                className="px-4 py-3 rounded-2xl bg-[var(--surface-2)] border border-[var(--border)] hover:bg-[var(--surface-3)] text-[var(--text)] text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer flex-shrink-0"
              >
                {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-[var(--text-secondary)]" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={shareOnWhatsApp}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-[#25d366] hover:bg-[#20ba59] text-white text-xs font-bold transition-all cursor-pointer shadow-sm"
              >
                <WhatsAppIcon />
                <span>Share via WhatsApp</span>
              </button>

              <button
                onClick={copyLinkToClipboard}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl border border-[var(--border)] hover:bg-[var(--surface-2)] text-[var(--text-secondary)] hover:text-[var(--text)] text-xs font-bold transition-all cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>Copy Invite Link</span>
              </button>
            </div>
          </div>

          {/* How it works */}
          <div className="lg:col-span-5 p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm space-y-5">
            <h2 className="text-base font-bold text-[var(--text)] font-heading flex items-center gap-2">
              <Info className="w-4 h-4 text-[var(--accent)]" /> How it works
            </h2>
            <div className="space-y-4">
              {[
                { step: "1", title: "Share Invite Link", desc: "Send your unique referral link to friends who aren't on Travely yet." },
                { step: "2", title: "They Join & Earn ₹250", desc: "When they sign up with your code, they get ₹250 wallet credit instantly." },
                { step: "3", title: "You Get ₹500 Reward", desc: "Once they complete their first successful booking payment, ₹500 is credited to your wallet!" },
              ].map((item) => (
                <div key={item.step} className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">
                    {item.step}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[var(--text)]">{item.title}</h3>
                    <p className="text-[10px] text-[var(--text-secondary)] mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Referrals History */}
        <div className="p-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm space-y-5">
          <div>
            <h2 className="text-lg font-bold text-[var(--text)] font-heading flex items-center gap-2">
              <Users className="w-5 h-5 text-[var(--accent)]" /> Referral History
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">Track your referrals and reward status</p>
          </div>

          {data.referrals.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-[var(--border)] rounded-2xl bg-[var(--bg)]">
              <Users className="w-8 h-8 text-[var(--text-muted)] mx-auto mb-2" />
              <p className="text-xs text-[var(--text-secondary)] font-medium">You haven't referred anyone yet</p>
              <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Share your link above to get started!</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[10px] uppercase font-bold text-[var(--text-secondary)] tracking-wider">
                    <th className="py-3 px-4">Friend</th>
                    <th className="py-3 px-4">Joined Date</th>
                    <th className="py-3 px-4">Your Reward</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)] text-xs text-[var(--text)]">
                  {data.referrals.map((ref) => (
                    <tr key={ref.id} className="hover:bg-[var(--surface-2)]/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold">{ref.name}</div>
                        <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">{ref.email}</div>
                      </td>
                      <td className="py-3.5 px-4 text-[var(--text-secondary)] font-medium">
                        {new Date(ref.dateJoined).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-[var(--accent)]">
                        ₹{ref.rewardAmount.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold ${
                          ref.status === "COMPLETED" 
                            ? "bg-[var(--success-soft)] text-[var(--success)] border-[color:var(--success-border)]"
                            : ref.status === "PENDING"
                            ? "bg-[var(--warning-soft)] text-[var(--warning)] border-[color:var(--warning-border)]"
                            : "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)]"
                        }`}>
                          {ref.status === "COMPLETED" ? "Successful" : ref.status === "PENDING" ? "Pending Book" : "Expired"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

      {/* Toast Notification */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-[#0d1b2f] text-white dark:bg-[#f6fbff] dark:text-[#0d1b2f] px-5 py-3.5 rounded-2xl shadow-[var(--shadow-lg)] border border-white/10 dark:border-black/10 animate-in slide-in-from-bottom-4 duration-300 font-sans text-xs font-bold">
          <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
          <span>Referral link copied to clipboard!</span>
        </div>
      )}
    </div>
  )
}
