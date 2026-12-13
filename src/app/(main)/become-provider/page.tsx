import { Suspense } from "react"
import { connection } from "next/server"
import { Loader2 } from "lucide-react"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import BecomeProviderClient from "./BecomeProviderClient"
import type { ProviderProfileData } from "@/components/provider/ProviderSettingsClient"

export const metadata = {
  title: "Become a Provider | Travelytrip",
  description: "Apply to become a verified travel operator on Travelytrip.",
}

async function BecomeProviderGate() {
  await connection()
  const session = await auth()
  const userId = session?.user?.id

  let initialProvider: ProviderProfileData | null = null

  if (userId) {
    const provider = await prisma.provider.findUnique({
      where: { userId },
    })
    if (provider) {
      initialProvider = {
        id: provider.id,
        businessName: provider.businessName,
        description: provider.description ?? "",
        phone: provider.phone ?? "",
        email: provider.email ?? "",
        website: provider.website ?? "",
        baseCity: provider.baseCity ?? "",
        yearsInBusiness:
          provider.yearsInBusiness !== null && provider.yearsInBusiness !== undefined
            ? String(provider.yearsInBusiness)
            : "",
        destinationsCovered: provider.destinationsCovered ?? [],
        specializations: provider.specializations ?? [],
        languages: provider.languages ?? [],
        maxGroupCapacity:
          provider.maxGroupCapacity !== null && provider.maxGroupCapacity !== undefined
            ? String(provider.maxGroupCapacity)
            : "",
        panNumber: provider.panNumber ?? "",
        gstin: provider.gstin ?? "",
        tourismLicenseNo: provider.tourismLicenseNo ?? "",
        documents: provider.documents ?? [],
        bankAccountHolder: provider.bankAccountHolder ?? "",
        bankAccountNumber: provider.bankAccountNumber ?? "",
        bankIfsc: provider.bankIfsc ?? "",
        upiId: provider.upiId ?? "",
        status: provider.status,
        rejectionReason: provider.rejectionReason ?? null,
        suspensionReason: provider.suspensionReason ?? null,
        avgRating: Number(provider.avgRating ?? 0),
        totalReviews: provider.totalReviews,
        avgResponseMinutes: provider.avgResponseMinutes ?? null,
        createdAtIso: provider.createdAt.toISOString(),
        updatedAtIso: provider.updatedAt.toISOString(),
      }
    }
  }

  return (
    <BecomeProviderClient
      isAuthenticated={Boolean(userId)}
      userEmail={session?.user?.email ?? ""}
      initialProvider={initialProvider}
    />
  )
}

export default function BecomeProviderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[var(--bg)] pt-24 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin" />
        </div>
      }
    >
      <BecomeProviderGate />
    </Suspense>
  )
}
