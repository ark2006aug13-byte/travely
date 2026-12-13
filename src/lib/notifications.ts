export type NotificationCategory =
  | "Offers"
  | "Price drops"
  | "Booking updates"
  | "Reviews"
  | "Q&A"
  | "Disputes"

export interface NotificationItem {
  id: string
  category: NotificationCategory
  title: string
  message: string
  timeAgo: string
  read: boolean
  link: string
  badgeColor?: string
}

const STORAGE_KEY = "travely_guest_notifications_v2"

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    category: "Offers",
    title: "Seasonal Offer: Save up to 25% on Mountain Escapes",
    message: "Explore curated Manali, Kashmir & Uttarakhand itineraries with transparent pricing.",
    timeAgo: "Just now",
    read: false,
    link: "/packages?search=Manali",
    badgeColor: "bg-orange-500",
  },
  {
    id: "notif-2",
    category: "Price drops",
    title: "Featured Deal: Swiss Alps Magic",
    message: "Explore Swiss Alps Scenic Rail departures with flexible ₹999 slot lock.",
    timeAgo: "1h ago",
    read: false,
    link: "/packages/swiss-alps-magic",
    badgeColor: "bg-emerald-500",
  },
  {
    id: "notif-4",
    category: "Offers",
    title: "Early Bird: Maldives & Island Retreats",
    message: "Browse verified Maldives packages with free cancellation up to 7 days before departure.",
    timeAgo: "5h ago",
    read: true,
    link: "/packages?search=Maldives",
    badgeColor: "bg-orange-500",
  },
  {
    id: "notif-5",
    category: "Price drops",
    title: "Trending Escape: Bali Packages",
    message: "Discover verified Bali itineraries starting from ₹34,999 per person.",
    timeAgo: "1d ago",
    read: true,
    link: "/packages?search=Bali",
    badgeColor: "bg-emerald-500",
  },
]

export function getStoredNotifications(): NotificationItem[] {
  if (typeof window === "undefined") return INITIAL_NOTIFICATIONS
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_NOTIFICATIONS))
      return INITIAL_NOTIFICATIONS
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return INITIAL_NOTIFICATIONS
    return parsed.filter(
      (item: NotificationItem) => item && item.category !== "Booking updates"
    )
  } catch (e) {
    console.error("Failed to read notifications from localStorage", e)
    return INITIAL_NOTIFICATIONS
  }
}

export function saveStoredNotifications(items: NotificationItem[]): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    window.dispatchEvent(new CustomEvent("travely-notifications-updated", { detail: items }))
  } catch (e) {
    console.error("Failed to save notifications to localStorage", e)
  }
}

export function markNotificationAsRead(id: string): NotificationItem[] {
  const current = getStoredNotifications()
  const updated = current.map((item) => (item.id === id ? { ...item, read: true } : item))
  saveStoredNotifications(updated)
  return updated
}

export function markAllNotificationsAsRead(): NotificationItem[] {
  const current = getStoredNotifications()
  const updated = current.map((item) => ({ ...item, read: true }))
  saveStoredNotifications(updated)
  return updated
}

export function getUnreadNotificationCount(): number {
  const items = getStoredNotifications()
  return items.filter((item) => !item.read).length
}
