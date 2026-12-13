import type { MetadataRoute } from "next"
import { cacheLife } from "next/cache"
import { prisma } from "@/lib/prisma"

const BASE_URL = (
  process.env.NEXT_PUBLIC_APP_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "https://travely.com")
).replace(/\/$/, "")

const STATIC_ROUTES: Array<{
  path: string
  changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]
  priority: number
}> = [
  { path: "", changeFrequency: "daily", priority: 1.0 },
  { path: "/packages", changeFrequency: "daily", priority: 0.9 },
  { path: "/stories", changeFrequency: "daily", priority: 0.8 },
  { path: "/about", changeFrequency: "monthly", priority: 0.6 },
  { path: "/contact", changeFrequency: "monthly", priority: 0.6 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.4 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.4 },
  { path: "/refund", changeFrequency: "monthly", priority: 0.5 },
]

async function getDynamicSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  "use cache"
  cacheLife("hours")

  const generatedAt = new Date()

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${BASE_URL}${route.path}`,
    lastModified: generatedAt,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }))

  try {
    const [packages, stories] = await Promise.all([
      prisma.package.findMany({
        where: { isActive: true, deletedAt: null },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: 1000,
      }),
      prisma.story.findMany({
        where: { isActive: true },
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: "desc" },
        take: 1000,
      }),
    ])

    const packageEntries: MetadataRoute.Sitemap = packages.map((pkg) => ({
      url: `${BASE_URL}/packages/${pkg.slug}`,
      lastModified: pkg.updatedAt,
      changeFrequency: "weekly",
      priority: 0.85,
    }))

    const storyEntries: MetadataRoute.Sitemap = stories.map((story) => ({
      url: `${BASE_URL}/stories/${story.slug}`,
      lastModified: story.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    }))

    return [...staticEntries, ...packageEntries, ...storyEntries]
  } catch {
    return staticEntries
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return getDynamicSitemapEntries()
}
