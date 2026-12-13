import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ensureVerifiedProvider } from "@/lib/providerAuth"
import ProviderBookingsClient, {
  SerializedProviderBooking,
} from "@/components/provider/ProviderBookingsClient"

export default async function ProviderBookingsPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/login")

  const provider = await ensureVerifiedProvider(session.user)
  if (!provider) redirect("/become-provider")

  const bookings = await prisma.booking.findMany({
    where: { package: { providerId: provider.id } },
    include: {
      package: { select: { title: true, images: true, destination: true } },
      user: { select: { name: true, email: true, phone: true, image: true } },
      availableDate: true,
      bookingTravelers: {
        select: {
          id: true,
          fullName: true,
          age: true,
          gender: true,
          idType: true,
          idNumber: true,
        },
        orderBy: { createdAt: "asc" },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  const serializedBookings: SerializedProviderBooking[] = bookings.map((b) => ({
    id: b.id,
    status: b.status,
    travelers: b.travelers,
    totalAmount: Number(b.totalAmount),
    paidAmount: Number(b.paidAmount),
    planType: b.planType,
    depositAmount: Number(b.depositAmount),
    balanceDue: Number(b.balanceDue),
    balanceDueDateIso: b.balanceDueDate ? b.balanceDueDate.toISOString() : null,
    gstAmount: Number(b.gstAmount),
    tcsAmount: Number(b.tcsAmount),
    notes: b.notes ?? null,
    startDateIso: b.availableDate.startDate.toISOString(),
    packageTitle: b.package.title,
    packageImage: b.package.images[0] ?? null,
    packageDestination: b.package.destination,
    travelerName: b.user.name,
    travelerEmail: b.user.email,
    travelerPhone: b.user.phone,
    travelerImage: b.user.image,
    bookingTravelers: b.bookingTravelers,
  }))

  return <ProviderBookingsClient bookings={serializedBookings} />
}
