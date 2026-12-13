import ThemeProvider from "@/components/ThemeProvider"
import type { Metadata } from "next"
import { Playfair_Display } from "next/font/google"
import "./globals.css"
import { SessionProvider } from "next-auth/react"
import { CartWishlistProvider } from "@/context/CartWishlistContext"
import Navbar from "@/components/layout/Navbar"
import MobileBottomNav from "@/components/layout/MobileBottomNav"
import AiPlannerDrawer from "@/components/layout/AiPlannerDrawer"
import LockPriceModal from "@/components/ui/LockPriceModal"
import ChatWidget from "@/components/ChatWidget"

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
})

const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://travely.com"

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Travelytrip — Discover Your Next Adventure",
    template: "%s | Travelytrip",
  },
  description: "Book curated travel packages from trusted providers across India and beyond.",
  alternates: {
    canonical: "./",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Travelytrip",
    title: "Travelytrip — Discover Your Next Adventure",
    description: "Book curated travel packages from trusted providers across India and beyond.",
    url: appUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "Travelytrip — Discover Your Next Adventure",
    description: "Book curated travel packages from trusted providers across India and beyond.",
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/logo-icon.png",
    apple: "/logo-icon.png",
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
      <body className={`${playfair.variable} antialiased overflow-x-clip w-full max-w-full pb-28 md:pb-0`}>
        <ThemeProvider>
          <SessionProvider>
            <CartWishlistProvider>
              <Navbar />
              {children}
              <MobileBottomNav />
              <AiPlannerDrawer />
              <LockPriceModal />
              <ChatWidget />
            </CartWishlistProvider>
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
