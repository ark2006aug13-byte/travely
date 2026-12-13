"use client"

import React, { createContext, useContext, useState, useEffect, useCallback } from "react"
import { useSession } from "next-auth/react"

export interface CartItem {
  id: string // unique combination of packageId + dateId
  packageId: string
  title: string
  slug: string
  image: string
  destination: string
  pricePerPerson: number
  durationDays: number
  selectedDateId: string
  startDate: string
  endDate: string
  travelers: number
}

export interface WishlistTripItem {
  id: string
  title: string
  slug: string
  image: string
  location?: string
  destination?: string
  price?: number | string
  pricePerPerson?: number
  originalPrice?: number | string
  duration?: string
  durationDays?: number
  avgRating?: number
}

export type WishlistItem = WishlistTripItem

const GUEST_WISHLIST_KEY = "travely_wishlist_guest"
const LEGACY_WISHLIST_KEY = "travely_wishlist"

// Map any legacy static/mock card IDs to real seeded DB Package CUIDs
export const LEGACY_TO_DB_ID: Record<string, string> = {
  "pkg-rishikesh-rafting": "cmpycivfk0001lk0y1yake5bz",
  "pkg-rishikesh-wanderers": "cmpycivfk0001lk0y1yake5bz",
  "gw-delhi-1": "cmpycivfk0001lk0y1yake5bz",
  "fav-1": "cmpycivfk0001lk0y1yake5bz",
  "mock-pkg-1": "cmpycivfk0001lk0y1yake5bz",
  "pkg-kerala-backwaters": "cmpr9l9u2000710y1tatgnl7q",
  "pkg-kerala-escape": "cmpr9l9u2000710y1tatgnl7q",
  "fav-2": "cmpr9l9u2000710y1tatgnl7q",
  "pkg-bali-tropical": "cmwda2wfh003u12es4g77h5a1",
  "fav-3": "cmwda2wfh003u12es4g77h5a1",
  "pkg-bali-honeymoon": "cmpr9lh9z003j10y1xiehuu7d",
  "pkg-maldives-lagoon": "cmwda2z1n004612es3fs2o8jr",
  "fav-4": "cmwda2z1n004612es3fs2o8jr",
  "pkg-maldives-honeymoon": "cmpr9lfsm002v10y18tv5vcaa",
  "mock-pkg-2": "cmpr9lfsm002v10y18tv5vcaa",
  "pkg-swiss-alps": "cmwda2tn6003i12est3iieznc",
  "pkg-varanasi-spiritual": "cmwda3223004i12es9mz4zqk6",
  "pkg-kedarnath-yatra": "cmwda3223004i12es9mz4zqk6",
  "pkg-manali-spiti": "cmpr9ld0r001j10y1nztlck2u",
  "pkg-ladakh-bike": "cmpr9ld0r001j10y1nztlck2u",
  "mock-pkg-3": "cmpr9ld0r001j10y1nztlck2u",
  "pkg-rajasthan-heritage": "cmpr9lbkg000v10y1yte6hbc2",
  "pkg-rajasthan-royal": "cmpr9lbkg000v10y1yte6hbc2",
  "gw-delhi-2": "cmwda341w004q12es5qj75bjm",
  "pkg-neemrana-weekend": "cmwda341w004q12es5qj75bjm",
  "pkg-mussoorie-weekend": "cmwda363c004w12ese5wux8mk",
  "gw-delhi-4": "cmwda363c004w12ese5wux8mk",
  "pkg-goa-sun-sand": "cmpr9lk2c004t10y10agdej8m",
  "pkg-goa-beach-sunset": "cmpr9lk2c004t10y10agdej8m",
  "pkg-jim-corbett": "cmpr9liqf004710y1f84ox2xz",
  "pkg-corbett-safari": "cmpr9liqf004710y1f84ox2xz",
  "pkg-himalaya-wanderers": "cmqe76mj900012kkmdc27i47b",
  "pkg-kashmir-retreat": "cmqe76mj900012kkmdc27i47b",
  "pkg-singapore-malaysia": "cmpr9lmva006510y1jbp8nur2",
}

export function resolveWishlistPackageId(id: string): string {
  return LEGACY_TO_DB_ID[id] ?? id
}

interface ApiWishlistItem {
  id: string
  title: string
  slug: string
  destination: string
  durationDays: number
  pricePerPerson: number
  images: string[]
  avgRating: number
}

function mapApiItemToWishlistTrip(item: ApiWishlistItem): WishlistTripItem {
  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    image: item.images?.[0] || "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80",
    destination: item.destination || "Featured",
    location: item.destination || "Featured",
    durationDays: item.durationDays || 3,
    duration: `${item.durationDays || 3}D / ${Math.max(1, (item.durationDays || 3) - 1)}N`,
    price: item.pricePerPerson,
    pricePerPerson: item.pricePerPerson,
    avgRating: Number(item.avgRating) || 4.8,
  }
}

interface CartWishlistContextType {
  cart: CartItem[]
  wishlist: WishlistTripItem[]
  wishlistItems: WishlistTripItem[]
  addToCart: (item: Omit<CartItem, "id">) => boolean
  removeFromCart: (id: string) => void
  updateCartTravelers: (id: string, travelers: number) => void
  clearCart: () => void
  addToWishlist: (item: WishlistTripItem) => boolean
  removeFromWishlist: (id: string) => void
  clearWishlist: () => void
  toggleWishlist: (trip: WishlistTripItem) => void
  isWishlisted: (id: string) => boolean
  isInWishlist: (packageId: string) => boolean
  isInCart: (packageId: string, dateId: string) => boolean
  isWishlistOpen: boolean
  setIsWishlistOpen: (open: boolean) => void
  toastMessage: string | null
  setToastMessage: (msg: string | null) => void
}

const CartWishlistContext = createContext<CartWishlistContextType | undefined>(undefined)

const normalizeItem = (item: WishlistTripItem): WishlistTripItem => {
  const resolvedId = resolveWishlistPackageId(item.id)
  return {
    id: resolvedId,
    title: item.title,
    slug: item.slug,
    image: item.image,
    destination: item.destination || item.location || "Featured",
    location: item.location || item.destination || "Featured",
    duration:
      item.duration ||
      (item.durationDays ? `${item.durationDays}D / ${Math.max(1, item.durationDays - 1)}N` : "3D / 2N"),
    durationDays:
      item.durationDays || (typeof item.duration === "string" ? parseInt(item.duration, 10) || 3 : 3),
    price: item.price ?? item.pricePerPerson ?? 9999,
    pricePerPerson:
      typeof item.pricePerPerson === "number" ? item.pricePerPerson : Number(item.price) || 9999,
    originalPrice: item.originalPrice,
    avgRating: typeof item.avgRating === "number" ? item.avgRating : 4.8,
  }
}

function readGuestWishlist(): WishlistTripItem[] {
  try {
    const raw =
      localStorage.getItem(GUEST_WISHLIST_KEY) ??
      localStorage.getItem(LEGACY_WISHLIST_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const deduped = new Map<string, WishlistTripItem>()
    for (const entry of parsed) {
      if (entry && typeof entry.id === "string" && typeof entry.title === "string") {
        const norm = normalizeItem(entry as WishlistTripItem)
        deduped.set(norm.id, norm)
      }
    }
    return Array.from(deduped.values())
  } catch {
    return []
  }
}

export function CartWishlistProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const userId = session?.user?.id

  const [cart, setCart] = useState<CartItem[]>([])
  const [wishlist, setWishlist] = useState<WishlistTripItem[]>([])
  const [isWishlistOpen, setIsWishlistOpen] = useState(false)
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [isHydrated, setIsHydrated] = useState(false)

  // Auto-clear toast notification after 2.5 seconds
  useEffect(() => {
    if (!toastMessage) return
    const timer = setTimeout(() => {
      setToastMessage(null)
    }, 2500)
    return () => clearTimeout(timer)
  }, [toastMessage])

  // Load wishlist (DB-synced when authenticated, localStorage guest key otherwise) and cart
  useEffect(() => {
    if (typeof window === "undefined" || status === "loading") return

    let cancelled = false

    async function hydrate() {
      // Load cart (partitioned by userId)
      let nextCart: CartItem[] = []
      if (userId) {
        try {
          const storedCart = localStorage.getItem(`travely_cart_${userId}`)
          if (storedCart) {
            const parsed = JSON.parse(storedCart)
            if (Array.isArray(parsed)) nextCart = parsed
          }
        } catch {
          nextCart = []
        }
      }

      if (status === "authenticated" && userId) {
        try {
          const res = await fetch("/api/user/wishlist", { cache: "no-store" })
          if (res.ok) {
            const data = await res.json()
            const dbItems: WishlistTripItem[] = Array.isArray(data.items)
              ? (data.items as ApiWishlistItem[]).map(mapApiItemToWishlistTrip)
              : []
            if (!cancelled) {
              setWishlist(dbItems)
              setCart(nextCart)
              setIsHydrated(true)
            }
            return
          }
        } catch {
          // Fall back to per-user cached wishlist if offline
        }

        let cachedUserWishlist: WishlistTripItem[] = []
        try {
          const storedUser = localStorage.getItem(`travely_wishlist_${userId}`)
          if (storedUser) {
            const parsed = JSON.parse(storedUser)
            if (Array.isArray(parsed)) {
              cachedUserWishlist = parsed.map((i: WishlistTripItem) => normalizeItem(i))
            }
          }
        } catch {
          cachedUserWishlist = []
        }
        if (!cancelled) {
          setWishlist(cachedUserWishlist)
          setCart(nextCart)
          setIsHydrated(true)
        }
        return
      }

      // Guest state
      await Promise.resolve()
      const guestItems = readGuestWishlist()
      if (!cancelled) {
        setWishlist(guestItems)
        setCart([])
        setIsHydrated(true)
      }
    }

    void hydrate()
    return () => {
      cancelled = true
    }
  }, [userId, status])

  // Persist cart to localStorage (partitioned by userId)
  useEffect(() => {
    if (!isHydrated || !userId) return
    try {
      localStorage.setItem(`travely_cart_${userId}`, JSON.stringify(cart))
    } catch (e) {
      console.error("Failed to save cart to localStorage", e)
    }
  }, [cart, isHydrated, userId])

  // Persist wishlist cleanly by auth state
  useEffect(() => {
    if (!isHydrated) return
    try {
      if (userId) {
        localStorage.setItem(`travely_wishlist_${userId}`, JSON.stringify(wishlist))
      } else {
        localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(wishlist))
        localStorage.removeItem(LEGACY_WISHLIST_KEY)
      }
    } catch (e) {
      console.error("Failed to save wishlist to localStorage", e)
    }
  }, [wishlist, isHydrated, userId])

  const syncWishlistWithServer = useCallback(
    async (packageId: string, action: "toggle" | "add" | "remove", previousSnapshot: WishlistTripItem[]) => {
      if (status !== "authenticated" || !userId) return
      try {
        const res = await fetch("/api/user/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ packageId, action }),
        })
        if (!res.ok) {
          setWishlist(previousSnapshot)
          setToastMessage("Could not update Saved Trips")
          return
        }
        const data = await res.json()
        if (Array.isArray(data.items)) {
          setWishlist((data.items as ApiWishlistItem[]).map(mapApiItemToWishlistTrip))
        }
      } catch {
        setWishlist(previousSnapshot)
        setToastMessage("Network error saving trip")
      }
    },
    [status, userId]
  )

  const addToCart = (item: Omit<CartItem, "id">): boolean => {
    if (!userId) return false
    const id = `${item.packageId}-${item.selectedDateId}`
    setCart((prev) => {
      const existing = prev.find((i) => i.id === id)
      if (existing) {
        return prev.map((i) => (i.id === id ? { ...i, travelers: i.travelers + item.travelers } : i))
      }
      return [...prev, { ...item, id }]
    })
    return true
  }

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id))
  }

  const updateCartTravelers = (id: string, travelers: number) => {
    setCart((prev) => prev.map((item) => (item.id === id ? { ...item, travelers: Math.max(1, travelers) } : item)))
  }

  const clearCart = () => {
    setCart([])
  }

  const toggleWishlist = (trip: WishlistTripItem) => {
    const norm = normalizeItem(trip)
    const snapshot = wishlist
    const exists = snapshot.some((i) => i.id === norm.id)
    setToastMessage(exists ? "Removed from Saved Trips" : "Added to Saved Trips ❤️")
    setWishlist((prev) =>
      exists ? prev.filter((i) => i.id !== norm.id) : [norm, ...prev.filter((i) => i.id !== norm.id)]
    )
    void syncWishlistWithServer(norm.id, "toggle", snapshot)
  }

  const addToWishlist = (item: WishlistTripItem): boolean => {
    const norm = normalizeItem(item)
    const snapshot = wishlist
    if (snapshot.some((i) => i.id === norm.id)) return true
    setToastMessage("Added to Saved Trips ❤️")
    setWishlist((prev) => (prev.some((i) => i.id === norm.id) ? prev : [norm, ...prev]))
    void syncWishlistWithServer(norm.id, "add", snapshot)
    return true
  }

  const removeFromWishlist = (id: string) => {
    const resolvedId = resolveWishlistPackageId(id)
    const snapshot = wishlist
    setToastMessage("Removed from Saved Trips")
    setWishlist((prev) => prev.filter((item) => item.id !== resolvedId && item.id !== id))
    void syncWishlistWithServer(resolvedId, "remove", snapshot)
  }

  const clearWishlist = () => {
    const snapshot = wishlist
    setWishlist([])
    setToastMessage("Wishlist cleared")
    if (status === "authenticated" && userId && snapshot.length > 0) {
      void Promise.all(
        snapshot.map((item) =>
          fetch(`/api/user/wishlist?packageId=${encodeURIComponent(item.id)}`, {
            method: "DELETE",
          }).catch(() => null)
        )
      )
    }
  }

  const isWishlisted = (id: string) => {
    const resolvedId = resolveWishlistPackageId(id)
    return wishlist.some((item) => item.id === resolvedId || item.id === id)
  }

  const isInWishlist = (packageId: string) => {
    return isWishlisted(packageId)
  }

  const isInCart = (packageId: string, dateId: string) => {
    const id = `${packageId}-${dateId}`
    return cart.some((item) => item.id === id)
  }

  return (
    <CartWishlistContext.Provider
      value={{
        cart,
        wishlist,
        wishlistItems: wishlist,
        addToCart,
        removeFromCart,
        updateCartTravelers,
        clearCart,
        addToWishlist,
        removeFromWishlist,
        clearWishlist,
        toggleWishlist,
        isWishlisted,
        isInWishlist,
        isInCart,
        isWishlistOpen,
        setIsWishlistOpen,
        toastMessage,
        setToastMessage,
      }}
    >
      {children}
    </CartWishlistContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartWishlistContext)
  if (!context) {
    return {
      cart: [],
      addToCart: () => false,
      removeFromCart: () => {},
      updateCartTravelers: () => {},
      clearCart: () => {},
      isInCart: () => false,
    }
  }
  return {
    cart: context.cart,
    addToCart: context.addToCart,
    removeFromCart: context.removeFromCart,
    updateCartTravelers: context.updateCartTravelers,
    clearCart: context.clearCart,
    isInCart: context.isInCart,
  }
}

export function useWishlist() {
  const context = useContext(CartWishlistContext)
  if (!context) {
    return {
      wishlist: [],
      wishlistItems: [],
      addToWishlist: () => false,
      removeFromWishlist: () => {},
      clearWishlist: () => {},
      toggleWishlist: () => {},
      isWishlisted: () => false,
      isInWishlist: () => false,
      isWishlistOpen: false,
      setIsWishlistOpen: () => {},
      toastMessage: null,
      setToastMessage: () => {},
    }
  }
  return {
    wishlist: context.wishlist,
    wishlistItems: context.wishlistItems,
    addToWishlist: context.addToWishlist,
    removeFromWishlist: context.removeFromWishlist,
    clearWishlist: context.clearWishlist,
    toggleWishlist: context.toggleWishlist,
    isWishlisted: context.isWishlisted,
    isInWishlist: context.isInWishlist,
    isWishlistOpen: context.isWishlistOpen,
    setIsWishlistOpen: context.setIsWishlistOpen,
    toastMessage: context.toastMessage,
    setToastMessage: context.setToastMessage,
  }
}
