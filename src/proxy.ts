import { auth } from "@/auth"
import { NextResponse } from "next/server"
import { sanitizeCallbackUrl } from "@/lib/urlSecurity"
import { isAdminRole, isProviderRole } from "@/lib/authRoles"

export default auth((req) => {
  const isLoggedIn = !!req.auth?.user?.id
  const role = req.auth?.user?.role
  const pathname = req.nextUrl.pathname

  const isAdmin = isAdminRole(role)
  const isProviderOrAdmin = isProviderRole(role) || isAdmin

  // 1. API Route Guards (Return JSON errors, not HTML redirects)
  if (pathname.startsWith("/api/admin")) {
    if (!isLoggedIn) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    if (!isAdmin) {
      return NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 })
    }
  }

  if (pathname.startsWith("/api/provider")) {
    if (!isLoggedIn) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }
    // Allow any logged in user to submit provider application
    if (pathname !== "/api/provider/register" && !isProviderOrAdmin) {
      return NextResponse.json({ error: "Forbidden: Provider access required" }, { status: 403 })
    }
  }

  // 2. UI Page Guards (Redirect to login or home)
  const isProtectedUI = ["/account", "/profile", "/dashboard", "/provider", "/admin", "/bookings"].some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  )
  if (isProtectedUI && !isLoggedIn) {
    const loginUrl = new URL("/login", req.url)
    const safeCallback = sanitizeCallbackUrl(`${pathname}${req.nextUrl.search}`)
    loginUrl.searchParams.set("callbackUrl", safeCallback)
    return NextResponse.redirect(loginUrl)
  }

  // Not admin — redirect to home
  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && !isAdmin) {
    return NextResponse.redirect(new URL("/", req.url))
  }

  // Not provider — redirect to become-provider demo onboarding
  if (
    (pathname === "/provider" || pathname.startsWith("/provider/")) &&
    !isProviderOrAdmin
  ) {
    return NextResponse.redirect(new URL("/become-provider?prompt=demo", req.url))
  }
})

export const config = {
  matcher: [
    "/account",
    "/account/:path*",
    "/profile",
    "/profile/:path*",
    "/dashboard",
    "/dashboard/:path*",
    "/provider",
    "/provider/:path*",
    "/admin",
    "/admin/:path*",
    "/bookings",
    "/bookings/:path*",
    "/api/admin/:path*",
    "/api/provider/:path*",
  ],
}
