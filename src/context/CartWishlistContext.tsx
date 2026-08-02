"use client"

import React, { createContext, useContext, useState, useEffect } from "react"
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

export interface WishlistItem {
  id: string
  title: string
  slug: string
  image: string
  destination: string
  pricePerPerson: number
  durationDays: number
  avgRating: number
}

interface CartWishlistContextType {
  cart: CartItem[]
  wishlist: WishlistItem[]
  addToCart: (item: Omit<CartItem, "id">) => void
  removeFromCart: (id: string) => void
  updateCartTravelers: (id: string, travelers: number) => void
  clearCart: () => void
  addToWishlist: (item: WishlistItem) => void
  removeFromWishlist: (id: string) => void
  isInWishlist: (packageId: string) => boolean
  isInCart: (packageId: string, dateId: string) => boolean
}

const CartWishlistContext = createContext<CartWishlistContextType | undefined>(undefined)

export function CartWishlistProvider({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession()
  const userId = session?.user?.id

  const [cart, setCart] = useState<CartItem[]>([])
  const [wishlist, setWishlist] = useState<WishlistItem[]>([])
  const [isHydrated, setIsHydrated] = useState(false)

  // Load from localStorage on session change (strictly partitioned by userId)
  useEffect(() => {
    if (status === "loading") return
    
    if (status === "unauthenticated" || !userId) {
      setCart([])
      setWishlist([])
      setIsHydrated(true)
      return
    }

    try {
      const storedCart = localStorage.getItem(`travely_cart_${userId}`)
      const storedWishlist = localStorage.getItem(`travely_wishlist_${userId}`)
      if (storedCart) setCart(JSON.parse(storedCart))
      else setCart([])
      
      if (storedWishlist) setWishlist(JSON.parse(storedWishlist))
      else setWishlist([])
    } catch (e) {
      console.error("Failed to load cart/wishlist from localStorage", e)
    }
    setIsHydrated(true)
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

  // Persist wishlist to localStorage (partitioned by userId)
  useEffect(() => {
    if (!isHydrated || !userId) return
    try {
      localStorage.setItem(`travely_wishlist_${userId}`, JSON.stringify(wishlist))
    } catch (e) {
      console.error("Failed to save wishlist to localStorage", e)
    }
  }, [wishlist, isHydrated, userId])

  const addToCart = (item: Omit<CartItem, "id">) => {
    if (!userId) return // block adding to cart if logged out
    const id = `${item.packageId}-${item.selectedDateId}`
    setCart((prev) => {
      const existing = prev.find((i) => i.id === id)
      if (existing) {
        return prev.map((i) => (i.id === id ? { ...i, travelers: i.travelers + item.travelers } : i))
      }
      return [...prev, { ...item, id }]
    })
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

  const addToWishlist = (item: WishlistItem) => {
    if (!userId) return // block adding to wishlist if logged out
    setWishlist((prev) => {
      if (prev.some((i) => i.id === item.id)) return prev
      return [...prev, item]
    })
  }

  const removeFromWishlist = (id: string) => {
    setWishlist((prev) => prev.filter((item) => item.id !== id))
  }

  const isInWishlist = (packageId: string) => {
    return wishlist.some((item) => item.id === packageId)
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
        addToCart,
        removeFromCart,
        updateCartTravelers,
        clearCart,
        addToWishlist,
        removeFromWishlist,
        isInWishlist,
        isInCart,
      }}
    >
      {children}
    </CartWishlistContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartWishlistContext)
  if (context === undefined) {
    throw new Error("useCart must be used within a CartWishlistProvider")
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
  if (context === undefined) {
    throw new Error("useWishlist must be used within a CartWishlistProvider")
  }
  return {
    wishlist: context.wishlist,
    addToWishlist: context.addToWishlist,
    removeFromWishlist: context.removeFromWishlist,
    isInWishlist: context.isInWishlist,
  }
}
