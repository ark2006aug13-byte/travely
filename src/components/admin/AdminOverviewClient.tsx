"use client"

import React from "react"
import { AdminKpiGrowthSection } from "@/components/admin/AdminKpiGrowthSection"
import { AdminModerationWorkspace } from "@/components/admin/AdminModerationWorkspace"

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
  providerId?: string
  name: string
  email: string
  role: "USER" | "PROVIDER" | "ADMIN"
  joinedDate: string
  status: "Active" | "Verified" | "Suspended"
}

interface Props {
  kpis: AdminKPIData
  packages: AdminPackageItem[]
  stories: AdminStoryItem[]
  users: AdminUserItem[]
  initialQuery?: string
}

export default function AdminOverviewClient({
  kpis,
  packages,
  stories,
  users,
  initialQuery = "",
}: Props) {
  return (
    <div className="space-y-8 pb-24 font-sans max-w-[1440px] mx-auto">
      {/* ──────────────── Top KPI & Growth Velocity Section ──────────────── */}
      <AdminKpiGrowthSection
        kpis={kpis}
        initialPackages={packages}
        initialStories={stories}
        initialUsers={users}
      />

      {/* ──────────────── High-Efficiency Moderation & Merchandising Workspace ──────────────── */}
      <AdminModerationWorkspace
        initialPackages={packages}
        initialStories={stories}
        initialUsers={users}
        initialQuery={initialQuery}
      />
    </div>
  )
}
