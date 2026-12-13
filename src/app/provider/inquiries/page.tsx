import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ensureVerifiedProvider } from "@/lib/providerAuth"
import ProviderInquiriesClient, {
  SerializedProviderInquiry,
  SerializedPackageFaq,
} from "@/components/provider/ProviderInquiriesClient"

export const metadata = {
  title: "Provider Inquiries | Travelytrip",
}

export default async function ProviderInquiriesPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const provider = await ensureVerifiedProvider(session.user)
  if (!provider) redirect("/become-provider")

  const [inquiries, faqs] = await Promise.all([
    prisma.inquiry.findMany({
      where: { package: { providerId: provider.id } },
      include: {
        package: { select: { id: true, title: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.packageFaq.findMany({
      where: { providerId: provider.id },
      include: {
        package: { select: { title: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ])

  const serializedInquiries: SerializedProviderInquiry[] = inquiries.map((inq) => ({
    id: inq.id,
    referenceCode: inq.referenceCode,
    packageId: inq.packageId,
    packageTitle: inq.package?.title ?? null,
    packageSlug: inq.package?.slug ?? inq.packageSlug ?? null,
    type: inq.type,
    name: inq.name,
    phone: inq.phone ?? null,
    email: inq.email ?? null,
    travelers: inq.travelers ?? null,
    preferredMonth: inq.preferredMonth ?? null,
    message: inq.message ?? null,
    status: inq.status,
    providerNotes: inq.providerNotes ?? null,
    respondedAtIso: inq.respondedAt ? inq.respondedAt.toISOString() : null,
    createdAtIso: inq.createdAt.toISOString(),
  }))

  const serializedFaqs: SerializedPackageFaq[] = faqs.map((f) => ({
    id: f.id,
    packageId: f.packageId,
    packageSlug: f.package.slug,
    packageTitle: f.package.title,
    question: f.question,
    answer: f.answer ?? null,
    isPublished: f.isPublished,
    createdAtIso: f.createdAt.toISOString(),
  }))

  return (
    <ProviderInquiriesClient
      initialInquiries={serializedInquiries}
      initialFaqs={serializedFaqs}
      initialAvgResponseMinutes={provider.avgResponseMinutes ?? null}
    />
  )
}
