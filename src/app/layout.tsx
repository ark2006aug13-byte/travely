import ThemeProvider from "@/components/ThemeProvider"
import type { Metadata } from "next"
import { Playfair_Display } from "next/font/google"
import "./globals.css"
import { SessionProvider } from "next-auth/react"
import { CartWishlistProvider } from "@/context/CartWishlistContext"
import Navbar from "@/components/layout/Navbar"
import ChatWidget from "@/components/ChatWidget"

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
})

export const metadata: Metadata = {
  title: "Travely — Discover Your Next Adventure",
  description: "Book curated travel packages from trusted providers across India and beyond.",
  icons: {
    icon: "/travely-logo.png",
  },
}

export const unstable_instant = false

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${playfair.variable} antialiased`}>
        <ThemeProvider>
          <SessionProvider>
            <CartWishlistProvider>
              <Navbar />
              {children}
              <ChatWidget />
            </CartWishlistProvider>
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
