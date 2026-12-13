import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { ensureVerifiedProvider } from "@/lib/providerAuth"
import ProviderSettingsClient, {
  ProviderProfileData,
} from "@/components/provider/ProviderSettingsClient"

export const metadata = {
  title: "Provider Settings & KYC | Travelytrip",
}

export default async function ProviderSettingsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const provider = await ensureVerifiedProvider(session.user)
  if (!provider) redirect("/become-provider")

  const serializedProvider: ProviderProfileData = {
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

  return <ProviderSettingsClient initialProvider={serializedProvider} />
}
