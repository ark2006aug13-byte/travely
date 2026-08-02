import { NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { PackageCategory } from "@prisma/client"

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params

    const provider = await prisma.provider.findUnique({
      where: { userId: session.user.id },
    })

    if (!provider) {
      return NextResponse.json({ error: "Provider not found" }, { status: 404 })
    }

    // Verify package belongs to provider
    const existingPkg = await prisma.package.findFirst({
      where: { id, providerId: provider.id },
    })

    if (!existingPkg) {
      return NextResponse.json({ error: "Package not found" }, { status: 404 })
    }

    const body = await req.json()
    const {
      title, description, country, destination,
      category, durationDays, pricePerPerson,
      maxTravelers, inclusions, exclusions, images,
      itinerary
    } = body

    await prisma.$transaction(async (tx) => {
      // 1. Update main package details
      await tx.package.update({
        where: { id },
        data: {
          title,
          description,
          country,
          destination,
          category: category as PackageCategory,
          durationDays: parseInt(durationDays),
          pricePerPerson: parseFloat(pricePerPerson),
          maxTravelers: parseInt(maxTravelers),
          inclusions,
          exclusions,
          images,
        },
      })

      // 2. Delete existing itineraries for this package
      await tx.itinerary.deleteMany({
        where: { packageId: id },
      })

      // 3. Create new itineraries if provided
      if (itinerary && itinerary.length > 0) {
        await tx.itinerary.createMany({
          data: itinerary.map((day: any) => ({
            packageId: id,
            day: parseInt(day.day),
            title: day.title,
            description: day.description,
            meals: day.meals || [],
            activities: day.activities || [],
          })),
        })
      }
    })

    return NextResponse.json({ message: "Package updated successfully" })
  } catch (error) {
    console.error("Update package error:", error)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
