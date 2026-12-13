export const POSITIVE_TRUST_LINE =
  "✅ Reserve your slot @ ₹999 • Zero Hidden Charges • Free Cancellation"

export const FALLBACK_CONCIERGE_IMAGE =
  "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=800&q=80"

export interface StarterPromptCard {
  id: string
  prompt: string
  emoji: string
  title: string
  vibe: string
  tag: string
  destinationKey: string
}

export interface ConciergePackageRecommendation {
  id: string
  title: string
  slug: string
  location: string
  compactLocation: string
  destinationKey: string
  durationLabel: string
  durationDays: number
  pricePerPerson: number
  lockPrice: number
  avgRating: number
  imageUrl: string
  url: string
  isCustomPlan?: boolean
}

export interface ConciergeStructuredPlan {
  destinationKey: string
  destinationName: string
  intro: string
  budgetBadge: string
  bullets: string[]
  trustNote: string
  packageCard: ConciergePackageRecommendation
  modifierChips: string[]
  appliedModifiers?: string[]
  diffPills?: string[]
  priceDeltaText?: string
  selectedDateWindow?: string
  targetBudget?: number
  basePricePerPerson?: number
}

export interface ConciergeMessage {
  id: string
  role: "user" | "assistant"
  content: string
  plan?: ConciergeStructuredPlan
  typingLabel?: string
}

export interface ConciergeContext {
  destinationKey?: string
  currentPlan?: ConciergeStructuredPlan
  modifiersApplied?: string[]
}

export interface ConciergeResponse {
  plan: ConciergeStructuredPlan
  typingLabel: string
  isRefinement: boolean
}

export const STARTER_PROMPT_CARDS: StarterPromptCard[] = [
  {
    id: "starter-goa",
    prompt: "🏖️ 3 Days in Goa under ₹12k",
    emoji: "🏖️",
    title: "3 Days in Goa under ₹12k",
    vibe: "Beach & Sunset",
    tag: "Under ₹12k",
    destinationKey: "goa",
  },
  {
    id: "starter-rishikesh",
    prompt: "⛰️ Weekend Rishikesh rafting",
    emoji: "⛰️",
    title: "Weekend Rishikesh rafting",
    vibe: "Adventure & Ganga",
    tag: "Weekend",
    destinationKey: "rishikesh",
  },
  {
    id: "starter-kashmir",
    prompt: "❄️ 5 Days Kashmir with parents",
    emoji: "❄️",
    title: "5 Days Kashmir with parents",
    vibe: "Family & Scenic",
    tag: "Senior-Friendly",
    destinationKey: "kashmir",
  },
  {
    id: "starter-bali",
    prompt: "💍 Honeymoon in Bali",
    emoji: "💍",
    title: "Honeymoon in Bali",
    vibe: "Villas & Romance",
    tag: "Couple Special",
    destinationKey: "bali",
  },
]

export const PREFETCH_PACKAGE_URLS: readonly string[] = [
  "/packages/goa-beach-party-package",
  "/packages/rishkesh-wandrers-1780508054425",
  "/packages/bali-family-adventure",
  "/packages/himalayas-wandrers-1781466543760",
  "/packages/manali-spiti-valley-adventure",
  "/packages/kerala-backwaters-beach-escape",
  "/packages/maldives-honeymoon-special",
  "/packages/rajasthan-royal-heritage-tour",
]

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString("en-IN")}`
}

export function createConciergeMessageId(prefix = "msg"): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

type TravelVibe = "senior-friendly" | "family" | "couple" | "adventure" | "solo" | "relax" | "curated"

interface CuratedDestinationSpec {
  id: string
  destinationKey: string
  destinationName: string
  keywords: string[]
  isInternational?: boolean
  intro: string
  defaultBudgetBadge: string
  bullets: [string, string, string]
  modifierChips: string[]
  packageCard: ConciergePackageRecommendation
}

const u = (photoId: string, query = "w=800&q=80") =>
  `https://images.unsplash.com/photo-${photoId}?${query}`

function defineSpec(cfg: {
  id: string
  key: string
  name: string
  keywords: string[]
  intl?: boolean
  intro: string
  badge: string
  bullets: [string, string, string]
  chips: string[]
  title: string
  slug: string
  location: string
  compact?: string
  days: number
  price: number
  rating: number
  imageUrl: string
  isCustom?: boolean
  url?: string
}): CuratedDestinationSpec {
  return {
    id: cfg.id,
    destinationKey: cfg.key,
    destinationName: cfg.name,
    keywords: cfg.keywords,
    isInternational: cfg.intl,
    intro: cfg.intro,
    defaultBudgetBadge: cfg.badge,
    bullets: cfg.bullets,
    modifierChips: cfg.chips,
    packageCard: {
      id: cfg.id,
      title: cfg.title,
      slug: cfg.slug,
      location: cfg.location,
      compactLocation: cfg.compact ?? cfg.name,
      destinationKey: cfg.key,
      durationLabel: `${cfg.days}D/${Math.max(1, cfg.days - 1)}N`,
      durationDays: cfg.days,
      pricePerPerson: cfg.price,
      lockPrice: 999,
      avgRating: cfg.rating,
      imageUrl: cfg.imageUrl,
      url: cfg.url ?? `/packages/${cfg.slug}`,
      isCustomPlan: Boolean(cfg.isCustom),
    },
  }
}

const CURATED_SPECS: Record<string, CuratedDestinationSpec> = {
  goa: defineSpec({
    id: "cmpr9lk2c004t10y10agdej8m",
    key: "goa",
    name: "Goa",
    keywords: ["goa", "baga", "calangute", "anjuna", "panaji", "vagator"],
    intro: "Here's your budget-optimized 3-day Goa coastal escape:",
    badge: "✅ Fits under ₹12,000 budget",
    bullets: [
      "Day 1: Calangute & Baga Beach + Sunset Mandovi Cruise",
      "Day 2: Fort Aguada, Dolphin Watch & Anjuna Cafes",
      "Day 3: Old Goa Heritage Walk & Airport/Station Drop",
    ],
    chips: ["✈️ Add Flights", "🏨 4-Star Beach Resort", "💑 Couple Special", "📅 Pick Dates"],
    title: "Goa Beach & Sunset Escape",
    slug: "goa-beach-party-package",
    location: "North & South Goa",
    days: 3,
    price: 9999,
    rating: 4.8,
    imageUrl: u("1512343879784-a960bf40e7f2"),
  }),
  rishikesh: defineSpec({
    id: "cmpycivfk0001lk0y1yake5bz",
    key: "rishikesh",
    name: "Rishikesh",
    keywords: ["rishikesh", "rishkesh", "rafting", "shivpuri", "ganga", "tapovan"],
    intro: "Here's your action-packed weekend Rishikesh rafting & camp plan:",
    badge: "✅ Fits under ₹10,000 budget",
    bullets: [
      "Day 1: Riverside Camp Check-in, Bonfire & Triveni Ghat Aarti",
      "Day 2: 16km Ganga White-Water Rafting & Cliff Jump",
      "Day 3: Laxman Jhula Riverside Cafes & Leisure Departure",
    ],
    chips: ["🚌 Add Delhi Transfers", "⛺ Luxury AC Camp", "🧗 Add Bungee Jump", "📅 Pick Dates"],
    title: "Rishikesh Wanderers & Rafting Camp",
    slug: "rishkesh-wandrers-1780508054425",
    location: "Shivpuri & Tapovan, Rishikesh",
    days: 3,
    price: 8000,
    rating: 4.9,
    imageUrl: u("1544735716-392fe2489ffa", "auto=format&fit=crop&w=1000&q=80"),
  }),
  kashmir: defineSpec({
    id: "cmqe76mj900012kkmdc27i47b",
    key: "kashmir",
    name: "Kashmir",
    keywords: ["kashmir", "srinagar", "gulmarg", "pahalgam", "dal lake"],
    intro: "Here's your relaxed, senior-friendly 5-day Kashmir family itinerary:",
    badge: "✅ Comfort Cab • Heated Stays Included",
    bullets: [
      "Days 1–2: Dal Lake Shikara Sunset & Mughal Gardens",
      "Days 3–4: Gulmarg Gondola Ride & Heated Valley Resort",
      "Day 5: Pahalgam Lidder Valley Stroll & VIP Airport Drop",
    ],
    chips: ["✈️ Add Flights", "🚗 Private Innova Cab", "🩺 Senior-Friendly Pace", "📅 Pick Dates"],
    title: "Kashmir Dal Lake & Gulmarg Retreat",
    slug: "kashmir-family-retreat",
    location: "Srinagar, Gulmarg & Pahalgam",
    days: 5,
    price: 21999,
    rating: 4.9,
    imageUrl: u("1595815771614-ade9d652a65d", "auto=format&fit=crop&w=800&q=80"),
    isCustom: true,
    url: "/packages?search=Kashmir",
  }),
  bali: defineSpec({
    id: "cmpr9lh9z003j10y1xiehuu7d",
    key: "bali",
    name: "Bali",
    keywords: ["bali", "ubud", "seminyak", "uluwatu", "nusa penida"],
    intl: true,
    intro: "Here's your romantic Bali villa & tropical island honeymoon plan:",
    badge: "✅ Private Pool Villa • Breakfast Included",
    bullets: [
      "Days 1–2: Ubud Private Pool Villa, Tegalalang & Jungle Swing",
      "Days 3–4: Nusa Penida Island Hop & Uluwatu Cliff Sunset",
      "Days 5–6: Seminyak Beach Club, Couples Spa & Airport Drop",
    ],
    chips: ["✈️ Add Flights", "🕯️ Candlelight Dinner", "💆 Couples Balinese Spa", "📅 Pick Dates"],
    title: "Bali Honeymoon & Private Pool Villa",
    slug: "bali-family-adventure",
    location: "Ubud & Seminyak, Bali",
    days: 6,
    price: 34999,
    rating: 4.8,
    imageUrl: u("1537996194471-e657df975ab4"),
  }),
  "himachal-budget": defineSpec({
    id: "cmqe76mj900012kkmdc27i47b",
    key: "himachal",
    name: "Himachal",
    keywords: [],
    intro: "Here's your value-packed 5-day Himalayan mountain escape:",
    badge: "✅ Fits under ₹22,000 budget",
    bullets: [
      "Days 1–2: Manali Mall Road, Hadimba Temple & Old Manali Cafes",
      "Days 3–4: Solang Valley Snow Trails, Atal Tunnel & Sissu",
      "Day 5: Kullu River Rafting & Volvo/Drop Transfer",
    ],
    chips: ["🚌 Add Delhi Volvo", "🏨 Boutique Mountain Stay", "🪂 Solang Paragliding", "📅 Pick Dates"],
    title: "Himalaya Wanderers Circuit",
    slug: "himalayas-wandrers-1781466543760",
    location: "Manali, Solang & Kasol",
    days: 5,
    price: 20000,
    rating: 4.8,
    imageUrl: u("1626621341517-bbf3d9990a23"),
  }),
  "manali-spiti": defineSpec({
    id: "cmpr9ld0r001j10y1nztlck2u",
    key: "himachal",
    name: "Manali & Spiti",
    keywords: [],
    intro: "Here's your epic high-altitude Manali & Spiti Valley expedition:",
    badge: "✅ 4x4 Expedition Cab & Stays Included",
    bullets: [
      "Days 1–3: Manali Acclimatization, Atal Tunnel & Kunzum Pass",
      "Days 4–6: Key Monastery, Hikkim, Langza & Chandratal Stargazing",
      "Days 7–9: Pin Valley Scenic Drive & Return via Rohtang",
    ],
    chips: ["🚌 Add Delhi Volvo", "🏨 Boutique Mountain Stay", "📸 Milky Way Camp Upgrade", "📅 Pick Dates"],
    title: "Manali & Spiti Valley Adventure",
    slug: "manali-spiti-valley-adventure",
    location: "Manali & Spiti, Himachal Pradesh",
    days: 9,
    price: 28999,
    rating: 4.9,
    imageUrl: u("1626621341517-bbf3d9990a23"),
  }),
  kerala: defineSpec({
    id: "cmpr9l9u2000710y1tatgnl7q",
    key: "kerala",
    name: "Kerala",
    keywords: ["kerala", "munnar", "alleppey", "backwater", "varkala", "kochi"],
    intro: "Here's your emerald backwaters & misty tea hills Kerala escape:",
    badge: "✅ Houseboat + Beach Resort Included",
    bullets: [
      "Days 1–2: Munnar Misty Tea Plantations & Eravikulam Viewpoints",
      "Days 3–4: Alleppey Private Houseboat Cruise & Authentic Meals",
      "Days 5–7: Varkala Cliff Beach Sunset & Kochi Airport Drop",
    ],
    chips: ["✈️ Add Flights", "🛶 Private Deluxe Houseboat", "💑 Couple Special", "📅 Pick Dates"],
    title: "Kerala Backwaters & Beach Escape",
    slug: "kerala-backwaters-beach-escape",
    location: "Munnar, Alleppey & Varkala",
    days: 7,
    price: 24999,
    rating: 4.8,
    imageUrl: u("1602216056096-3b40cc0c9944"),
  }),
  maldives: defineSpec({
    id: "cmpr9lfsm002v10y18tv5vcaa",
    key: "maldives",
    name: "Maldives",
    keywords: ["maldives", "overwater", "male", "atoll"],
    intl: true,
    intro: "Here's your luxury turquoise lagoon & overwater villa Maldives escape:",
    badge: "✅ Full-Board Meals & Speedboat Transfers",
    bullets: [
      "Days 1–2: Speedboat Arrival, Overwater Villa & Sunset Cruise",
      "Days 3–4: Coral Reef Snorkeling, Sandbank Picnic & Couples Spa",
      "Days 5–6: Lagoon Breakfast, Private Beach Dinner & Malé Transfer",
    ],
    chips: ["✈️ Add Flights", "🥂 All-Inclusive Meals", "🤿 Scuba Add-On", "📅 Pick Dates"],
    title: "Maldives Honeymoon Special",
    slug: "maldives-honeymoon-special",
    location: "North Malé Atoll, Maldives",
    days: 6,
    price: 89999,
    rating: 4.9,
    imageUrl: u("1573843981267-be1999ff37cd"),
  }),
  rajasthan: defineSpec({
    id: "cmpr9lbkg000v10y1yte6hbc2",
    key: "rajasthan",
    name: "Rajasthan",
    keywords: ["rajasthan", "jaipur", "jodhpur", "jaisalmer", "thar"],
    intro: "Here's your royal forts, heritage havelis & desert Rajasthan circuit:",
    badge: "✅ Heritage Stays & Camel Safari Included",
    bullets: [
      "Days 1–3: Jaipur Amber Fort, Hawa Mahal & Chokhi Dhani",
      "Days 4–6: Jodhpur Mehrangarh Fort & Blue City Heritage Walk",
      "Days 7–10: Jaisalmer Golden Dunes Camp, Folk Show & Drop",
    ],
    chips: ["✈️ Add Flights", "🏰 Luxury Heritage Haveli", "🚗 Private Innova Cab", "📅 Pick Dates"],
    title: "Rajasthan Royal Heritage Tour",
    slug: "rajasthan-royal-heritage-tour",
    location: "Jaipur, Jodhpur & Jaisalmer",
    days: 10,
    price: 34999,
    rating: 4.7,
    imageUrl: u("1477587458883-47145ed94245"),
  }),
  ladakh: defineSpec({
    id: "cmpr9ld0r001j10y1nztlck2u",
    key: "ladakh",
    name: "Ladakh",
    keywords: ["ladakh", "leh", "pangong", "nubra", "khardung"],
    intro: "Here's your high-altitude Ladakh bike & Pangong expedition:",
    badge: "✅ Royal Enfield, Mechanic & Permits Included",
    bullets: [
      "Days 1–4: Leh Acclimatization, Sham Valley & Khardung La Ride",
      "Days 5–8: Nubra Valley Sand Dunes & Pangong Tso Lakeside Camp",
      "Days 9–12: Tso Moriri Scenic Loop & Leh Return Departure",
    ],
    chips: ["✈️ Add Flights", "🚙 Switch to SUV Seat", "⛺ Luxury Glamping Tent", "📅 Pick Dates"],
    title: "Ladakh Bike Expedition",
    slug: "ladakh-bike-expedition",
    location: "Leh, Nubra & Pangong, Ladakh",
    days: 12,
    price: 42999,
    rating: 4.9,
    imageUrl: u("1598524369660-c2f10fc5e4ec"),
    isCustom: true,
    url: "/packages?search=Manali",
  }),
  corbett: defineSpec({
    id: "cmpr9liqf004710y1f84ox2xz",
    key: "corbett",
    name: "Jim Corbett",
    keywords: ["corbett", "tiger", "safari", "wildlife", "nainital"],
    intro: "Here's your guided 4x4 Jim Corbett tiger safari & jungle retreat:",
    badge: "✅ 3 Jeep Safaris & All Meals Included",
    bullets: [
      "Day 1: Jungle Resort Check-in, Nature Walk & Bonfire Dinner",
      "Days 2–3: Morning & Afternoon 4x4 Jeep Safaris (Dhikala/Bijrani)",
      "Day 4: Kosi River Birding Walk & Relaxed Check-out",
    ],
    chips: ["🚌 Add Delhi Transfers", "🏨 Luxury Jungle Villa", "🚙 Extra Core Zone Safari", "📅 Pick Dates"],
    title: "Jim Corbett Wildlife Safari",
    slug: "jim-corbett-wildlife-safari",
    location: "Ramnagar, Uttarakhand",
    days: 4,
    price: 15999,
    rating: 4.5,
    imageUrl: u("1549366021-9f761d450615"),
  }),
  kedarnath: defineSpec({
    id: "cmwda3223004i12es9mz4zqk6",
    key: "kedarnath",
    name: "Kedarnath & Badrinath",
    keywords: ["kedarnath", "badrinath", "yatra", "pilgrimage", "char dham"],
    intro: "Here's your guided Himalayan Kedarnath & Badrinath spiritual yatra:",
    badge: "✅ Comfortable Stays, Meals & Puja Support",
    bullets: [
      "Days 1–3: Haridwar Arrival, Guptkashi & Kedarnath Darshan",
      "Days 4–6: Chopta Scenic Drive & Badrinath Temple Maha Aarti",
      "Days 7–8: Mana Village, Rudraprayag & Haridwar Drop",
    ],
    chips: ["🚁 Helicopter Slot Assist", "🚗 Private Innova Cab", "🩺 Senior-Friendly Pace", "📅 Pick Dates"],
    title: "Kedarnath & Badrinath Yatra",
    slug: "kedarnath-badrinath-yatra",
    location: "Kedarnath & Badrinath, Uttarakhand",
    compact: "Uttarakhand",
    days: 8,
    price: 19999,
    rating: 4.6,
    imageUrl: u("1585516482738-31b6f5073a27"),
    isCustom: true,
    url: "/packages?category=SPIRITUAL",
  }),
  singapore: defineSpec({
    id: "cmpr9lmva006510y1jbp8nur2",
    key: "singapore",
    name: "Singapore & Malaysia",
    keywords: ["singapore", "malaysia", "kuala lumpur", "penang", "genting"],
    intl: true,
    intro: "Here's your high-value Singapore & Malaysia twin-country tour:",
    badge: "✅ City Tours, Stays & Transfers Included",
    bullets: [
      "Days 1–4: Singapore Marina Bay, Gardens by the Bay & Sentosa",
      "Days 5–7: Kuala Lumpur Petronas Towers & Genting Highlands",
      "Days 8–9: Penang Heritage Street Food Tour & Airport Drop",
    ],
    chips: ["✈️ Add Flights", "🎢 Universal Studios Pass", "🏨 4-Star City Hotels", "📅 Pick Dates"],
    title: "Singapore & Malaysia Budget Tour",
    slug: "singapore-malaysia-budget-tour",
    location: "Singapore & Kuala Lumpur",
    days: 9,
    price: 39999,
    rating: 4.6,
    imageUrl: u("1525625293386-3f8f99389edd"),
  }),
}

const ORDERED_SPECS = [
  CURATED_SPECS.goa,
  CURATED_SPECS.rishikesh,
  CURATED_SPECS.kashmir,
  CURATED_SPECS.bali,
  CURATED_SPECS.kerala,
  CURATED_SPECS.maldives,
  CURATED_SPECS.ladakh,
  CURATED_SPECS.corbett,
  CURATED_SPECS.kedarnath,
  CURATED_SPECS.singapore,
  CURATED_SPECS.rajasthan,
]

interface CustomCityTemplate {
  imageUrl: string
  ratePerDay: number
  intl?: boolean
  stops: [string, string, string]
}

const CUSTOM_CITY_LIBRARY: Record<string, CustomCityTemplate> = {
  udaipur: {
    imageUrl: u("1599661046289-e31897846e41"),
    ratePerDay: 3400,
    stops: [
      "Lake Pichola Sunset Boat Ride & Ambrai Ghat Dinner",
      "City Palace, Jagdish Temple & Bagore Ki Haveli",
      "Sajjangarh Monsoon Palace, Fateh Sagar & Drop",
    ],
  },
  coorg: {
    imageUrl: u("1602216056096-3b40cc0c9944"),
    ratePerDay: 3200,
    stops: [
      "Coffee Estate Stay Check-in & Raja's Seat Sunset",
      "Abbey Falls, Dubare Elephant Camp & Madikeri Fort",
      "Talacauvery Mist Viewpoint & Leisure Drop",
    ],
  },
  pondicherry: {
    imageUrl: u("1587922546307-776227941871"),
    ratePerDay: 3300,
    stops: [
      "French Quarter Heritage Walk & Promenade Beach Sunset",
      "Auroville Matrimandir & Serenity Beach Cafes",
      "Paradise Beach Boat Cruise & Station/Airport Drop",
    ],
  },
  ooty: {
    imageUrl: u("1506744038136-46273834b3fb"),
    ratePerDay: 3100,
    stops: [
      "Ooty Lake Boating & Botanical Garden Heritage Walk",
      "Doddabetta Peak, Tea Factory & Nilgiri Toy Train",
      "Coonoor Sim's Park & Scenic Valley Departure",
    ],
  },
  darjeeling: {
    imageUrl: u("1506744038136-46273834b3fb"),
    ratePerDay: 3500,
    stops: [
      "Mall Road Stroll & Himalayan Tea Lounge Evening",
      "Tiger Hill Kanchenjunga Sunrise & Toy Train Ride",
      "Mirik Lake Tea Gardens & Bagdogra/NJP Drop",
    ],
  },
  gokarna: {
    imageUrl: u("1512343879784-a960bf40e7f2"),
    ratePerDay: 2900,
    stops: [
      "Kudle Beach Shack Check-in & Sunset Cliff View",
      "Om Beach to Half Moon Coastal Trek & Cafe Hop",
      "Mirjan Fort Heritage Stop & Return Transfer",
    ],
  },
  varanasi: {
    imageUrl: u("1561361513-2d000a50f0dc"),
    ratePerDay: 2800,
    stops: [
      "Kashi Vishwanath Corridor & Evening Dashashwamedh Ganga Aarti",
      "Sunrise Boat Tour Across Ghats & Sarnath Stupa",
      "Local Banarasi Food Walk & Airport/Station Drop",
    ],
  },
  meghalaya: {
    imageUrl: u("1506744038136-46273834b3fb"),
    ratePerDay: 4200,
    stops: [
      "Umiam Lake Viewpoint & Shillong Police Bazar Cafes",
      "Cherrapunji Seven Sisters Falls & Double Decker Root Bridge",
      "Dawki Crystal River Boating & Guwahati Airport Drop",
    ],
  },
  shillong: {
    imageUrl: u("1506744038136-46273834b3fb"),
    ratePerDay: 3900,
    stops: [
      "Umiam Lake Kayaking & Ward's Lake Evening Stroll",
      "Laitlum Canyon, Elephant Falls & Cherrapunji Caves",
      "Mawlynnong Cleanest Village & Return Drop",
    ],
  },
  andaman: {
    imageUrl: u("1514282401047-d79a71a590e8"),
    ratePerDay: 4800,
    stops: [
      "Port Blair Cellular Jail Light Show & Corbyn's Cove",
      "Havelock Radhanagar Beach & Elephant Beach Snorkeling",
      "Neil Island Natural Bridge & Port Blair Drop",
    ],
  },
  vietnam: {
    imageUrl: u("1528127269322-539801943592"),
    ratePerDay: 6500,
    intl: true,
    stops: [
      "Hanoi Old Quarter Street Food & Ha Long Bay Cruise",
      "Da Nang Golden Bridge & Hoi An Lantern Town",
      "Local Coffee & Souvenir Market + Airport Drop",
    ],
  },
  thailand: {
    imageUrl: u("1552465011-b4e21bf6e79a"),
    ratePerDay: 5900,
    intl: true,
    stops: [
      "Phuket Old Town & Phi Phi Island Speedboat Tour",
      "Krabi 4-Island Hopping & Sunset Beach Clubs",
      "Bangkok Temple Walk & Airport Transfer",
    ],
  },
  dubai: {
    imageUrl: u("1512453979798-5ea266f8880c"),
    ratePerDay: 8500,
    intl: true,
    stops: [
      "Burj Khalifa At The Top, Dubai Mall & Marina Dhow Cruise",
      "Red Dunes Desert Safari, BBQ Dinner & Palm Jumeirah",
      "Gold Souk Heritage Walk & DXB Airport Drop",
    ],
  },
}

const STOP_WORDS_FOR_CITY = new Set(
  (
    "plan planned planning trip trips tour tours package packages itinerary getaway escape vacation holiday holidays " +
    "travel visit days day nights night weekend under below within around budget cheap affordable best top good " +
    "for to in at on of from with and or my me a an the suggest recommend find show want need please parents " +
    "family kids couple couples honeymoon romantic friends solo adventure relax senior friendly road inr rs rupees " +
    "only where should could would can what which how hi hello hey help choose option options place places destination destinations ideal perfect"
  ).split(" ")
)

export function extractDurationDays(text: string): number | undefined {
  const daysMatch = text.match(/(\d{1,2})\s*(?:days?|d\b)/i)
  if (daysMatch) {
    const parsed = Number(daysMatch[1])
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 21) return Math.max(2, parsed)
  }
  const nightsMatch = text.match(/(\d{1,2})\s*(?:nights?|n\b)/i)
  if (nightsMatch) {
    const parsed = Number(nightsMatch[1])
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 20) return parsed + 1
  }
  return /\bweekend\b/i.test(text) ? 3 : undefined
}

export function extractBudget(text: string): number | undefined {
  const kMatch = text.match(/(?:₹|rs\.?|inr|under|below|within|budget|max|around)?\s*(\d+(?:\.\d+)?)\s*k\b/i)
  if (kMatch) {
    const val = Math.round(Number(kMatch[1]) * 1000)
    if (Number.isFinite(val) && val >= 2000) return val
  }
  const fullMatch = text.match(/(?:₹|rs\.?|inr|under|below|within|budget|max)\s*([\d,]{4,7})\b/i)
  if (fullMatch) {
    const val = Number(fullMatch[1].replace(/,/g, ""))
    if (Number.isFinite(val) && val >= 2000) return val
  }
  const bareThousand = text.match(/\b(\d{1,2},?\d{3})\b/)
  if (bareThousand) {
    const val = Number(bareThousand[1].replace(/,/g, ""))
    if (Number.isFinite(val) && val >= 3000) return val
  }
  return undefined
}

function extractTravelVibe(text: string): TravelVibe {
  const q = text.toLowerCase()
  if (/parent|senior|elder/.test(q)) return "senior-friendly"
  if (/family|kid/.test(q)) return "family"
  if (/honeymoon|couple|romantic/.test(q)) return "couple"
  if (/rafting|trek|adventure|bike/.test(q)) return "adventure"
  if (/solo|backpack/.test(q)) return "solo"
  if (/beach|relax|resort/.test(q)) return "relax"
  return "curated"
}

const toTitleCase = (s: string) =>
  s
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ")

function extractCustomCity(text: string): string | null {
  const cleaned = text
    .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, " ")
    .replace(/\bfrom\s+[a-z][a-z\s-]{1,20}(?=\s+(?:to|for|in|under|below|on|$))/gi, " ")
    .replace(/(?:₹|rs\.?|inr)\s*[\d,.]+k?/gi, " ")
    .replace(/\b\d+(?:\.\d+)?\s*k\b/gi, " ")
    .replace(/\b\d+\s*(?:days?|nights?|d|n|star)\b/gi, " ")
    .replace(/\b\d+\b/g, " ")
    .replace(/[^a-zA-Z\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()

  if (!cleaned) return null
  const lower = cleaned.toLowerCase()

  for (const city of Object.keys(CUSTOM_CITY_LIBRARY)) {
    if (lower.includes(city)) return toTitleCase(city)
  }

  const prepMatch = lower.match(/(?:\bin|\bto|\bvisit|\bexplore)\s+([a-z][a-z\s-]{1,28})$/i)
  const source = prepMatch ? prepMatch[1] : lower
  const tokens = source.split(/\s+/).filter((t) => t.length > 1 && !STOP_WORDS_FOR_CITY.has(t))
  return tokens.length > 0 ? toTitleCase(tokens.slice(0, 2).join(" ")) : null
}

function buildCustomCityPlan(userText: string, cityName: string): ConciergeResponse {
  const cityKey = cityName.toLowerCase().replace(/\s+/g, "-")
  const days = extractDurationDays(userText) ?? 3
  const budget = extractBudget(userText)
  const vibe = extractTravelVibe(userText)
  const template = CUSTOM_CITY_LIBRARY[cityName.toLowerCase()]
  const intl = Boolean(template?.intl)

  const defaultEstimate = Math.round(((template?.ratePerDay ?? 3400) * days) / 100) * 100 - 1
  const pricePerPerson =
    budget && budget < defaultEstimate
      ? Math.min(budget, Math.max(4999, Math.floor((budget * 0.9) / 500) * 500 - 1))
      : defaultEstimate

  const vibeLabel =
    vibe === "senior-friendly"
      ? "relaxed, senior-friendly"
      : vibe === "couple"
        ? "romantic couple"
        : vibe === "family"
          ? "family-friendly"
          : vibe === "adventure"
            ? "adventure"
            : "curated"

  const bullets = template
    ? [
        `Day 1: ${template.stops[0]}`,
        `Day ${Math.min(2, days)}${days > 4 ? `–${days - 1}` : ""}: ${template.stops[1]}`,
        `Day ${days}: ${template.stops[2]}`,
      ]
    : [
        `Day 1: ${cityName} Arrival, Heritage Check-in & Sunset Local Market`,
        `Day ${Math.min(2, days)}: Guided ${cityName} Iconic Landmarks & Scenic Viewpoints`,
        `Day ${days}: Morning Cafe & Souvenir Walk + Seamless Drop`,
      ]

  const budgetBadge = budget
    ? pricePerPerson <= budget
      ? `✅ Fits under ${formatInr(budget)} budget`
      : `💡 Best ${cityName} value at ${formatInr(pricePerPerson)}`
    : "✅ Custom Tailored Plan • Best Value"

  const modifierChips = intl
    ? ["✈️ Add Flights", "🏨 4-Star City Hotel", "💑 Couple Special", "📅 Pick Dates"]
    : vibe === "senior-friendly" || vibe === "family"
      ? ["✈️ Add Flights", "🚗 Private Innova Cab", "🩺 Senior-Friendly Pace", "📅 Pick Dates"]
      : ["✈️ Add Flights", "🏨 4-Star Boutique Stay", "💑 Couple Special", "📅 Pick Dates"]

  return {
    plan: {
      destinationKey: cityKey,
      destinationName: cityName,
      intro: `Here's your ${vibeLabel} ${days}-day ${cityName} itinerary:`,
      budgetBadge,
      bullets,
      trustNote: POSITIVE_TRUST_LINE,
      packageCard: {
        id: `custom-${cityKey}`,
        title: `${cityName} ${vibe === "couple" ? "Romantic" : vibe === "senior-friendly" ? "Comfort" : "Curated"} Escape`,
        slug: `custom-${cityKey}`,
        location: `${cityName} Local Circuit`,
        compactLocation: cityName,
        destinationKey: cityKey,
        durationLabel: `${days}D/${Math.max(1, days - 1)}N`,
        durationDays: days,
        pricePerPerson,
        lockPrice: 999,
        avgRating: 4.8,
        imageUrl: template?.imageUrl || FALLBACK_CONCIERGE_IMAGE,
        url: `/packages?search=${encodeURIComponent(cityName)}`,
        isCustomPlan: true,
      },
      modifierChips,
      appliedModifiers: [],
      diffPills: [],
      targetBudget: budget,
      basePricePerPerson: pricePerPerson,
    },
    typingLabel: `✨ Planning your ${cityName} getaway...`,
    isRefinement: false,
  }
}

function buildPlanFromSpec(spec: CuratedDestinationSpec, userText: string): ConciergeResponse {
  const budget = extractBudget(userText)
  const vibe = extractTravelVibe(userText)
  const days = extractDurationDays(userText)

  let price = spec.packageCard.pricePerPerson
  let title = spec.packageCard.title
  let durationDays = spec.packageCard.durationDays
  let durationLabel = spec.packageCard.durationLabel
  let intro = spec.intro
  let budgetBadge = spec.defaultBudgetBadge

  if (spec.destinationKey === "bali" && vibe === "family") {
    title = "Bali Family Adventure"
    durationDays = 8
    durationLabel = "8D/7N"
    price = 45999
    intro = "Here's your family-friendly Bali temples, rafting & beach plan:"
    budgetBadge = "✅ Family Resort & Private Driver Included"
  } else if (spec.destinationKey === "rajasthan" && budget && budget <= 25000) {
    title = "Jaipur & Udaipur Heritage Escape"
    durationDays = 5
    durationLabel = "5D/4N"
    price = 21999
    intro = "Here's your compact 5-day Jaipur & Udaipur royal escape:"
  }

  if (budget) {
    budgetBadge =
      price <= budget
        ? `✅ Fits under ${formatInr(budget)} budget`
        : `💡 Closest ${spec.destinationName} match at ${formatInr(price)}`
  } else if (days === 3 && spec.destinationKey === "goa") {
    budgetBadge = "✅ Fits under ₹12,000 budget"
  }

  return {
    plan: {
      destinationKey: spec.destinationKey,
      destinationName: spec.destinationName,
      intro,
      budgetBadge,
      bullets: [...spec.bullets],
      trustNote: POSITIVE_TRUST_LINE,
      packageCard: {
        ...spec.packageCard,
        title,
        durationDays,
        durationLabel,
        pricePerPerson: price,
      },
      modifierChips: [...spec.modifierChips],
      appliedModifiers: [],
      diffPills: [],
      targetBudget: budget,
      basePricePerPerson: price,
    },
    typingLabel: `✨ Planning your ${spec.destinationName} getaway...`,
    isRefinement: false,
  }
}

function detectExplicitDestination(text: string): CuratedDestinationSpec | null {
  const q = text.toLowerCase()
  const matched = ORDERED_SPECS.find((spec) => spec.keywords.some((k) => q.includes(k)))
  if (matched) return matched

  if (/manali|spiti|himachal|himalaya|kasol/.test(q)) {
    const budget = extractBudget(text)
    return budget !== undefined && budget <= 22000
      ? CURATED_SPECS["himachal-budget"]
      : CURATED_SPECS["manali-spiti"]
  }
  return null
}

const DATE_WINDOW_CHIPS = [
  "📅 This Fri–Sun",
  "📅 Next Weekend",
  "📅 Long Weekend",
  "📅 Next Month",
]

interface ModifierRule {
  pattern: RegExp
  key: string
  pill: (delta: number, q: string) => string
  delta: (intl: boolean, q: string) => number
  updateBullets?: (bullets: string[]) => string[]
}

const MODIFIER_RULES: ModifierRule[] = [
  {
    pattern: /flight/,
    key: "flights",
    delta: (intl) => (intl ? 18000 : 4500),
    pill: (d) => `✈️ Flights Included (+${formatInr(d)})`,
    updateBullets: (bullets) =>
      bullets.map((b, i) =>
        i === 2
          ? b.replace(
              /Airport\/Station Drop|Airport Drop|Leisure Departure/gi,
              "Confirmed Return Flights & Airport Transfers"
            )
          : b
      ),
  },
  {
    pattern: /4-star|4 star|resort|ac camp|boutique|houseboat|haveli|glamping|city hotel|jungle villa/,
    key: "stay-upgrade",
    delta: () => 3000,
    pill: () => "🏨 4-Star Stay Upgraded (+₹3,000)",
    updateBullets: (bullets) =>
      bullets.map((b, i) => (i === 0 ? `${b} • Upgraded 4-Star Stay Check-in` : b)),
  },
  {
    pattern: /couple|candlelight/,
    key: "couple",
    delta: () => 2000,
    pill: () => "💑 Couple Perks Added (+₹2,000)",
    updateBullets: (bullets) =>
      bullets.map((b, i) => (i === 1 ? `${b} + Private Candlelit Sunset Dinner` : b)),
  },
  {
    pattern: /spa/,
    key: "spa",
    delta: () => 2200,
    pill: () => "💆 Couples Spa Added (+₹2,200)",
  },
  {
    pattern: /volvo|delhi transfer|innova|private cab|suv/,
    key: "transfers",
    delta: (_, q) => (/innova|suv/.test(q) ? 2500 : 1800),
    pill: (d, q) =>
      /innova|suv/.test(q)
        ? `🚗 Private Cab Included (+${formatInr(d)})`
        : `🚌 Delhi Transfers Included (+${formatInr(d)})`,
  },
  {
    pattern: /bungee|scuba|paragliding|safari|universal|helicopter/,
    key: "activity",
    delta: (_, q) => (q.includes("helicopter") ? 5500 : 3500),
    pill: (d) => `🎯 Signature Activity Added (+${formatInr(d)})`,
  },
  {
    pattern: /all-inclusive/,
    key: "meals",
    delta: () => 6500,
    pill: () => "🥂 All-Inclusive Meals (+₹6,500)",
  },
  {
    pattern: /senior/,
    key: "senior-pace",
    delta: () => 0,
    pill: () => "🩺 Senior-Friendly Pace Applied",
    updateBullets: (bullets) =>
      bullets.map((b, i) => (i === 0 ? `${b} (Ground-floor room & relaxed schedule)` : b)),
  },
]

const DATE_PICK_RE = /pick dates|this fri|next weekend|long weekend|next month/i

function isModifierQuery(text: string): boolean {
  const q = text.toLowerCase()
  return DATE_PICK_RE.test(q) || MODIFIER_RULES.some((rule) => rule.pattern.test(q))
}

function findSpecForPlan(plan: ConciergeStructuredPlan): CuratedDestinationSpec | undefined {
  const specs = Object.values(CURATED_SPECS)
  return (
    specs.find((s) => s.packageCard.slug === plan.packageCard.slug) ||
    specs.find((s) => s.destinationKey === plan.destinationKey)
  )
}

export function refineConciergePlan(
  currentPlan: ConciergeStructuredPlan,
  modifierText: string
): ConciergeResponse {
  const q = modifierText.toLowerCase().trim()
  const matchedSpec = findSpecForPlan(currentPlan)
  const baseChips =
    matchedSpec?.modifierChips ||
    (currentPlan.packageCard.isCustomPlan
      ? ["✈️ Add Flights", "🏨 4-Star Boutique Stay", "💑 Couple Special", "📅 Pick Dates"]
      : ["✈️ Add Flights", "🏨 4-Star Resort Upgrade", "💑 Couple Special", "📅 Pick Dates"])

  const applied = [...(currentPlan.appliedModifiers || [])]
  const pills = [...(currentPlan.diffPills || [])]
  const typingLabel = `✨ Updating your ${currentPlan.destinationName} plan...`

  if (q.includes("pick dates")) {
    return {
      plan: {
        ...currentPlan,
        intro: `Choose your preferred travel dates for ${currentPlan.destinationName}:`,
        trustNote: POSITIVE_TRUST_LINE,
        diffPills: pills.includes("📅 Choose Travel Window")
          ? pills
          : [...pills, "📅 Choose Travel Window"],
        modifierChips: DATE_WINDOW_CHIPS,
      },
      typingLabel,
      isRefinement: true,
    }
  }

  if (/this fri|next weekend|long weekend|next month/.test(q)) {
    const cleanWindow = modifierText.replace(/📅\s*/g, "").trim()
    const nextPills = [
      ...pills.filter((p) => p !== "📅 Choose Travel Window" && !p.startsWith("📅 Dates:")),
      `📅 Dates: ${cleanWindow}`,
    ]
    return {
      plan: {
        ...currentPlan,
        intro: `${currentPlan.destinationName} slots checked for ${cleanWindow} — ready to reserve:`,
        trustNote: POSITIVE_TRUST_LINE,
        selectedDateWindow: cleanWindow,
        diffPills: nextPills,
        modifierChips: baseChips.filter((c) => !c.toLowerCase().includes("pick dates")),
      },
      typingLabel,
      isRefinement: true,
    }
  }

  const intl = Boolean(
    matchedSpec?.isInternational || CUSTOM_CITY_LIBRARY[currentPlan.destinationKey]?.intl
  )
  const rule = MODIFIER_RULES.find((r) => r.pattern.test(q))
  if (!rule) {
    return {
      plan: { ...currentPlan, trustNote: POSITIVE_TRUST_LINE },
      typingLabel,
      isRefinement: true,
    }
  }

  const delta = rule.delta(intl, q)
  const pillLabel = rule.pill(delta, q)
  const alreadyApplied = applied.includes(rule.key)
  const newPrice = alreadyApplied
    ? currentPlan.packageCard.pricePerPerson
    : currentPlan.packageCard.pricePerPerson + delta

  const nextApplied = alreadyApplied ? applied : [...applied, rule.key]
  const nextPills = pills.includes(pillLabel) ? pills : [...pills, pillLabel]
  const basePrice = currentPlan.basePricePerPerson ?? currentPlan.packageCard.pricePerPerson
  const totalDelta = Math.max(0, newPrice - basePrice)

  const budgetBadge =
    currentPlan.targetBudget && newPrice <= currentPlan.targetBudget
      ? `✅ Fits under ${formatInr(currentPlan.targetBudget)} budget`
      : totalDelta > 0
        ? `✨ Upgraded Plan • ${formatInr(newPrice)} / person (+${formatInr(totalDelta)})`
        : currentPlan.budgetBadge

  const remainingChips = baseChips.filter((chip) => {
    const chipRule = MODIFIER_RULES.find((r) => r.pattern.test(chip.toLowerCase()))
    return !chipRule || !nextApplied.includes(chipRule.key)
  })

  return {
    plan: {
      ...currentPlan,
      intro: `Updated your ${currentPlan.destinationName} itinerary with ${pillLabel.replace(/\s*\([^)]*\)/, "")}:`,
      budgetBadge,
      bullets:
        !alreadyApplied && rule.updateBullets
          ? rule.updateBullets(currentPlan.bullets)
          : currentPlan.bullets,
      trustNote: POSITIVE_TRUST_LINE,
      packageCard: { ...currentPlan.packageCard, pricePerPerson: newPrice },
      modifierChips: remainingChips.length > 0 ? remainingChips : ["📅 Pick Dates"],
      appliedModifiers: nextApplied,
      diffPills: nextPills,
      priceDeltaText: totalDelta > 0 ? `+${formatInr(totalDelta)} upgrades applied` : undefined,
    },
    typingLabel,
    isRefinement: true,
  }
}

interface NoticeTemplate {
  fallbackName: string
  intro: string
  budgetBadge: string
  bullets: [string, string, string]
  chips: string[]
  typingLabel: string
}

const NOTICE_TEMPLATES: Record<"policy" | "support" | "bookings", NoticeTemplate> = {
  policy: {
    fallbackName: "Travelytrip",
    intro: "Transparent Booking & Free Cancellation Policy:",
    budgetBadge: "✅ 100% Full Refund up to 48 hrs before departure",
    bullets: [
      "48+ hrs before departure: 100% Full Refund (zero deductions)",
      "24–48 hrs before departure: 50% Instant Refund",
      "Lock your trip slot @ ₹999 with Zero Hidden Charges",
    ],
    chips: ["🏖️ 3 Days in Goa under ₹12k", "⛰️ Weekend Rishikesh rafting", "📞 Talk to Support"],
    typingLabel: "✨ Checking transparent Travelytrip policies...",
  },
  support: {
    fallbackName: "Concierge Support",
    intro: "Our 24/7 Trip Designers are ready to customize & lock your trip:",
    budgetBadge: "✅ Instant Human Concierge • +91 98765 43210",
    bullets: [
      "Direct 24/7 Helpline: +91 98765 43210 (instant pickup)",
      "WhatsApp Trip Desk: Custom dates, group quotes & flight add-ons",
      "Reserve any slot @ ₹999 with Zero Hidden Charges",
    ],
    chips: ["📞 Call Support (+91 98765 43210)", "💬 WhatsApp Support", "🏖️ 3 Days in Goa under ₹12k"],
    typingLabel: "✨ Connecting you to Travelytrip Concierge...",
  },
  bookings: {
    fallbackName: "My Bookings",
    intro: "Manage your trip reservations, vouchers & departure updates:",
    budgetBadge: "✅ Instant Digital Vouchers & Live Status",
    bullets: [
      "Open your Bookings tab to download vouchers & dates",
      "Modify travelers or dates free up to 48 hrs before departure",
      "Need urgent changes? Reach 24/7 support at +91 98765 43210",
    ],
    chips: ["View My Bookings", "📞 Talk to Support", "🏖️ 3 Days in Goa under ₹12k"],
    typingLabel: "✨ Fetching your booking options...",
  },
}

function buildNoticeResponse(kind: "policy" | "support" | "bookings", previousContext?: ConciergeContext): ConciergeResponse {
  const tpl = NOTICE_TEMPLATES[kind]
  const activeCard = previousContext?.currentPlan?.packageCard || CURATED_SPECS.goa.packageCard
  return {
    plan: {
      destinationKey: activeCard.destinationKey,
      destinationName:
        kind === "bookings"
          ? tpl.fallbackName
          : previousContext?.currentPlan?.destinationName || tpl.fallbackName,
      intro: tpl.intro,
      budgetBadge: tpl.budgetBadge,
      bullets: [...tpl.bullets],
      trustNote: POSITIVE_TRUST_LINE,
      packageCard: { ...activeCard },
      modifierChips: [...tpl.chips],
    },
    typingLabel: tpl.typingLabel,
    isRefinement: false,
  }
}

const VIBE_FALLBACKS: Array<{ pattern: RegExp; resolve: (text: string) => CuratedDestinationSpec }> = [
  { pattern: /delhi.*(weekend|road)|(weekend|road).*delhi/, resolve: () => CURATED_SPECS.rishikesh },
  { pattern: /honeymoon|romantic/, resolve: () => CURATED_SPECS.bali },
  {
    pattern: /mountain|snow|trek/,
    resolve: (text) => {
      const budget = extractBudget(text)
      return budget && budget > 22000 ? CURATED_SPECS["manali-spiti"] : CURATED_SPECS["himachal-budget"]
    },
  },
  { pattern: /beach|island|coastal/, resolve: () => CURATED_SPECS.goa },
  { pattern: /parent|senior/, resolve: () => CURATED_SPECS.kashmir },
  { pattern: /heritage|palace|fort/, resolve: () => CURATED_SPECS.rajasthan },
]

// Bounded O(1) cache for stateless initial/repeat queries so starter taps & common prompts avoid re-parsing.
const INITIAL_QUERY_CACHE = new Map<string, ConciergeResponse>()
const MAX_QUERY_CACHE = 64

function cloneResponse(res: ConciergeResponse): ConciergeResponse {
  return {
    ...res,
    plan: {
      ...res.plan,
      bullets: [...res.plan.bullets],
      modifierChips: [...res.plan.modifierChips],
      appliedModifiers: res.plan.appliedModifiers ? [...res.plan.appliedModifiers] : undefined,
      diffPills: res.plan.diffPills ? [...res.plan.diffPills] : undefined,
      packageCard: { ...res.plan.packageCard },
    },
  }
}

function computeFreshConciergeResponse(trimmed: string): ConciergeResponse {
  const explicitSpec = detectExplicitDestination(trimmed)
  if (explicitSpec) return buildPlanFromSpec(explicitSpec, trimmed)

  const q = trimmed.toLowerCase()
  const vibeMatch = VIBE_FALLBACKS.find((v) => v.pattern.test(q))
  if (vibeMatch) return buildPlanFromSpec(vibeMatch.resolve(trimmed), trimmed)

  const customCity = extractCustomCity(trimmed)
  if (customCity) return buildCustomCityPlan(trimmed, customCity)

  const budgetOnly = extractBudget(trimmed)
  if (budgetOnly !== undefined) {
    if (budgetOnly <= 9000) return buildPlanFromSpec(CURATED_SPECS.rishikesh, trimmed)
    if (budgetOnly <= 15000) return buildPlanFromSpec(CURATED_SPECS.goa, trimmed)
    if (budgetOnly <= 22000) return buildPlanFromSpec(CURATED_SPECS["himachal-budget"], trimmed)
    return buildPlanFromSpec(CURATED_SPECS.kerala, trimmed)
  }

  return buildPlanFromSpec(CURATED_SPECS.goa, trimmed)
}

export function generateConciergeResponse(
  userText: string,
  previousContext?: ConciergeContext
): ConciergeResponse {
  const trimmed = userText.trim()
  const q = trimmed.toLowerCase()

  if (/refund|cancel|policy|fee|charge/.test(q)) {
    return buildNoticeResponse("policy", previousContext)
  }
  if (/call support|talk to support|human|specialist|whatsapp|hotline|\+91/.test(q)) {
    return buildNoticeResponse("support", previousContext)
  }
  if (/booking|reservation|booking status/.test(q) && !detectExplicitDestination(trimmed)) {
    return buildNoticeResponse("bookings", previousContext)
  }

  // Context-aware refinement on active destination when no new destination is requested
  if (previousContext?.currentPlan && !detectExplicitDestination(trimmed) && isModifierQuery(trimmed)) {
    return refineConciergePlan(previousContext.currentPlan, trimmed)
  }

  const cacheKey = !previousContext?.currentPlan ? q : null
  if (cacheKey) {
    const hit = INITIAL_QUERY_CACHE.get(cacheKey)
    if (hit) return cloneResponse(hit)
  }

  const result = computeFreshConciergeResponse(trimmed)

  if (cacheKey) {
    if (INITIAL_QUERY_CACHE.size >= MAX_QUERY_CACHE) {
      const oldestKey = INITIAL_QUERY_CACHE.keys().next().value
      if (oldestKey !== undefined) INITIAL_QUERY_CACHE.delete(oldestKey)
    }
    INITIAL_QUERY_CACHE.set(cacheKey, result)
    return cloneResponse(result)
  }

  return result
}
