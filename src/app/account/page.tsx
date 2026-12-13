import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { fetchCommunityStories } from "@/lib/communityStories"
import AccountDashboardClient from "@/components/account/AccountDashboardClient"

export const metadata = {
  title: "My Account | Travelytrip",
  description: "Manage your bookings, saved trips, travel stories, and profile settings on Travelytrip.",
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const session = await auth()
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/account")
  }

  const { tab } = await searchParams
  const initialTab = tab || "bookings"

  // Fetch real-time bookings from database
  const [dbUser, bookings, allStoriesResult, providerRecord] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        image: true,
        role: true,
        createdAt: true,
        referralCode: true,
      },
    }),
    prisma.booking.findMany({
      where: { userId: session.user.id },
      include: {
        package: {
          select: {
            id: true,
            title: true,
            slug: true,
            images: true,
            destination: true,
            country: true,
            durationDays: true,
            pricePerPerson: true,
            category: true,
          },
        },
        availableDate: true,
        payments: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    fetchCommunityStories({ limit: 100 }),
    prisma.provider.findUnique({
      where: { userId: session.user.id },
      include: {
        packages: {
          where: { deletedAt: null },
          include: {
            bookings: {
              select: {
                totalAmount: true,
                status: true,
              },
            },
          },
        },
      },
    }),
  ])

  // Filter stories authored by this user strictly by userId
  const currentUserId = session.user.id.toLowerCase()
  const myStories = allStoriesResult.stories.filter((s) => {
    const sId = (s.userId || "").toLowerCase()
    return Boolean(sId) && sId === currentUserId
  })

  // Format bookings data
  const formattedBookings = bookings.map((b) => ({
    id: b.id,
    packageTitle: b.package.title,
    packageSlug: b.package.slug,
    destination: b.package.destination,
    country: b.package.country,
    durationDays: b.package.durationDays,
    imageUrl: b.package.images?.[0] || "https://images.unsplash.com/photo-1544735716-392fe2489ffa?w=800",
    travelDate: b.availableDate?.startDate
      ? new Date(b.availableDate.startDate).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "Upcoming",
    travelers: b.travelers,
    totalAmount: Number(b.totalAmount),
    paidAmount: Number(b.paidAmount),
    status: b.status,
    isPaid: b.paidAmount >= b.totalAmount,
    createdAt: b.createdAt.toISOString(),
  }))

  const providerEarnings =
    providerRecord?.packages.reduce((sum, pkg) => {
      return (
        sum +
        pkg.bookings
          .filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED")
          .reduce((bSum, b) => bSum + Number(b.totalAmount), 0)
      )
    }, 0) || 0

  const providerProfile = providerRecord
    ? {
        businessName: providerRecord.businessName,
        rating: Number(providerRecord.avgRating || 0),
        status: providerRecord.status,
        totalEarnings: providerEarnings,
        activeToursCount: providerRecord.packages.length,
      }
    : null

  return (
    <AccountDashboardClient
      user={{
        id: dbUser?.id || session.user.id,
        name: dbUser?.name || session.user.name || "Traveler",
        email: dbUser?.email || session.user.email || "",
        phone: dbUser?.phone || "",
        image:
          dbUser?.image ||
          session.user.image ||
          "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop",
        role: dbUser?.role || (session.user as { role?: string }).role || "USER",
        joinedDate: dbUser?.createdAt
          ? new Date(dbUser.createdAt).toLocaleDateString("en-IN", {
              month: "short",
              year: "numeric",
            })
          : "2026",
        referralCode: dbUser?.referralCode || "",
        providerProfile,
      }}
      initialTab={initialTab}
      bookings={formattedBookings}
      stories={myStories}
    />
  )
}
