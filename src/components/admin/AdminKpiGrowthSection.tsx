"use client"

import React, { useState, useId, useRef } from "react"
import {
  TrendingUp,
  IndianRupee,
  Wallet,
  Activity,
  Clock,
  Users,
  Flame,
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  Plus,
  Check,
  CheckCircle2,
  X,
  Megaphone,
  ChevronRight,
  Zap,
} from "lucide-react"

// ─────────────────────────────────────────────────────────────────────────────
// PROPS & DATA TYPES
// ─────────────────────────────────────────────────────────────────────────────

export interface AdminKPIData {
  totalGMV: number
  totalActiveUsers: number
  totalVerifiedPackages: number
  totalStoriesPublished: number
  pendingPackagesCount: number
}

export interface AdminPackageItem {
  id: string
  title: string
  slug: string
  destination: string
  pricePerPerson: number
  category: string
  providerName: string
  isActive: boolean
  avgRating: number
}

export interface AdminStoryItem {
  id: string
  authorName: string
  location: string
  caption: string
  likesCount: number
  createdAt: string
  isFlagged?: boolean
}

export interface AdminUserItem {
  id: string
  name: string
  email: string
  role: "USER" | "PROVIDER" | "ADMIN"
  joinedDate: string
  status: "Active" | "Verified" | "Suspended"
}

export interface AdminKpiGrowthSectionProps {
  initialPackages?: AdminPackageItem[]
  initialStories?: AdminStoryItem[]
  initialUsers?: AdminUserItem[]
  kpis?: Partial<AdminKPIData>
  onActionClick?: (actionId: string, payload?: unknown) => void
  className?: string
}

interface CampaignItem {
  id: string
  title: string
  badgeText: string
  ctr: string
  gmv: string
  redemptions?: string
  isLive: boolean
  destination?: string
  placement?: string
}

// ─────────────────────────────────────────────────────────────────────────────
// BESPOKE SVG SPARKLINE COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

interface SparklineProps {
  data: number[]
  color: "emerald" | "blue" | "amber" | "rose"
  width?: number
  height?: number
  className?: string
}

function Sparkline({
  data,
  color,
  width = 110,
  height = 30,
  className = "",
}: SparklineProps) {
  const gradientId = useId()
  const padding = 3

  if (!data || data.length < 2) return null

  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1

  const points = data.map((val, idx) => {
    const x = (idx / (data.length - 1)) * width
    const y = height - padding - ((val - min) / range) * (height - padding * 2)
    return { x, y }
  })

  // Smooth bezier curve path
  let linePath = `M ${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const curr = points[i]
    const cpx1 = prev.x + (curr.x - prev.x) / 2
    const cpy1 = prev.y
    const cpx2 = prev.x + (curr.x - prev.x) / 2
    const cpy2 = curr.y
    linePath += ` C ${cpx1.toFixed(1)},${cpy1.toFixed(1)} ${cpx2.toFixed(1)},${cpy2.toFixed(1)} ${curr.x.toFixed(1)},${curr.y.toFixed(1)}`
  }

  const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`
  const lastPoint = points[points.length - 1]

  const colorConfig = {
    emerald: {
      stroke: "#07835F",
      gradientStart: "rgba(7, 131, 95, 0.28)",
      gradientEnd: "rgba(7, 131, 95, 0.0)",
      dotFill: "#07835F",
    },
    blue: {
      stroke: "#0053E6",
      gradientStart: "rgba(0, 83, 230, 0.28)",
      gradientEnd: "rgba(0, 83, 230, 0.0)",
      dotFill: "#0053E6",
    },
    amber: {
      stroke: "#B77905",
      gradientStart: "rgba(183, 121, 5, 0.28)",
      gradientEnd: "rgba(183, 121, 5, 0.0)",
      dotFill: "#B77905",
    },
    rose: {
      stroke: "#C7353F",
      gradientStart: "rgba(199, 53, 63, 0.28)",
      gradientEnd: "rgba(199, 53, 63, 0.0)",
      dotFill: "#C7353F",
    },
  }[color]

  return (
    <div className={`overflow-hidden select-none pointer-events-none ${className}`}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-8 overflow-visible"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colorConfig.gradientStart} />
            <stop offset="100%" stopColor={colorConfig.gradientEnd} />
          </linearGradient>
        </defs>
        {/* Subtle filled area */}
        <path d={areaPath} fill={`url(#${gradientId})`} />
        {/* Crisp line */}
        <path
          d={linePath}
          fill="none"
          stroke={colorConfig.stroke}
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Glowing pulse dot at latest coordinate */}
        <circle
          cx={lastPoint.x}
          cy={lastPoint.y}
          r="2.5"
          fill={colorConfig.dotFill}
          className="filter drop-shadow-[0_0_3px_rgba(37,99,235,0.4)]"
        />
      </svg>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// TOAST NOTIFICATION COMPONENT
// ─────────────────────────────────────────────────────────────────────────────

interface ToastState {
  id: number
  message: string
  type: "success" | "info" | "warning"
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN ADMIN KPI & GROWTH SECTION
// ─────────────────────────────────────────────────────────────────────────────

export function AdminKpiGrowthSection({
  initialPackages = [],
  initialStories = [],
  initialUsers = [],
  kpis,
  onActionClick,
  className = "",
}: AdminKpiGrowthSectionProps) {
  // ── State ──
  const [activeVelocityTab, setActiveVelocityTab] = useState<
    "revenue" | "funnel" | "traffic"
  >("revenue")
  const [hoveredMonthIndex, setHoveredMonthIndex] = useState<number | null>(5) // default to Oct
  const [hoveredFunnelStep, setHoveredFunnelStep] = useState<number | null>(null)
  const [broadcastSent, setBroadcastSent] = useState(false)
  const [isLaunchModalOpen, setIsLaunchModalOpen] = useState(false)
  const [toasts, setToasts] = useState<ToastState[]>([])

  // Modal form states
  const [newCampaignTitle, setNewCampaignTitle] = useState("")
  const [newCampaignPlacement, setNewCampaignPlacement] = useState("Homepage Hero Spotlight")
  const [newCampaignDestination, setNewCampaignDestination] = useState("Manali & Goa")
  const [newCampaignDiscount, setNewCampaignDiscount] = useState("Flat ₹4,000 Off")

  // Campaigns list state
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([
    {
      id: "camp-1",
      title: "HIMALAYAN WINTER FEST",
      badgeText: "+24% CTR",
      ctr: "+24%",
      gmv: "₹1.85L",
      isLive: true,
      placement: "Hero Slider",
      destination: "Uttarakhand & Himachal",
    },
    {
      id: "camp-2",
      title: "HONEYMOON FLAT ₹5K OFF",
      badgeText: "19 Redemptions",
      ctr: "+18%",
      gmv: "₹2.90L",
      redemptions: "19 Redemptions",
      isLive: true,
      placement: "Weekend Deals",
      destination: "Maldives & Bali",
    },
  ])

  // Toast Helper
  const toastIdCounter = useRef(0)
  const campaignIdCounter = useRef(0)

  const showToast = (message: string, type: "success" | "info" | "warning" = "success") => {
    toastIdCounter.current += 1
    const id = toastIdCounter.current
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4000)
  }

  const dismissToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  // ── Calculations from live DB props (accurate 0 when empty) ──
  const platformGmv = typeof kpis?.totalGMV === "number" ? kpis.totalGMV : 0
  const netCommission = Math.round(platformGmv * 0.15)
  const netAfterPayouts = platformGmv - netCommission

  // Counts
  const pendingPackagesCount =
    typeof kpis?.pendingPackagesCount === "number"
      ? kpis.pendingPackagesCount
      : initialPackages.filter((p) => !p.isActive).length

  const pendingStoriesCount = initialStories.filter((s) => s.isFlagged).length

  const livePackagesCount =
    typeof kpis?.totalVerifiedPackages === "number"
      ? kpis.totalVerifiedPackages
      : initialPackages.filter((p) => p.isActive).length

  const totalUsersCount =
    typeof kpis?.totalActiveUsers === "number"
      ? kpis.totalActiveUsers
      : initialUsers.length

  // ── Sparkline historical trends (30 days) ──
  const gmvTrend = [
    18, 19, 21, 20, 22, 24, 23, 25, 27, 26, 28, 31, 30, 32, 35, 34, 37, 39, 38,
    42, 44, 43, 46, 49, 48, 52, 55, 54, 58, 62,
  ]
  const netRevenueTrend = [
    15, 16, 17, 16, 18, 19, 18, 20, 22, 21, 23, 25, 24, 26, 28, 27, 30, 31, 30,
    33, 35, 34, 37, 39, 38, 41, 43, 42, 46, 49,
  ]
  const conversionTrend = [
    2.1, 2.2, 2.15, 2.25, 2.3, 2.28, 2.35, 2.4, 2.38, 2.45, 2.5, 2.48, 2.52,
    2.58, 2.55, 2.6, 2.65, 2.62, 2.68, 2.72, 2.7, 2.74, 2.78, 2.75, 2.8, 2.82,
    2.79, 2.81, 2.83, 2.84,
  ]
  const queueTrend = [
    11, 10, 12, 13, 9, 8, 11, 14, 12, 10, 13, 11, 9, 12, 10, 8, 11, 13, 12, 9,
    8, 10, 12, 11, 10, 12, 13, 12, 11, 11,
  ]
  const supplyTrend = [
    12, 12, 13, 13, 14, 14, 15, 15, 15, 16, 16, 17, 17, 18, 18, 18, 19, 19, 20,
    20, 21, 21, 22, 22, 22, 23, 23, 23, 24, 24,
  ]

  // ── Monthly Velocity Chart Data (May - Nov 2026) ──
  const monthlyTrajectory = [
    {
      month: "May",
      fullDate: "May 2026",
      gmv: 58000,
      commission: 8700,
      bookings: 4,
      payouts: 49300,
      conversion: "2.31%",
    },
    {
      month: "Jun",
      fullDate: "June 2026",
      gmv: 74200,
      commission: 11130,
      bookings: 5,
      payouts: 63070,
      conversion: "2.44%",
    },
    {
      month: "Jul",
      fullDate: "July 2026",
      gmv: 89500,
      commission: 13425,
      bookings: 6,
      payouts: 76075,
      conversion: "2.56%",
    },
    {
      month: "Aug",
      fullDate: "August 2026",
      gmv: 104200,
      commission: 15630,
      bookings: 7,
      payouts: 88570,
      conversion: "2.65%",
    },
    {
      month: "Sep",
      fullDate: "September 2026",
      gmv: 118000,
      commission: 17700,
      bookings: 8,
      payouts: 100300,
      conversion: "2.75%",
    },
    {
      month: "Oct",
      fullDate: "October 2026",
      gmv: 139045,
      commission: 20856,
      bookings: 9,
      payouts: 118189,
      conversion: "2.84%",
    },
    {
      month: "Nov (MTD)",
      fullDate: "November 2026 (MTD)",
      gmv: 125000,
      commission: 18750,
      bookings: 9,
      payouts: 106250,
      conversion: "2.89%",
    },
  ]

  // Funnel steps data
  const funnelSteps = [
    {
      step: "Total Storefront Visits",
      count: "12,480",
      pct: 100,
      delta: "+14.2% MoM",
      subtext: "Unique sessions across landing & package searches",
      timeSpent: "3m 12s avg session",
    },
    {
      step: "Package Detail Views",
      count: "5,820",
      pct: 46.6,
      delta: "46.6% discovery",
      subtext: "Browsed full itinerary, hotel tiers & reviews",
      timeSpent: "1m 45s on page",
    },
    {
      step: "Date & Room Configured",
      count: "1,640",
      pct: 13.1,
      delta: "28.1% of views",
      subtext: "Selected departure slots and custom traveler count",
      timeSpent: "45s configuration",
    },
    {
      step: "Checkout Initiated",
      count: "512",
      pct: 4.1,
      delta: "31.2% checkout intent",
      subtext: "Entered traveler KYC & selected payment method",
      timeSpent: "1m 10s checkout time",
    },
    {
      step: "Confirmed Bookings",
      count: "354",
      pct: 2.84,
      delta: "69.1% payment success",
      subtext: "Razorpay capture confirmed & voucher issued",
      timeSpent: "₹7.08L platform GMV",
    },
  ]

  // Traffic sources data
  const trafficSources = [
    {
      source: "Direct & Brand Search",
      share: "44%",
      shareNum: 44,
      gmv: "₹3,11,495",
      bookings: "156",
      cvr: "3.2%",
      color: "bg-blue-600",
    },
    {
      source: "Organic Google Search",
      share: "28%",
      shareNum: 28,
      gmv: "₹1,98,225",
      bookings: "99",
      cvr: "2.6%",
      color: "bg-emerald-600",
    },
    {
      source: "Community Stories & UGC",
      share: "18%",
      shareNum: 18,
      gmv: "₹1,27,430",
      bookings: "64",
      cvr: "3.8%",
      color: "bg-purple-600",
    },
    {
      source: "Referrals & Affiliates",
      share: "10%",
      shareNum: 10,
      gmv: "₹70,795",
      bookings: "35",
      cvr: "4.1%",
      color: "bg-amber-600",
    },
  ]

  // Top destination revenue breakdown pills
  const destinationBreakdown = [
    {
      name: "Uttarakhand",
      pct: "34%",
      gmv: "₹2.41L",
      color: "bg-blue-500",
      pillBg: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200/80 dark:border-blue-900/60",
      width: "w-[34%]",
    },
    {
      name: "Maldives & Bali",
      pct: "29%",
      gmv: "₹2.05L",
      color: "bg-emerald-500",
      pillBg: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-900/60",
      width: "w-[29%]",
    },
    {
      name: "Himachal",
      pct: "19%",
      gmv: "₹1.34L",
      color: "bg-amber-500",
      pillBg: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200/80 dark:border-amber-900/60",
      width: "w-[19%]",
    },
    {
      name: "Kerala",
      pct: "18%",
      gmv: "₹1.27L",
      color: "bg-indigo-500",
      pillBg: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-900/60",
      width: "w-[18%]",
    },
  ]

  // ── Handlers ──
  const handleNotifyProviders = () => {
    setBroadcastSent(true)
    showToast(
      "Broadcast sent to 4 verified operators to add inventory for Manali & Goa.",
      "success"
    )
    if (onActionClick) onActionClick("notify_providers", { targets: ["Manali", "Goa"] })
  }

  const handleToggleCampaign = (campaignId: string) => {
    setCampaigns((prev) =>
      prev.map((c) => {
        if (c.id === campaignId) {
          const nextState = !c.isLive
          showToast(
            `Campaign "${c.title}" ${nextState ? "activated" : "paused"} on storefront.`,
            nextState ? "success" : "info"
          )
          return { ...c, isLive: nextState }
        }
        return c
      })
    )
  }

  const handleCreateCampaign = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCampaignTitle.trim()) return

    campaignIdCounter.current += 1
    const newCampaign: CampaignItem = {
      id: `camp-custom-${campaignIdCounter.current}`,
      title: newCampaignTitle.toUpperCase(),
      badgeText: "New Campaign",
      ctr: "+12%",
      gmv: "₹0.00",
      isLive: true,
      placement: newCampaignPlacement,
      destination: newCampaignDestination,
    }

    setCampaigns((prev) => [newCampaign, ...prev])
    setIsLaunchModalOpen(false)
    setNewCampaignTitle("")
    showToast(`Campaign "${newCampaign.title}" launched successfully!`, "success")
  }

  return (
    <section
      aria-label="Admin KPI and Growth Intelligence"
      className={`space-y-6 ${className}`}
    >
      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* SECTION 2: EXECUTIVE KPI STRIP (5 COMPACT CARDS, ZERO DEAD SPACE)     */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* CARD 1: Total Platform GMV */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onActionClick?.("drilldown_gmv")}
          onKeyDown={(e) => e.key === "Enter" && onActionClick?.("drilldown_gmv")}
          className="group relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700/60 transition-all cursor-pointer flex flex-col justify-between"
        >
          {/* Top row */}
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Total Platform GMV
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <IndianRupee className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Middle row: Hero metric + Delta pill */}
          <div className="mt-2.5">
            <div className="flex items-baseline justify-between gap-1.5 flex-wrap">
              <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
                ₹{platformGmv.toLocaleString("en-IN")}
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/60 tabular-nums">
                <TrendingUp className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                +18.4%
              </span>
            </div>

            {/* Sparkline */}
            <div className="mt-2">
              <Sparkline data={gmvTrend} color="emerald" />
            </div>
          </div>

          {/* Bottom row: Drill-down subtext */}
          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-medium flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
              48 confirmed bookings
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
          </div>
        </div>

        {/* CARD 2: Net Platform Revenue */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onActionClick?.("drilldown_revenue")}
          onKeyDown={(e) => e.key === "Enter" && onActionClick?.("drilldown_revenue")}
          className="group relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700/60 transition-all cursor-pointer flex flex-col justify-between"
        >
          {/* Top row */}
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Net Platform Revenue
            </span>
            <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <Wallet className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Middle row */}
          <div className="mt-2.5">
            <div className="flex items-baseline justify-between gap-1.5 flex-wrap">
              <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
                ₹{netCommission.toLocaleString("en-IN")}
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200/70 dark:border-blue-800/60 tabular-nums">
                15.0% take-rate
              </span>
            </div>

            {/* Sparkline */}
            <div className="mt-2">
              <Sparkline data={netRevenueTrend} color="blue" />
            </div>
          </div>

          {/* Bottom row */}
          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-medium truncate">After provider payouts</span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 tabular-nums group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              ₹{netAfterPayouts.toLocaleString("en-IN")} net
            </span>
          </div>
        </div>

        {/* CARD 3: Storefront Conversion */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onActionClick?.("drilldown_conversion")}
          onKeyDown={(e) => e.key === "Enter" && onActionClick?.("drilldown_conversion")}
          className="group relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700/60 transition-all cursor-pointer flex flex-col justify-between"
        >
          {/* Top row */}
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Storefront Conversion
            </span>
            <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Activity className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Middle row */}
          <div className="mt-2.5">
            <div className="flex items-baseline justify-between gap-1.5 flex-wrap">
              <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
                2.84%
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/60 tabular-nums">
                <TrendingUp className="w-2.5 h-2.5 text-emerald-600 dark:text-emerald-400" />
                +0.42%
              </span>
            </div>

            {/* Sparkline */}
            <div className="mt-2">
              <Sparkline data={conversionTrend} color="emerald" />
            </div>
          </div>

          {/* Bottom row */}
          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-medium truncate tabular-nums">
              12,480 visits → 354 checkouts
            </span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors shrink-0" />
          </div>
        </div>

        {/* CARD 4: Action Queue (Pending) */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onActionClick?.("drilldown_queue")}
          onKeyDown={(e) => e.key === "Enter" && onActionClick?.("drilldown_queue")}
          className="group relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-amber-300 dark:hover:border-amber-700/60 transition-all cursor-pointer flex flex-col justify-between"
        >
          {/* Top row */}
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Action Queue (Pending)
            </span>
            <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Middle row */}
          <div className="mt-2.5">
            <div className="flex items-baseline justify-between gap-1.5 flex-wrap">
              <span className="text-xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
                {pendingPackagesCount} Pkgs • {pendingStoriesCount} Stories
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200/70 dark:border-amber-800/60">
                Action Req.
              </span>
            </div>

            {/* Sparkline */}
            <div className="mt-2">
              <Sparkline data={queueTrend} color="amber" />
            </div>
          </div>

          {/* Bottom row */}
          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-medium text-amber-700 dark:text-amber-400 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse inline-block" />
              Avg review SLA: 2.4h
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors" />
          </div>
        </div>

        {/* CARD 5: Active Supply & Users */}
        <div
          role="button"
          tabIndex={0}
          onClick={() => onActionClick?.("drilldown_supply")}
          onKeyDown={(e) => e.key === "Enter" && onActionClick?.("drilldown_supply")}
          className="group relative bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700/60 transition-all cursor-pointer flex flex-col justify-between"
        >
          {/* Top row */}
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Active Supply & Users
            </span>
            <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Users className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Middle row */}
          <div className="mt-2.5">
            <div className="flex items-baseline justify-between gap-1.5 flex-wrap">
              <span className="text-xl font-black text-slate-900 dark:text-white tabular-nums tracking-tight">
                {livePackagesCount} Live • {totalUsersCount} Users
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200/70 dark:border-blue-800/60">
                4 Operators
              </span>
            </div>

            {/* Sparkline */}
            <div className="mt-2">
              <Sparkline data={supplyTrend} color="blue" />
            </div>
          </div>

          {/* Bottom row */}
          <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              4 verified operators
            </span>
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 rounded">
              100% KYC
            </span>
          </div>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* SECTION 3: GROWTH, MARKETING & MERCHANDISING ROW (12-COL GRID)         */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5">
        {/* ── LEFT CARD (7 COLS): REVENUE & BOOKING VELOCITY ── */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 flex flex-col justify-between">
          <div>
            {/* Header + Segmented Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight font-heading">
                    Revenue & Booking Velocity
                  </h2>
                  <span className="text-[10px] font-bold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded-full border border-blue-200/60 dark:border-blue-900/40">
                    7-Month Run
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Trajectory across gross volume, platform commission & checkout velocity.
                </p>
              </div>

              {/* Segmented Tab Switcher */}
              <div className="bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl flex items-center gap-1 self-start sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveVelocityTab("revenue")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    activeVelocityTab === "revenue"
                      ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  GMV vs. Commission
                </button>
                <button
                  type="button"
                  onClick={() => setActiveVelocityTab("funnel")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    activeVelocityTab === "funnel"
                      ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Booking Funnel
                </button>
                <button
                  type="button"
                  onClick={() => setActiveVelocityTab("traffic")}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                    activeVelocityTab === "traffic"
                      ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  }`}
                >
                  Traffic Sources
                </button>
              </div>
            </div>

            {/* ── TAB CONTENT 1: GMV vs. Net Commission ── */}
            {activeVelocityTab === "revenue" && (
              <div className="mt-4 space-y-4">
                {/* Micro metrics header */}
                <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Total Platform GMV
                    </span>
                    <p className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
                      ₹{platformGmv.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Take-Rate (15%)
                    </span>
                    <p className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      ₹{netCommission.toLocaleString("en-IN")}
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      MoM Momentum
                    </span>
                    <p className="text-base font-extrabold text-blue-600 dark:text-blue-400 tabular-nums flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" />
                      +18.4%
                    </p>
                  </div>
                </div>

                {/* Interactive SVG / Bar Chart */}
                <div className="relative pt-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                    <span>Gross Merchandise Value (Bars) vs Commission (Line)</span>
                    <div className="flex items-center gap-3">
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-sm bg-blue-600 inline-block" />
                        GMV
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-1 rounded-full bg-emerald-500 inline-block" />
                        Net 15%
                      </span>
                    </div>
                  </div>

                  {/* SVG Chart Container */}
                  <div className="relative h-44 w-full flex items-end justify-between gap-2 pt-6 pb-2 px-1 border-b border-slate-100 dark:border-slate-800">
                    {monthlyTrajectory.map((item, index) => {
                      const maxGmv = 160000
                      const barHeightPct = Math.round((item.gmv / maxGmv) * 100)
                      const isHovered = hoveredMonthIndex === index

                      return (
                        <div
                          key={item.month}
                          onMouseEnter={() => setHoveredMonthIndex(index)}
                          className="relative flex-1 flex flex-col items-center h-full justify-end group cursor-pointer"
                        >
                          {/* Hover Tooltip */}
                          {isHovered && (
                            <div className="absolute -top-12 z-20 bg-slate-900 text-white dark:bg-white dark:text-slate-900 px-2.5 py-1.5 rounded-lg shadow-lg text-[10px] pointer-events-none whitespace-nowrap transition-transform duration-150 transform -translate-y-1">
                              <p className="font-extrabold">{item.fullDate}</p>
                              <div className="flex items-center gap-2 mt-0.5 tabular-nums">
                                <span className="text-blue-400 dark:text-blue-600 font-bold">
                                  GMV: ₹{item.gmv.toLocaleString("en-IN")}
                                </span>
                                <span>•</span>
                                <span className="text-emerald-400 dark:text-emerald-600 font-bold">
                                  Rev: ₹{item.commission.toLocaleString("en-IN")}
                                </span>
                                <span>•</span>
                                <span className="text-slate-300 dark:text-slate-600">
                                  {item.bookings} bks
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Bar with gradient and active state */}
                          <div
                            style={{ height: `${barHeightPct}%` }}
                            className={`w-full max-w-[38px] rounded-t-md transition-all duration-200 relative ${
                              isHovered
                                ? "bg-gradient-to-t from-blue-700 to-blue-500 shadow-md shadow-blue-500/20"
                                : "bg-gradient-to-t from-blue-600/80 to-blue-400/80 group-hover:from-blue-600 group-hover:to-blue-500"
                            }`}
                          >
                            {/* Commission overlay marker on top */}
                            <div
                              className={`absolute -top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 transition-transform ${
                                isHovered
                                  ? "bg-emerald-500 scale-125"
                                  : "bg-emerald-400"
                              }`}
                            />
                          </div>

                          {/* Month Label */}
                          <span
                            className={`text-[10px] mt-2 font-bold tracking-tight transition-colors ${
                              isHovered
                                ? "text-blue-600 dark:text-blue-400"
                                : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                            }`}
                          >
                            {item.month}
                          </span>
                        </div>
                      )
                    })}
                  </div>

                  {/* Active Tooltip Details Strip */}
                  {hoveredMonthIndex !== null && (
                    <div className="mt-3 flex items-center justify-between text-xs px-2 py-1.5 rounded-lg bg-blue-50/60 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/40">
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        Selected:{" "}
                        <strong className="text-blue-600 dark:text-blue-400">
                          {monthlyTrajectory[hoveredMonthIndex].fullDate}
                        </strong>
                      </span>
                      <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300 tabular-nums text-[11px]">
                        <span>
                          GMV:{" "}
                          <strong>
                            ₹
                            {monthlyTrajectory[
                              hoveredMonthIndex
                            ].gmv.toLocaleString("en-IN")}
                          </strong>
                        </span>
                        <span>
                          Take:{" "}
                          <strong className="text-emerald-600 dark:text-emerald-400">
                            ₹
                            {monthlyTrajectory[
                              hoveredMonthIndex
                            ].commission.toLocaleString("en-IN")}
                          </strong>
                        </span>
                        <span>
                          Payouts:{" "}
                          <strong>
                            ₹
                            {monthlyTrajectory[
                              hoveredMonthIndex
                            ].payouts.toLocaleString("en-IN")}
                          </strong>
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── TAB CONTENT 2: Booking Funnel ── */}
            {activeVelocityTab === "funnel" && (
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Storefront Journey (12,480 Sessions)</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Net Conversion: 2.84% (354 checkouts)
                  </span>
                </div>

                <div className="space-y-2.5">
                  {funnelSteps.map((step, idx) => {
                    const isHovered = hoveredFunnelStep === idx
                    return (
                      <div
                        key={step.step}
                        onMouseEnter={() => setHoveredFunnelStep(idx)}
                        onMouseLeave={() => setHoveredFunnelStep(null)}
                        className={`p-2.5 rounded-xl border transition-all cursor-default ${
                          isHovered
                            ? "bg-blue-50/60 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800"
                            : "bg-slate-50/70 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800"
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center text-[10px] font-bold">
                              {idx + 1}
                            </span>
                            {step.step}
                          </span>
                          <div className="flex items-center gap-2 tabular-nums">
                            <span className="font-extrabold text-slate-900 dark:text-white">
                              {step.count}
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100/70 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400">
                              {step.delta}
                            </span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full mt-2 overflow-hidden">
                          <div
                            style={{ width: `${step.pct}%` }}
                            className="bg-blue-600 h-full rounded-full transition-all duration-300"
                          />
                        </div>

                        {isHovered && (
                          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/50 dark:border-slate-700/50">
                            <span>{step.subtext}</span>
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {step.timeSpent}
                            </span>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* ── TAB CONTENT 3: Traffic Sources ── */}
            {activeVelocityTab === "traffic" && (
              <div className="mt-4 space-y-4">
                {/* Proportional Segment Bar */}
                <div>
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
                    <span>Channel Contribution Breakdown</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      ₹7.08L Total Attributed
                    </span>
                  </div>
                  <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
                    {trafficSources.map((s) => (
                      <div
                        key={s.source}
                        style={{ width: `${s.shareNum}%` }}
                        className={`${s.color} h-full transition-all hover:opacity-90`}
                        title={`${s.source}: ${s.share}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Source Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {trafficSources.map((source) => (
                    <div
                      key={source.source}
                      className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${source.color}`} />
                        <div>
                          <p className="text-xs font-bold text-slate-900 dark:text-white">
                            {source.source}
                          </p>
                          <span className="text-[10px] text-slate-400">
                            {source.bookings} bookings • CVR {source.cvr}
                          </span>
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="text-xs font-black text-slate-900 dark:text-white">
                          {source.gmv}
                        </p>
                        <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">
                          {source.share}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── TOP DESTINATION REVENUE BREAKDOWN PILLS ── */}
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Top Destination GMV Contribution
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                4 Core Regions = 100% Volume
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {destinationBreakdown.map((dest) => (
                <div
                  key={dest.name}
                  className={`px-3 py-2 rounded-xl border text-xs flex flex-col justify-between transition-all hover:scale-[1.02] ${dest.pillBg}`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold truncate">{dest.name}</span>
                    <span className="font-extrabold">{dest.pct}</span>
                  </div>
                  <div className="flex items-center justify-between mt-1 text-[11px] tabular-nums font-semibold">
                    <span>{dest.gmv}</span>
                    <span className="text-[10px] opacity-75">captured</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT CARD (5 COLS): MARKETING & SUPPLY-DEMAND INTELLIGENCE ── */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 flex flex-col justify-between">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Flame className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white tracking-tight font-heading">
                    Supply-Demand Intelligence
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Real-time demand signals & active promotional levers
                  </p>
                </div>
              </div>

              {/* Pulse live badge */}
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold border border-emerald-200/60 dark:border-emerald-900/40">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Signals
              </div>
            </div>

            {/* ── DEMAND ALERT BANNER ── */}
            <div className="mt-4 p-3.5 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/30 dark:border-amber-500/20 relative overflow-hidden">
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Zap className="w-3.5 h-3.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      High Unmet Search Demand
                    </span>
                    <span className="text-[9px] font-bold uppercase tracking-wider bg-amber-200/60 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 px-1.5 py-0.2 rounded">
                      Shortage
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-300/90 mt-1 leading-relaxed">
                    Search demand for <strong>&apos;Manali&apos;</strong> &amp;{" "}
                    <strong>&apos;Goa&apos;</strong> is up <strong>+42%</strong> this
                    week, but active inventory is low (2 packages).
                  </p>

                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleNotifyProviders}
                      disabled={broadcastSent}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-xs ${
                        broadcastSent
                          ? "bg-emerald-600 text-white cursor-default"
                          : "bg-amber-600 hover:bg-amber-700 text-white"
                      }`}
                    >
                      {broadcastSent ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Broadcast Sent (4 Operators)
                        </>
                      ) : (
                        <>
                          <span>Notify Providers</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                    <span className="text-[10px] text-amber-700/80 dark:text-amber-400">
                      4 verified operators targeted
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* ── ACTIVE CAMPAIGNS MINI-LIST ── */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-1.5">
                  <Megaphone className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Active Homepage Campaigns
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsLaunchModalOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  Launch Campaign
                </button>
              </div>

              <div className="space-y-2">
                {campaigns.map((camp) => (
                  <div
                    key={camp.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 transition-colors hover:border-slate-200 dark:hover:border-slate-700"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                          {camp.title}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                            camp.isLive
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60"
                              : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                          }`}
                        >
                          {camp.isLive ? "LIVE" : "PAUSED"}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                          {camp.badgeText}
                        </span>
                        <span>•</span>
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {camp.gmv} GMV
                        </span>
                        {camp.destination && (
                          <>
                            <span>•</span>
                            <span className="truncate text-slate-400">
                              {camp.destination}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Toggle Switch */}
                    <div className="shrink-0 flex items-center">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={camp.isLive}
                        aria-label={`Toggle ${camp.title}`}
                        onClick={() => handleToggleCampaign(camp.id)}
                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2 ${
                          camp.isLive ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-700"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                            camp.isLive ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* ── QUICK ACTION FOOTER WITH CONVERSION INSIGHTS ── */}
          <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800">
            <div className="p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/40">
              <div className="flex items-start gap-2">
                <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700 dark:text-slate-300">
                  <span className="font-bold text-blue-900 dark:text-blue-300">
                    Conversion Insight:
                  </span>{" "}
                  Packages with 4+ day itinerary photos convert <strong>2.3× faster</strong>.
                  Recommend providers upload gallery assets.
                </div>
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    showToast("Automated asset reminder sent to 12 active operators.", "info")
                    onActionClick?.("prompt_photo_assets")
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/80 hover:bg-blue-50 dark:hover:bg-blue-950/60 transition-colors cursor-pointer"
                >
                  Prompt Operators
                </button>
                <button
                  type="button"
                  onClick={() => {
                    showToast("Demand heatmap view opened.", "info")
                    onActionClick?.("view_heatmap")
                  }}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  View Heatmap →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* LAUNCH CAMPAIGN MODAL                                                 */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      {isLaunchModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="campaign-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
        >
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Megaphone className="w-4 h-4" />
                </div>
                <div>
                  <h3
                    id="campaign-modal-title"
                    className="text-base font-bold text-slate-900 dark:text-white"
                  >
                    Launch Homepage Campaign
                  </h3>
                  <p className="text-xs text-slate-400">
                    Boost visibility and trigger immediate traveler checkouts
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLaunchModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Campaign Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. GOA MONSOON ESCAPE"
                  value={newCampaignTitle}
                  onChange={(e) => setNewCampaignTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Placement
                  </label>
                  <select
                    value={newCampaignPlacement}
                    onChange={(e) => setNewCampaignPlacement(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
                  >
                    <option value="Homepage Hero Spotlight">Hero Spotlight</option>
                    <option value="Trending Weekend Rail">Weekend Rail</option>
                    <option value="Destination Banner">Destination Banner</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Target Region
                  </label>
                  <select
                    value={newCampaignDestination}
                    onChange={(e) => setNewCampaignDestination(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
                  >
                    <option value="Manali & Goa">Manali &amp; Goa (High Demand)</option>
                    <option value="Uttarakhand">Uttarakhand</option>
                    <option value="Maldives & Bali">Maldives &amp; Bali</option>
                    <option value="Kerala">Kerala</option>
                    <option value="All India">All India</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Promotional Incentive / Discount Hook
                </label>
                <input
                  type="text"
                  placeholder="e.g. Flat ₹4,000 Off or +20% Extra Cashback"
                  value={newCampaignDiscount}
                  onChange={(e) => setNewCampaignDiscount(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsLaunchModalOpen(false)}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Activate Campaign Now
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────────── */}
      {/* FLOATING TOAST NOTIFICATION CONTAINER                                 */}
      {/* ───────────────────────────────────────────────────────────────────── */}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-center justify-between gap-3 p-3.5 bg-slate-900 text-white dark:bg-white dark:text-slate-900 rounded-xl shadow-2xl border border-slate-800 dark:border-slate-200 text-xs animate-in slide-in-from-bottom-2 duration-200"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
              <span className="font-medium">{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-slate-400 hover:text-white dark:hover:text-slate-900 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </section>
  )
}

export default AdminKpiGrowthSection
