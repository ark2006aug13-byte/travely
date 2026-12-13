import { PrismaClient, PackageCategory, ProviderStatus, Role } from "@prisma/client"
import bcrypt from "bcryptjs"
import { seedCoupons } from "./seed-coupons"

const prisma = new PrismaClient()

async function main() {
  console.log("🌱 Seeding Travely database...")

  // 1. Admin & Provider Users
  const hashedAdminPassword = await bcrypt.hash("Admin123!", 12)
  const adminUser = await prisma.user.upsert({
    where: { email: "admin@travely.com" },
    update: { role: Role.ADMIN },
    create: {
      name: "Travely Admin",
      email: "admin@travely.com",
      password: hashedAdminPassword,
      role: Role.ADMIN,
      referralCode: "ADM-0001",
    },
  })
  console.log(`✅ Admin user seeded: ${adminUser.email}`)

  const hashedPassword = await bcrypt.hash("Provider123", 12)

  const providerUser = await prisma.user.upsert({
    where: { email: "provider@travely.com" },
    update: {},
    create: {
      name: "Wanderlust Travels",
      email: "provider@travely.com",
      password: hashedPassword,
      role: Role.PROVIDER,
    },
  })

  const provider = await prisma.provider.upsert({
    where: { userId: providerUser.id },
    update: {},
    create: {
      userId: providerUser.id,
      businessName: "Wanderlust Travels",
      description: "Premium travel experiences across India and Southeast Asia since 2010.",
      phone: "+91 98765 43210",
      website: "https://wanderlust.com",
      status: ProviderStatus.VERIFIED,
    },
  })

  const providerUser2 = await prisma.user.upsert({
    where: { email: "himalayan@travely.com" },
    update: {},
    create: {
      name: "Himalayan Adventures",
      email: "himalayan@travely.com",
      password: hashedPassword,
      role: Role.PROVIDER,
    },
  })

  const provider2 = await prisma.provider.upsert({
    where: { userId: providerUser2.id },
    update: {},
    create: {
      userId: providerUser2.id,
      businessName: "Himalayan Adventures",
      description: "Specializing in trekking, camping, and adventure sports in the Himalayas.",
      phone: "+91 87654 32109",
      status: ProviderStatus.VERIFIED,
    },
  })

  // 2. Packages (original 10 + missing referenced slugs across frontend/AI/notifications)
  const packages = [
    {
      providerId: provider.id,
      title: "Kerala Backwaters & Beach Escape",
      slug: "kerala-backwaters-beach-escape",
      description:
        "Experience the serene backwaters of Kerala on a traditional houseboat, followed by relaxing days on pristine beaches. This package covers Alleppey, Kumarakom, and Varkala — three of Kerala's most stunning destinations. Wake up to the gentle sounds of water, enjoy authentic Kerala cuisine, and witness breathtaking sunsets over the Arabian Sea.",
      country: "India",
      destination: "Kerala",
      category: PackageCategory.BEACH,
      durationDays: 7,
      pricePerPerson: 24999,
      maxTravelers: 12,
      images: [
        "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800",
        "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?w=800",
        "https://images.unsplash.com/photo-1547636780-e41778614c28?w=800",
      ],
      inclusions: [
        "Houseboat stay (2 nights)",
        "Beach resort (4 nights)",
        "All meals",
        "Airport transfers",
        "Sightseeing tours",
        "Kathakali show",
      ],
      exclusions: ["Flights", "Personal expenses", "Travel insurance", "Alcoholic beverages"],
      avgRating: 4.8,
      totalReviews: 124,
    },
    {
      providerId: provider.id,
      title: "Rajasthan Royal Heritage Tour",
      slug: "rajasthan-royal-heritage-tour",
      description:
        "Step into the land of maharajas and experience the grandeur of Rajasthan. From the pink city of Jaipur to the blue city of Jodhpur and the golden city of Jaisalmer, this tour takes you through magnificent forts, opulent palaces, and vibrant bazaars. Ride camels at sunset in the Thar Desert and stay in heritage havelis.",
      country: "India",
      destination: "Rajasthan",
      category: PackageCategory.CULTURAL,
      durationDays: 10,
      pricePerPerson: 34999,
      maxTravelers: 16,
      images: [
        "https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800",
        "https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800",
        "https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800",
      ],
      inclusions: [
        "Heritage hotel stays",
        "All breakfasts",
        "AC transport",
        "Licensed guide",
        "Camel safari",
        "Folk dance show",
      ],
      exclusions: ["Flights", "Lunches & dinners", "Entry fees", "Tips"],
      avgRating: 4.7,
      totalReviews: 89,
    },
    {
      providerId: provider2.id,
      title: "Manali & Spiti Valley Adventure",
      slug: "manali-spiti-valley-adventure",
      description:
        "An epic road trip through some of the world's highest motorable roads. Journey from the lush green valleys of Manali to the stark, otherworldly landscapes of Spiti Valley. Cross high mountain passes, visit ancient Buddhist monasteries, and camp under skies full of stars. This is Himachal Pradesh at its most dramatic.",
      country: "India",
      destination: "Himachal Pradesh",
      category: PackageCategory.ADVENTURE,
      durationDays: 9,
      pricePerPerson: 28999,
      maxTravelers: 10,
      images: [
        "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800",
        "https://images.unsplash.com/photo-1580289143186-03f54224aad4?w=800",
        "https://images.unsplash.com/photo-1551632811-561732d1e306?w=800",
      ],
      inclusions: [
        "Hotel & camp stays",
        "All meals",
        "4x4 vehicle",
        "Experienced guide",
        "Camping equipment",
        "First aid kit",
      ],
      exclusions: ["Flights to Manali", "Travel insurance", "Personal gear", "Tips"],
      avgRating: 4.9,
      totalReviews: 67,
    },
    {
      providerId: provider2.id,
      title: "Kedarnath & Badrinath Yatra",
      slug: "kedarnath-badrinath-yatra",
      description:
        "Embark on a sacred pilgrimage to two of the most revered Hindu shrines in the Himalayas. Trek through breathtaking mountain scenery to the ancient Kedarnath temple and visit the holy Badrinath shrine on the banks of the Alaknanda river. A journey that nourishes both body and soul.",
      country: "India",
      destination: "Uttarakhand",
      category: PackageCategory.PILGRIMAGE,
      durationDays: 8,
      pricePerPerson: 19999,
      maxTravelers: 20,
      images: [
        "https://images.unsplash.com/photo-1585516482738-31b6f5073a27?w=800",
        "https://images.unsplash.com/photo-1582510003544-4d00b7f74220?w=800",
        "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800",
      ],
      inclusions: [
        "Accommodation",
        "All meals",
        "Helicopter tickets (optional)",
        "Pony arrangements",
        "Puja arrangements",
        "Local guide",
      ],
      exclusions: ["Train/flight to Haridwar", "Personal expenses", "Porter charges", "Medical expenses"],
      avgRating: 4.6,
      totalReviews: 203,
    },
    {
      providerId: provider.id,
      title: "Maldives Honeymoon Special",
      slug: "maldives-honeymoon-special",
      description:
        "The ultimate romantic getaway for newlyweds. Stay in a stunning overwater bungalow surrounded by crystal-clear turquoise waters. Enjoy private beach dinners, couples spa treatments, snorkeling in vibrant coral reefs, and watching the sun dip below the horizon from your private deck. Pure paradise, just for two.",
      country: "Maldives",
      destination: "North Malé Atoll",
      category: PackageCategory.HONEYMOON,
      durationDays: 6,
      pricePerPerson: 89999,
      maxTravelers: 2,
      images: [
        "https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=800",
        "https://images.unsplash.com/photo-1540202404-a2f29e66c3b5?w=800",
        "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800",
      ],
      inclusions: [
        "Overwater bungalow (5 nights)",
        "All meals (full board)",
        "Speedboat transfers",
        "Snorkeling equipment",
        "Couples spa (1 session)",
        "Sunset cruise",
        "Flower decoration",
      ],
      exclusions: ["International flights", "Visa fees", "Scuba diving", "Personal shopping", "Premium beverages"],
      avgRating: 4.9,
      totalReviews: 45,
    },
    {
      providerId: provider.id,
      title: "Bali Family Adventure",
      slug: "bali-family-adventure",
      description:
        "Create unforgettable family memories in the Island of Gods. This family-friendly itinerary balances cultural experiences, outdoor adventures, and relaxation. Visit ancient temples, take a white-water rafting trip, explore lush rice terraces, and enjoy Bali's famous nightlife (for the adults!) while kids enjoy the beach and pool.",
      country: "Indonesia",
      destination: "Bali",
      category: PackageCategory.FAMILY,
      durationDays: 8,
      pricePerPerson: 45999,
      maxTravelers: 15,
      images: [
        "https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800",
        "https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?w=800",
        "https://images.unsplash.com/photo-1555400038-63f5ba517a47?w=800",
      ],
      inclusions: [
        "Resort accommodation",
        "Daily breakfast",
        "Private car & driver",
        "Guided temple tours",
        "White water rafting",
        "Cooking class",
        "Airport transfers",
      ],
      exclusions: ["International flights", "Visa on arrival fee", "Lunches & dinners", "Travel insurance"],
      avgRating: 4.7,
      totalReviews: 78,
    },
    {
      providerId: provider2.id,
      title: "Jim Corbett Wildlife Safari",
      slug: "jim-corbett-wildlife-safari",
      description:
        "Venture into Jim Corbett National Park, India's oldest and most prestigious wildlife reserve, home to the majestic Bengal tiger. Experience thrilling jeep safaris through dense forests, spot elephants, leopards, and hundreds of bird species. Stay in a luxurious jungle resort and fall asleep to the sounds of the wild.",
      country: "India",
      destination: "Uttarakhand",
      category: PackageCategory.WILDLIFE,
      durationDays: 4,
      pricePerPerson: 15999,
      maxTravelers: 8,
      images: [
        "https://images.unsplash.com/photo-1549366021-9f761d450615?w=800",
        "https://images.unsplash.com/photo-1561731216-c3a4d99437d5?w=800",
        "https://images.unsplash.com/photo-1474511320723-9a56873867b5?w=800",
      ],
      inclusions: [
        "Jungle resort stay",
        "All meals",
        "3 jeep safaris",
        "Naturalist guide",
        "Park entry fees",
        "Elephant interaction",
      ],
      exclusions: ["Transport to Corbett", "Tips for guides", "Personal expenses", "Camera fees"],
      avgRating: 4.5,
      totalReviews: 156,
    },
    {
      providerId: provider.id,
      title: "Goa Beach & Party Package",
      slug: "goa-beach-party-package",
      description:
        "The classic Goa experience, done right. Soak up the sun on pristine North and South Goa beaches, explore Portuguese heritage in Old Goa, indulge in fresh seafood, and experience Goa's legendary nightlife. Whether you're looking to relax or party, this package has something for everyone.",
      country: "India",
      destination: "Goa",
      category: PackageCategory.BEACH,
      durationDays: 5,
      pricePerPerson: 12999,
      maxTravelers: 20,
      images: [
        "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800",
        "https://images.unsplash.com/photo-1587922546307-776227941871?w=800",
        "https://images.unsplash.com/photo-1582719471384-894fbb16e074?w=800",
      ],
      inclusions: [
        "Beach resort stay",
        "Daily breakfast",
        "North & South Goa sightseeing",
        "Old Goa tour",
        "Beach party entry",
        "Airport transfers",
      ],
      exclusions: ["Flights", "Lunches & dinners", "Water sports", "Personal expenses"],
      avgRating: 4.4,
      totalReviews: 312,
    },
    {
      providerId: provider2.id,
      title: "Ladakh Bike Expedition",
      slug: "ladakh-bike-expedition",
      description:
        "The ultimate bucket-list ride for motorcyclists. Conquer the world's highest motorable roads on this epic Ladakh bike expedition. Ride through Khardung La, Changla Pass, and the mystical Nubra Valley. Camp under star-filled skies, interact with local nomads, and experience the raw, untamed beauty of the Himalayas on two wheels.",
      country: "India",
      destination: "Ladakh",
      category: PackageCategory.ADVENTURE,
      durationDays: 12,
      pricePerPerson: 42999,
      maxTravelers: 8,
      images: [
        "https://images.unsplash.com/photo-1598524369660-c2f10fc5e4ec?w=800",
        "https://images.unsplash.com/photo-1509048191080-d2984bad6ae5?w=800",
        "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800",
      ],
      inclusions: [
        "Royal Enfield 350cc",
        "Fuel",
        "Accommodation",
        "All meals",
        "Mechanic support vehicle",
        "Permits",
        "Experienced ride leader",
      ],
      exclusions: ["Flights to Leh", "Riding gear (available for rent)", "Travel insurance", "Personal expenses"],
      avgRating: 4.9,
      totalReviews: 34,
    },
    {
      providerId: provider.id,
      title: "Singapore & Malaysia Budget Tour",
      slug: "singapore-malaysia-budget-tour",
      description:
        "Experience the best of two incredible Southeast Asian countries without breaking the bank. Marvel at Singapore's futuristic skyline and iconic Gardens by the Bay, then cross over to Malaysia to explore the vibrant streets of Kuala Lumpur, the colonial charm of Penang, and pristine island beaches.",
      country: "Singapore",
      destination: "Singapore & Malaysia",
      category: PackageCategory.BUDGET,
      durationDays: 9,
      pricePerPerson: 39999,
      maxTravelers: 18,
      images: [
        "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=800",
        "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=800",
        "https://images.unsplash.com/photo-1596422846543-75c6fc197f07?w=800",
      ],
      inclusions: [
        "Hotel stays",
        "Daily breakfast",
        "Singapore city tour",
        "Gardens by the Bay",
        "KL city tour",
        "Penang food tour",
        "All transfers",
      ],
      exclusions: ["International flights", "Visa fees", "Lunches & dinners", "Universal Studios entry"],
      avgRating: 4.6,
      totalReviews: 91,
    },
    // Referenced slugs across hero carousel, favourites, stories, AI planner & notifications
    {
      providerId: provider.id,
      title: "Swiss Alps Scenic Rail & Villages",
      slug: "swiss-alps-magic",
      description:
        "Journey across breathtaking alpine vistas on panoramic cogwheel trains, visiting Interlaken, Zermatt, Lucerne, and Lake Geneva. Ride the iconic Gornergrat Railway toward the Matterhorn and stay in curated boutique alpine chalets.",
      country: "Switzerland",
      destination: "Interlaken & Zermatt",
      category: PackageCategory.LUXURY,
      durationDays: 6,
      pricePerPerson: 89999,
      maxTravelers: 12,
      images: [
        "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1531366936337-775928d00c41?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80",
      ],
      inclusions: [
        "Swiss Travel Pass (6 days)",
        "Boutique alpine chalet stays",
        "Daily Swiss breakfast",
        "Gornergrat & Jungfraujoch excursions",
        "Zurich airport transfers",
      ],
      exclusions: ["International airfare", "Schengen visa fees", "Lunches & dinners", "Travel insurance"],
      avgRating: 4.9,
      totalReviews: 180,
    },
    {
      providerId: provider.id,
      title: "Bali Tropical Cascades & Rice Terraces",
      slug: "bali-tropical-paradise-7-days",
      description:
        "Explore sacred monkey forests, panoramic volcanic views, iconic Tegalalang rice terraces, Nusa Penida cliffs, and Seminyak sunset beach clubs in an unforgettable 7-day island escape.",
      country: "Indonesia",
      destination: "Ubud & Seminyak",
      category: PackageCategory.HONEYMOON,
      durationDays: 7,
      pricePerPerson: 34999,
      maxTravelers: 14,
      images: [
        "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1555400038-63f5ba517a47?auto=format&fit=crop&w=1000&q=80",
      ],
      inclusions: [
        "Private pool villa (Ubud) & beachfront resort",
        "Daily breakfast",
        "Nusa Penida day cruise",
        "Ubud waterfall & temple tour",
        "Private AC transfers",
      ],
      exclusions: ["International flights", "Visa on arrival", "Personal expenses", "Travel insurance"],
      avgRating: 4.8,
      totalReviews: 420,
    },
    {
      providerId: provider.id,
      title: "Maldives Overwater Lagoon Retreat",
      slug: "maldives-paradise-island-escape",
      description:
        "Pure tropical bliss in private overwater bungalows with lagoon-view decks, coral reef snorkeling, manta ray excursions, and romantic sunset cruises across Baa & North Malé Atolls.",
      country: "Maldives",
      destination: "North Malé Atoll",
      category: PackageCategory.HONEYMOON,
      durationDays: 5,
      pricePerPerson: 49999,
      maxTravelers: 10,
      images: [
        "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1573843981267-be1999ff37cd?auto=format&fit=crop&w=1000&q=80",
      ],
      inclusions: [
        "Overwater lagoon villa stay",
        "Half-board gourmet dining",
        "Speedboat airport transfers",
        "Guided coral reef snorkeling",
        "Sunset dolphin cruise",
      ],
      exclusions: ["International flights", "Scuba certification", "Alcoholic beverages"],
      avgRating: 4.9,
      totalReviews: 195,
    },
    {
      providerId: provider2.id,
      title: "Varanasi Ghats & Ganga Aarti Spiritual Odyssey",
      slug: "varanasi-ghats-ganga-aarti-spiritual",
      description:
        "Witness the mystical evening Maha Aarti at Dashashwamedh Ghat, explore ancient temples and Sarnath, and glide across the sacred Ganges on a private sunrise boat tour.",
      country: "India",
      destination: "Varanasi",
      category: PackageCategory.PILGRIMAGE,
      durationDays: 3,
      pricePerPerson: 6499,
      maxTravelers: 20,
      images: [
        "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1571536802807-30451e3955d8?auto=format&fit=crop&w=1000&q=80",
      ],
      inclusions: [
        "Heritage riverside hotel",
        "Daily breakfast",
        "Sunrise & sunset Ganga boat rides",
        "Kashi Vishwanath & Sarnath guided tour",
      ],
      exclusions: ["Trains/flights to Varanasi", "Lunches & dinners", "Tips"],
      avgRating: 4.9,
      totalReviews: 165,
    },
    {
      providerId: provider.id,
      title: "Neemrana Heritage Fort Palace Weekend",
      slug: "neemrana-heritage-palace-retreat",
      description:
        "Luxury weekend staycation in a 15th-century royal palace fortress featuring grand ramparts, hanging gardens, vintage car rides, and thrilling ziplining over the Aravalli hills.",
      country: "India",
      destination: "Neemrana",
      category: PackageCategory.CULTURAL,
      durationDays: 2,
      pricePerPerson: 5499,
      maxTravelers: 16,
      images: [
        "https://images.unsplash.com/photo-1590073844006-33379778ae09?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80",
      ],
      inclusions: [
        "Palace heritage suite",
        "Breakfast & royal cultural high tea",
        "Fort heritage walk",
        "Evening folk performance",
      ],
      exclusions: ["Transport from Delhi/Jaipur", "Ziplining ticket", "Personal expenses"],
      avgRating: 4.9,
      totalReviews: 180,
    },
    {
      providerId: provider2.id,
      title: "Mussoorie Queen of Hills Weekend Escape",
      slug: "mussoorie-cloud-end-forest-resort",
      description:
        "Misty pine forest cottage retreat overlooking the Doon Valley with scenic nature trails to Cloud's End, Lal Tibba sunrise walks, and Mall Road café hopping.",
      country: "India",
      destination: "Mussoorie",
      category: PackageCategory.ADVENTURE,
      durationDays: 2,
      pricePerPerson: 4999,
      maxTravelers: 16,
      images: [
        "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1000&q=80",
        "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1000&q=80",
      ],
      inclusions: [
        "Pine-view forest cottage",
        "Breakfast & bonfire dinner",
        "Guided Cloud's End forest trek",
        "Dehradun pickup & drop",
      ],
      exclusions: ["Travel to Dehradun", "Personal expenses", "Adventure park fees"],
      avgRating: 4.7,
      totalReviews: 112,
    },
  ]

  for (const pkg of packages) {
    const created = await prisma.package.upsert({
      where: { slug: pkg.slug },
      update: {}, // Preserve existing live records & CUIDs
      create: pkg,
    })

    const itineraryDays = Array.from({ length: Math.min(pkg.durationDays, 5) }, (_, i) => ({
      packageId: created.id,
      day: i + 1,
      title: getDayTitle(i + 1, pkg.destination),
      description: getDayDescription(i + 1, pkg.destination),
      meals: i === 0 ? ["Dinner"] : i === pkg.durationDays - 1 ? ["Breakfast"] : ["Breakfast", "Dinner"],
      activities: getDayActivities(i + 1, pkg.category),
    }))

    for (const day of itineraryDays) {
      await prisma.itinerary.upsert({
        where: { packageId_day: { packageId: day.packageId, day: day.day } },
        update: {},
        create: day,
      })
    }
  }

  // 3. Idempotent future AvailableDate seeding for ALL active packages in DB
  const now = new Date()
  const activePackages = await prisma.package.findMany({
    where: { isActive: true, deletedAt: null },
    select: { id: true, slug: true, durationDays: true, maxTravelers: true },
  })

  const dateWindows = [
    { offset: 15, spots: 14 },
    { offset: 30, spots: 18 },
    { offset: 45, spots: 12 },
    { offset: 60, spots: 16 },
    { offset: 90, spots: 20 },
  ]

  let createdDatesCount = 0
  for (const activePkg of activePackages) {
    const existingUpcoming = await prisma.availableDate.findMany({
      where: {
        packageId: activePkg.id,
        startDate: { gt: now },
        isAvailable: true,
      },
      select: { startDate: true },
    })

    for (const { offset, spots } of dateWindows) {
      const targetStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + offset, 9, 0, 0, 0))
      const alreadyExistsNearTarget = existingUpcoming.some(
        (d) => Math.abs(d.startDate.getTime() - targetStart.getTime()) < 12 * 60 * 60 * 1000
      )

      if (!alreadyExistsNearTarget) {
        const targetEnd = new Date(targetStart)
        targetEnd.setUTCDate(targetEnd.getUTCDate() + activePkg.durationDays)

        await prisma.availableDate.create({
          data: {
            packageId: activePkg.id,
            startDate: targetStart,
            endDate: targetEnd,
            spotsLeft: Math.min(spots, Math.max(1, activePkg.maxTravelers)),
            isAvailable: true,
          },
        })
        createdDatesCount++
      }
    }
  }
  console.log(`✅ Active packages verified: ${activePackages.length} (added ${createdDatesCount} upcoming departure dates)`)

  // 4. Community Travelers & Initial Stories (idempotent by email / slug)
  const communityAuthors = [
    {
      email: "aryan.community@travely.com",
      name: "Aryan Raj",
      image: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&h=120&fit=crop",
      bio: "Himalayan trekker, whitewater rafter & landscape photographer. 8 Indian states explored.",
    },
    {
      email: "elena.community@travely.com",
      name: "Elena Rostova",
      image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&h=120&fit=crop",
      bio: "Alpine Guide & Certified Mountaineer. Based in Zermatt, Switzerland.",
    },
    {
      email: "priya.community@travely.com",
      name: "Priya & Rohan",
      image: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&h=120&fit=crop",
      bio: "Couple wanderlusts discovering India's tranquil coasts, homestays, and tea estates.",
    },
    {
      email: "marcus.community@travely.com",
      name: "Marcus Vance",
      image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&h=120&fit=crop",
      bio: "Backpacker & Southeast Asia Explorer. Searching for hidden waterfalls & street food.",
    },
    {
      email: "sophia.community@travely.com",
      name: "Sophia Martinez",
      image: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&h=120&fit=crop",
      bio: "Ocean lover & marine conservationist. Island hopping through turquoise lagoons.",
    },
  ]

  const authorMap: Record<string, string> = {}
  for (const author of communityAuthors) {
    const user = await prisma.user.upsert({
      where: { email: author.email },
      update: {
        name: author.name,
        image: author.image,
        bio: author.bio,
      },
      create: {
        name: author.name,
        email: author.email,
        image: author.image,
        bio: author.bio,
        role: Role.USER,
      },
    })
    authorMap[author.email] = user.id
  }

  const packageIdBySlug = new Map<string, string>()
  const allPackagesForStories = await prisma.package.findMany({
    select: { id: true, slug: true },
  })
  for (const p of allPackagesForStories) {
    packageIdBySlug.set(p.slug, p.id)
  }

  const initialStories = [
    {
      slug: "rishikesh-cliff-jump-the-wall",
      title: "Cliff Jumping & Grade IV Rapids on the Holy Ganga",
      excerpt: "Tackled the Grade IV 'The Wall' rapid on the holy Ganga river and camped under Himalayan stars.",
      content:
        "Tackled the Grade IV 'The Wall' rapid on the holy Ganga river! Cliff jumping from 30ft into glacial turquoise water was terrifying yet deeply liberating. Camped at night under millions of stars with bonfires and Garhwali songs. Rishikesh never fails to reset the soul.",
      coverImage: "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1200&q=80",
      images: [
        "https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&w=1200&q=80",
      ],
      location: "Rishikesh, Uttarakhand",
      tags: ["Rishikesh", "RiverRafting", "Uttarakhand", "Adventure"],
      aspectRatio: "4:5",
      budget: "₹7,999 (3D/2N)",
      localTip: "Book the 7 AM morning rafting batch for calmer waters and stunning mountain mist over the rapids.",
      userBadge: "Verified Traveler",
      likesCount: 342,
      savedCount: 94,
      authorEmail: "aryan.community@travely.com",
      packageSlug: "rishkesh-wandrers-1780508054425",
      initialComments: [
        {
          authorEmail: "elena.community@travely.com",
          text: "The Wall rapid is no joke! Incredible courage on that cliff jump! 🌊",
        },
        {
          authorEmail: "marcus.community@travely.com",
          text: "Rishikesh sunsets near Laxman Jhula are pure magic. Added to bucket list!",
        },
      ],
    },
    {
      slug: "swiss-alps-matterhorn-sunrise",
      title: "Sunrise Over Matterhorn Reflection Lake at 2,757m",
      excerpt: "Took the Gornergrat cogwheel train before dawn with hot Swiss cocoa overlooking the Matterhorn.",
      content:
        "Sunrise over the Matterhorn reflection lake (Riffelsee) at 2,757m altitude. Took the Gornergrat cogwheel train up before dawn with hot Swiss cocoa in hand. The crisp alpine breeze and golden peaks will stay with me forever. Highly recommend booking the early morning mountain pass!",
      coverImage: "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1200&q=80",
      images: [
        "https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=1200&q=80",
      ],
      location: "Zermatt, Swiss Alps",
      tags: ["SwissAlps", "Matterhorn", "Zermatt", "Hiking"],
      aspectRatio: "4:5",
      budget: "₹1,20,000 (6D/5N Rail Pass)",
      localTip: "Board the Gornergrat cogwheel train on the right-hand side for the unobstructed panoramic Matterhorn view.",
      userBadge: "Local Guide",
      likesCount: 681,
      savedCount: 215,
      authorEmail: "elena.community@travely.com",
      packageSlug: "swiss-alps-magic",
      initialComments: [
        {
          authorEmail: "aryan.community@travely.com",
          text: "That morning alpine reflection in Riffelsee is breathtaking, Elena! 🏔️",
        },
        {
          authorEmail: "sophia.community@travely.com",
          text: "Switzerland on a cogwheel train is the ultimate travel dream.",
        },
      ],
    },
    {
      slug: "kerala-backwaters-houseboat-munnar",
      title: "Gliding Through Alleppey Canals & Munnar Tea Trails",
      excerpt: "Fresh Karimeen Pollichathu aboard a traditional wooden Kettuvallam and misty cardamom hills.",
      content:
        "Cruising through palm-fringed canals in a traditional wooden Kettuvallam while the chef prepared fresh Karimeen Pollichathu right on board. Then drove up through misty cardamom hills into Munnar. God's Own Country is pure therapy for the tired city mind.",
      coverImage: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=80",
      images: [
        "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1593693411515-c20261bcad6e?auto=format&fit=crop&w=1200&q=80",
      ],
      location: "Alleppey & Munnar, Kerala",
      tags: ["KeralaBackwaters", "Munnar", "Houseboat", "IncredibleIndia"],
      aspectRatio: "4:5",
      budget: "₹18,999 (5D/4N Cruise & Stays)",
      localTip: "Ask the houseboat captain to moor near Kumarakom bird sanctuary at dawn to catch migratory kingfishers.",
      userBadge: "Verified Traveler",
      likesCount: 429,
      savedCount: 147,
      authorEmail: "priya.community@travely.com",
      packageSlug: "kerala-backwaters-beach-escape",
      initialComments: [
        {
          authorEmail: "elena.community@travely.com",
          text: "Alleppey backwaters look so peaceful! How was the food on the houseboat?",
        },
      ],
    },
    {
      slug: "bali-ubud-tegalalang-sunrise",
      title: "5:30 AM Golden Mist Over Tegalalang Rice Terraces",
      excerpt: "Walking emerald rice terraces in Ubud before the crowds arrive, followed by cliffside dragonfruit bowls.",
      content:
        "Woke up at 5:30 AM to walk the Tegalalang rice terraces before the tourist buses arrived. The emerald mist rising through towering coconut palms was surreal. Had a fresh dragonfruit bowl at a cliff cafe overlooking the valley. Bali magic is very real!",
      coverImage: "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80",
      images: [
        "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?auto=format&fit=crop&w=1200&q=80",
      ],
      location: "Ubud, Bali, Indonesia",
      tags: ["Bali", "Ubud", "RiceTerraces", "TropicalVibes"],
      aspectRatio: "4:5",
      budget: "₹34,200 (7D/6N Villas & Scooter)",
      localTip: "Visit Tegalalang before 7:30 AM to enter peacefully without crowds and capture golden hour rays through the palms.",
      userBadge: "Local Guide",
      likesCount: 512,
      savedCount: 183,
      authorEmail: "marcus.community@travely.com",
      packageSlug: "bali-tropical-paradise-7-days",
      initialComments: [
        {
          authorEmail: "aryan.community@travely.com",
          text: "Ubud rice terraces at dawn are unmatched! Love the photography Marcus.",
        },
      ],
    },
    {
      slug: "maldives-baa-atoll-lagoon-villas",
      title: "Overwater Lagoon Mornings & Manta Rays in Baa Atoll",
      excerpt: "Stepping straight from our overwater villa into crystal turquoise lagoons with reef sharks and manta rays.",
      content:
        "Stepping directly from our overwater villa into a crystal turquoise lagoon filled with baby reef sharks and manta rays. Unmatched sunset dinners under thatched pavilions with warm ocean breezes. Truly bucket-list paradise.",
      coverImage: "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=80",
      images: [
        "https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&w=1200&q=80",
        "https://images.unsplash.com/photo-1573843981267-be1999ff37cd?auto=format&fit=crop&w=1200&q=80",
      ],
      location: "Baa Atoll, Maldives",
      tags: ["Maldives", "OverwaterVilla", "OceanLover", "Honeymoon"],
      aspectRatio: "4:5",
      budget: "₹82,000 (5D/4N Lagoon Villa)",
      localTip: "Snorkel around the house reef drop-off at 4 PM when baby reef sharks and eagle rays feed near the jetty.",
      userBadge: "Verified Traveler",
      likesCount: 894,
      savedCount: 310,
      authorEmail: "sophia.community@travely.com",
      packageSlug: "maldives-paradise-island-escape",
      initialComments: [
        {
          authorEmail: "priya.community@travely.com",
          text: "Turquoise lagoon paradise! Did you get to swim with the manta rays? 🐠",
        },
      ],
    },
  ]

  for (const s of initialStories) {
    const authorId = authorMap[s.authorEmail]
    const packageId = packageIdBySlug.get(s.packageSlug) ?? null
    const mediaJson = s.images.map((url) => ({ type: "image", url }))

    const story = await prisma.story.upsert({
      where: { slug: s.slug },
      update: {},
      create: {
        authorId,
        packageId,
        title: s.title,
        slug: s.slug,
        coverImage: s.coverImage,
        excerpt: s.excerpt,
        content: s.content,
        images: s.images,
        media: mediaJson,
        location: s.location,
        tags: s.tags,
        aspectRatio: s.aspectRatio,
        budget: s.budget,
        localTip: s.localTip,
        userBadge: s.userBadge,
        isActive: true,
        likesCount: s.likesCount,
        savedCount: s.savedCount,
        commentsCount: s.initialComments.length,
      },
    })

    const existingComments = await prisma.storyComment.count({
      where: { storyId: story.id },
    })

    if (existingComments === 0 && s.initialComments.length > 0) {
      for (const c of s.initialComments) {
        const commenterId = authorMap[c.authorEmail]
        if (commenterId) {
          await prisma.storyComment.create({
            data: {
              storyId: story.id,
              userId: commenterId,
              text: c.text,
            },
          })
        }
      }
    }
  }
  console.log("✅ Community stories and initial comments seeded!")

  // 5. Sample Published Package FAQs & Provider Rating Sync (strictly idempotent)
  const spitiPackage = await prisma.package.findUnique({
    where: { slug: "manali-spiti-valley-adventure" },
    select: { id: true, providerId: true },
  })

  if (spitiPackage) {
    const existingFaqCount = await prisma.packageFaq.count({
      where: { packageId: spitiPackage.id },
    })

    if (existingFaqCount === 0) {
      await prisma.packageFaq.createMany({
        data: [
          {
            packageId: spitiPackage.id,
            providerId: spitiPackage.providerId,
            question: "What is the best time of year for the Manali & Spiti Valley road trip?",
            answer:
              "Mid-May to early October is ideal when Kunzum Pass and Rohtang/Atal Tunnel routes are open and weather stays clear for high-altitude sightseeing.",
            isPublished: true,
          },
          {
            packageId: spitiPackage.id,
            providerId: spitiPackage.providerId,
            question: "Are Inner Line Permits and oxygen cylinders included in the expedition?",
            answer:
              "Yes, our 4x4 expedition vehicles carry portable medical oxygen cylinders and first-aid kits, and our ground team handles all required Rohtang/Spiti transit permits.",
            isPublished: true,
          },
          {
            packageId: spitiPackage.id,
            providerId: spitiPackage.providerId,
            question: "Is prior high-altitude trekking experience required for this itinerary?",
            answer:
              "No prior trekking experience is required. The itinerary follows a gradual acclimatization schedule from Manali through Kaza, Langza, and Chandratal.",
            isPublished: true,
          },
        ],
      })
      console.log("✅ Seeded 3 published sample FAQs for manali-spiti-valley-adventure")
    }
  }

  const providersForRatingSync = await prisma.provider.findMany({
    select: {
      id: true,
      avgRating: true,
      totalReviews: true,
      packages: {
        where: { isActive: true, deletedAt: null },
        select: { avgRating: true, totalReviews: true },
      },
    },
  })

  let syncedProvidersCount = 0
  for (const prov of providersForRatingSync) {
    if (prov.totalReviews === 0 && Number(prov.avgRating) === 0) {
      const directReviews = await prisma.review.findMany({
        where: { providerId: prov.id },
        select: { rating: true, providerRating: true },
      })

      let nextAvg = 0
      let nextTotal = 0

      if (directReviews.length > 0) {
        const sum = directReviews.reduce((acc, r) => acc + (r.providerRating ?? r.rating), 0)
        nextTotal = directReviews.length
        nextAvg = Number((sum / nextTotal).toFixed(2))
      } else {
        const pkgTotalReviews = prov.packages.reduce((acc, pkg) => acc + pkg.totalReviews, 0)
        if (pkgTotalReviews > 0) {
          const weightedSum = prov.packages.reduce(
            (acc, pkg) => acc + Number(pkg.avgRating) * pkg.totalReviews,
            0
          )
          nextTotal = pkgTotalReviews
          nextAvg = Number((weightedSum / pkgTotalReviews).toFixed(2))
        }
      }

      if (nextTotal > 0 || nextAvg > 0) {
        await prisma.provider.update({
          where: { id: prov.id },
          data: {
            avgRating: nextAvg,
            totalReviews: nextTotal,
          },
        })
        syncedProvidersCount++
      }
    }
  }
  console.log(`✅ Provider ratings verified (synced ${syncedProvidersCount} providers from existing reviews/packages)`)

  // 6. Coupons, Bank Offers & System Settings
  await seedCoupons(prisma)

  console.log("🎉 Travely database seeding complete!")
}

function getDayTitle(day: number, destination: string): string {
  const titles: Record<number, string> = {
    1: `Arrival in ${destination}`,
    2: `Exploring ${destination}`,
    3: "Hidden Gems & Local Culture",
    4: "Adventure & Experiences",
    5: `Farewell to ${destination}`,
  }
  return titles[day] ?? `Day ${day} in ${destination}`
}

function getDayDescription(day: number, destination: string): string {
  const descriptions: Record<number, string> = {
    1: `Arrive at your destination and check into your accommodation. Meet your guide, freshen up, and enjoy a welcome dinner featuring local cuisine. Take an evening stroll to get your first taste of ${destination}.`,
    2: `After breakfast, begin your exploration of the main highlights. Visit iconic landmarks, interact with locals, and immerse yourself in the culture. Afternoon free for shopping or relaxation.`,
    3: `Venture off the beaten path today. Discover hidden gems that most tourists miss. Enjoy a home-cooked local meal and participate in a cultural activity or workshop.`,
    4: `Today is all about experiences. Depending on your package, enjoy an adventure activity, a scenic excursion, or a curated cultural performance. This is the highlight of the trip!`,
    5: `Enjoy a leisurely final breakfast and check out of your accommodation. Last-minute shopping or sightseeing before transfers to the airport/station. Farewell!`,
  }
  return descriptions[day] ?? `A wonderful day exploring the beauty and culture of ${destination}.`
}

function getDayActivities(day: number, category: PackageCategory): string[] {
  const activityMap: Record<PackageCategory, string[][]> = {
    BEACH: [
      ["Airport transfer", "Hotel check-in", "Beach walk"],
      ["Beach activities", "Water sports", "Sunset viewing"],
      ["Boat trip", "Snorkeling", "Local seafood lunch"],
      ["Free beach day", "Spa session"],
      ["Checkout", "Departure transfer"],
    ],
    ADVENTURE: [
      ["Base camp arrival", "Gear check", "Briefing"],
      ["Trail hike", "Scenic viewpoints", "Camp setup"],
      ["Summit attempt", "Mountain views", "Celebration dinner"],
      ["Rest day", "Local village visit"],
      ["Descent", "Certificate ceremony", "Departure"],
    ],
    CULTURAL: [
      ["City orientation tour", "Hotel check-in"],
      ["Museum visits", "Heritage walk", "Local market"],
      ["Temple tour", "Cultural show", "Cooking class"],
      ["Day trip to nearby attraction"],
      ["Shopping", "Departure"],
    ],
    HONEYMOON: [
      ["Airport pickup", "Resort check-in", "Romantic dinner"],
      ["Couples spa", "Beach walk", "Candlelight dinner"],
      ["Excursion", "Sunset cruise"],
      ["Free day", "In-room dining"],
      ["Checkout", "Transfer"],
    ],
    FAMILY: [
      ["Arrival", "Hotel", "Welcome dinner"],
      ["Theme park / Family activity"],
      ["Cultural sightseeing", "Kids activities"],
      ["Adventure activity", "Pool time"],
      ["Checkout", "Departure"],
    ],
    WILDLIFE: [
      ["Resort check-in", "Evening nature walk"],
      ["Early morning safari", "Afternoon safari"],
      ["Full day safari", "Naturalist talk"],
      ["Checkout", "Departure"],
    ],
    PILGRIMAGE: [
      ["Arrival", "Puja", "Aarti"],
      ["Temple darshan", "Guided prayers"],
      ["Trek / Yatra"],
      ["Sacred river bath", "Blessings"],
      ["Return journey"],
    ],
    LUXURY: [
      ["Private transfer", "Suite check-in", "Champagne welcome"],
      ["Private guided tour", "Fine dining"],
      ["Exclusive experience", "Spa"],
      ["Leisure day", "Premium dinner"],
      ["Checkout"],
    ],
    BUDGET: [
      ["Group transfer", "Hostel/budget hotel"],
      ["City walking tour", "Street food"],
      ["Day trip", "Local transport"],
      ["Free exploration day"],
      ["Checkout", "Departure"],
    ],
    GROUP: [
      ["Group arrival", "Introductions", "Orientation"],
      ["Group sightseeing"],
      ["Group activity", "Team bonding"],
      ["Free time", "Group dinner"],
      ["Farewell", "Departure"],
    ],
  }
  return activityMap[category]?.[day - 1] ?? ["Sightseeing", "Local experiences", "Leisure time"]
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
