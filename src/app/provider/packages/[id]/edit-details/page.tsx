import { auth } from "@/auth"
import { redirect, notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import EditDetailsClient from "@/components/provider/EditDetailsClient"

export default async function EditDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const { id } = await params

  const provider = await prisma.provider.findUnique({
    where: { userId: session.user.id },
  })
  if (!provider) redirect("/become-provider")

  const pkg = await prisma.package.findFirst({
    where: { id, providerId: provider.id },
    include: {
      itinerary: {
        orderBy: { day: "asc" },
      },
    },
  })

  if (!pkg) notFound()

  // Serialize and prepare the package details for the client form
  const initialData = {
    id: pkg.id,
    title: pkg.title,
    description: pkg.description,
    country: pkg.country,
    destination: pkg.destination,
    category: pkg.category,
    durationDays: pkg.durationDays,
    pricePerPerson: Number(pkg.pricePerPerson),
    maxTravelers: pkg.maxTravelers,
    inclusions: pkg.inclusions.map((value) => ({ value })),
    exclusions: pkg.exclusions.map((value) => ({ value })),
    images: pkg.images.map((value) => ({ value })),
    itinerary: pkg.itinerary.map((day) => ({
      day: day.day,
      title: day.title,
      description: day.description,
      meals: day.meals.join(", "),
      activities: day.activities.join(", "),
    })),
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <EditDetailsClient initialData={initialData} />
    </div>
  )
}
