import type { MetadataRoute } from "next"

const BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "https://travely.com")
).replace(/\/$/, "")

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/provider",
          "/provider/",
          "/profile",
          "/profile/",
          "/dashboard",
          "/dashboard/",
          "/api/",
          "/login",
          "/signup",
          "/packages/*/book",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  }
}
