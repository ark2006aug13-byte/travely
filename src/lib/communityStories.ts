import crypto from "crypto"
import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { isUserAdmin } from "@/lib/providerAuth"

export interface StoryMedia {
  type: "image" | "video"
  url: string
}

export interface CommunityStory {
  id: string
  slug?: string
  userId?: string
  userName: string
  userAvatar: string
  userBio?: string
  userBadge: "Verified Traveler" | "Local Guide"
  location: string
  media: StoryMedia[]
  caption: string
  packageRefId?: string
  packageSlug?: string
  packageTitle?: string
  packagePrice?: number
  likesCount: number
  isLiked?: boolean
  commentsCount: number
  savedCount: number
  createdAt: string
  tags?: string[]
  budget?: string
  localTip?: string
}

export interface UserProfileData {
  userId: string
  userName: string
  userAvatar: string
  userBio: string
  userBadge: "Verified Traveler" | "Local Guide"
  stats: {
    storiesCount: number
    placesExplored: number
    likesReceived: number
    followersCount: number
    isFollowing: boolean
  }
  stories: CommunityStory[]
}

export interface StoryComment {
  id: string
  storyId: string
  userId: string
  userName: string
  userAvatar: string
  text: string
  createdAt: string
}

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120&h=120&fit=crop"

const storyInclude = {
  author: {
    select: {
      id: true,
      name: true,
      image: true,
      bio: true,
    },
  },
  provider: {
    select: {
      id: true,
      userId: true,
      businessName: true,
      logo: true,
    },
  },
  package: {
    select: {
      id: true,
      slug: true,
      title: true,
      destination: true,
      country: true,
      pricePerPerson: true,
    },
  },
} satisfies Prisma.StoryInclude

type StoryWithRelations = Prisma.StoryGetPayload<{
  include: typeof storyInclude
}>

const MAX_STORY_DATA_URL_LENGTH = 5 * 1024 * 1024 // 5MB
const SAFE_IMAGE_DATA_URL_REGEX =
  /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/]+=*$/i
const SAFE_VIDEO_DATA_URL_REGEX =
  /^data:video\/(mp4|webm);base64,[A-Za-z0-9+/]+=*$/i
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/

export function isSafeStoryMediaUrl(
  rawUrl: string,
  expectedType?: "image" | "video"
): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false
  const trimmed = rawUrl.trim()
  if (!trimmed || CONTROL_CHAR_REGEX.test(trimmed)) return false

  if (trimmed.startsWith("/")) {
    return trimmed.length <= 2048 && !trimmed.startsWith("//") && !trimmed.includes("\\")
  }

  if (trimmed.toLowerCase().startsWith("data:")) {
    if (trimmed.length > MAX_STORY_DATA_URL_LENGTH) return false
    if (expectedType === "video") {
      return SAFE_VIDEO_DATA_URL_REGEX.test(trimmed)
    }
    if (expectedType === "image") {
      return SAFE_IMAGE_DATA_URL_REGEX.test(trimmed)
    }
    return SAFE_IMAGE_DATA_URL_REGEX.test(trimmed) || SAFE_VIDEO_DATA_URL_REGEX.test(trimmed)
  }

  if (trimmed.length > 2048) return false
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false
    }
    if (parsed.username || parsed.password || !parsed.hostname) {
      return false
    }
    return true
  } catch {
    return false
  }
}

function normalizeStoryMedia(row: StoryWithRelations): StoryMedia[] {
  if (Array.isArray(row.media)) {
    const parsed: StoryMedia[] = []
    for (const item of row.media) {
      if (
        item &&
        typeof item === "object" &&
        !Array.isArray(item) &&
        typeof item.url === "string" &&
        item.url.trim().length > 0
      ) {
        const mediaType = item.type === "video" ? "video" : "image"
        if (isSafeStoryMediaUrl(item.url, mediaType)) {
          parsed.push({
            type: mediaType,
            url: item.url.trim(),
          })
        }
      }
    }
    if (parsed.length > 0) return parsed
  }

  const urls = Array.from(
    new Set(
      [row.coverImage, ...(row.images || [])].filter(
        (u) => Boolean(u && u.trim()) && isSafeStoryMediaUrl(u)
      )
    )
  )
  return urls.map((url) => ({ type: "image" as const, url: url.trim() }))
}

function mapStoryRecord(
  row: StoryWithRelations,
  likedStoryIds?: Set<string>
): CommunityStory {
  const location =
    row.location?.trim() ||
    (row.package ? `${row.package.destination}, ${row.package.country}` : "India")

  return {
    id: row.id,
    slug: row.slug,
    userId: row.authorId || row.provider?.userId || row.providerId || undefined,
    userName: row.author?.name || row.provider?.businessName || "Travelytrip Explorer",
    userAvatar: row.author?.image || row.provider?.logo || DEFAULT_AVATAR,
    userBio: row.author?.bio || undefined,
    userBadge: row.userBadge === "Local Guide" ? "Local Guide" : "Verified Traveler",
    location,
    media: normalizeStoryMedia(row),
    caption: row.content || row.excerpt || row.title,
    packageRefId: row.packageId || undefined,
    packageSlug: row.package?.slug || undefined,
    packageTitle: row.package?.title || undefined,
    packagePrice: row.package ? Number(row.package.pricePerPerson) : undefined,
    likesCount: row.likesCount,
    isLiked: likedStoryIds ? likedStoryIds.has(row.id) : false,
    commentsCount: row.commentsCount,
    savedCount: row.savedCount,
    createdAt: row.createdAt.toISOString(),
    tags: row.tags || [],
    budget: row.budget || undefined,
    localTip: row.localTip || undefined,
  }
}

/**
 * Match location string to an existing Travelytrip Package in PostgreSQL
 */
export async function matchPackageToLocation(location: string): Promise<{
  packageRefId?: string
  packageSlug?: string
  packageTitle?: string
  packagePrice?: number
}> {
  if (!location || !location.trim()) return {}

  const packages = await prisma.package.findMany({
    where: {
      isActive: true,
      deletedAt: null,
      moderationStatus: "APPROVED",
      provider: { status: "VERIFIED" },
    },
    select: {
      id: true,
      slug: true,
      title: true,
      destination: true,
      country: true,
      description: true,
      pricePerPerson: true,
    },
    take: 100,
  })

  const locLower = location.toLowerCase().trim()
  const locParts = locLower
    .split(/[,/&-]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2)

  let matched = packages.find((p) => {
    const dest = p.destination.toLowerCase()
    const country = p.country.toLowerCase()
    const title = p.title.toLowerCase()
    const slug = p.slug.toLowerCase()

    return (
      locLower.includes(dest) ||
      dest.includes(locLower) ||
      locLower.includes(country) ||
      country.includes(locLower) ||
      locParts.some((part) => title.includes(part) || dest.includes(part) || slug.includes(part))
    )
  })

  if (!matched) {
    const locWords = locLower
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3)

    matched = packages.find((p) => {
      const combined = `${p.title} ${p.destination} ${p.country} ${p.description}`.toLowerCase()
      return locWords.some((w) => combined.includes(w))
    })
  }

  if (matched) {
    return {
      packageRefId: matched.id,
      packageSlug: matched.slug,
      packageTitle: matched.title,
      packagePrice: Number(matched.pricePerPerson),
    }
  }

  return {}
}

export async function fetchCommunityStories(options?: {
  page?: number
  limit?: number
  sort?: "latest" | "trending"
  search?: string
  currentUserId?: string | null
}): Promise<{
  stories: CommunityStory[]
  total: number
  page: number
  totalPages: number
}> {
  const page = Math.max(1, options?.page || 1)
  const limit = Math.min(100, Math.max(1, options?.limit || 10))
  const sort = options?.sort || "latest"
  const search = options?.search?.trim()

  const where: Prisma.StoryWhereInput = {
    isActive: true,
    ...(search
      ? {
          OR: [
            { location: { contains: search, mode: "insensitive" } },
            { content: { contains: search, mode: "insensitive" } },
            { title: { contains: search, mode: "insensitive" } },
            { author: { name: { contains: search, mode: "insensitive" } } },
            { provider: { businessName: { contains: search, mode: "insensitive" } } },
            { package: { title: { contains: search, mode: "insensitive" } } },
            { tags: { has: search } },
          ],
        }
      : {}),
  }

  const orderBy: Prisma.StoryOrderByWithRelationInput[] =
    sort === "trending"
      ? [{ likesCount: "desc" }, { createdAt: "desc" }]
      : [{ createdAt: "desc" }]

  const [total, rows] = await Promise.all([
    prisma.story.count({ where }),
    prisma.story.findMany({
      where,
      include: storyInclude,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
    }),
  ])

  let likedStoryIds: Set<string> | undefined
  if (options?.currentUserId && rows.length > 0) {
    const likes = await prisma.storyLike.findMany({
      where: {
        userId: options.currentUserId,
        storyId: { in: rows.map((r) => r.id) },
      },
      select: { storyId: true },
    })
    likedStoryIds = new Set(likes.map((l) => l.storyId))
  }

  const totalPages = Math.ceil(total / limit) || 1
  return {
    stories: rows.map((r) => mapStoryRecord(r, likedStoryIds)),
    total,
    page,
    totalPages,
  }
}

function buildStorySlug(location: string, caption: string): string {
  const base = (location || caption || "travel-story")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 48)
  const suffix = crypto.randomBytes(3).toString("hex")
  return `${base || "travel-story"}-${suffix}`
}

export async function createCommunityStory(payload: {
  userId: string
  userBadge?: "Verified Traveler" | "Local Guide"
  location: string
  media: StoryMedia[]
  caption: string
  title?: string
  packageRefId?: string
  budget?: string
  localTip?: string
  tags?: string[]
}): Promise<CommunityStory> {
  let resolvedPackageId: string | null = null

  if (payload.packageRefId) {
    const pkg = await prisma.package.findFirst({
      where: {
        OR: [{ id: payload.packageRefId }, { slug: payload.packageRefId }],
        isActive: true,
        deletedAt: null,
        moderationStatus: "APPROVED",
        provider: { status: "VERIFIED" },
      },
      select: { id: true },
    })
    if (pkg) resolvedPackageId = pkg.id
  }

  if (!resolvedPackageId) {
    const matched = await matchPackageToLocation(payload.location)
    if (matched.packageRefId) resolvedPackageId = matched.packageRefId
  }

  const safeMedia: StoryMedia[] = payload.media
    .map((m) => ({
      type: (m.type === "video" ? "video" : "image") as "image" | "video",
      url: m.url.trim(),
    }))
    .filter((m) => isSafeStoryMediaUrl(m.url, m.type))

  if (safeMedia.length === 0) {
    throw new Error("At least one valid photo or video URL is required")
  }

  const cleanCaption = payload.caption.trim()
  const cleanLocation = payload.location.trim()
  const derivedTitle =
    payload.title?.trim() ||
    `${cleanLocation.split(",")[0].trim()} — ${cleanCaption.slice(0, 60)}${cleanCaption.length > 60 ? "..." : ""}`
  const excerpt = cleanCaption.slice(0, 180)
  const coverImage = safeMedia[0].url
  const images = safeMedia.filter((m) => m.type === "image").map((m) => m.url)
  const tags =
    payload.tags && payload.tags.length > 0
      ? payload.tags
      : [cleanLocation.split(",")[0].trim().replace(/\s+/g, "")].filter(Boolean)

  const created = await prisma.story.create({
    data: {
      authorId: payload.userId,
      packageId: resolvedPackageId,
      title: derivedTitle,
      slug: buildStorySlug(cleanLocation, cleanCaption),
      coverImage,
      excerpt,
      content: cleanCaption,
      images,
      media: safeMedia as unknown as Prisma.InputJsonValue,
      location: cleanLocation,
      tags,
      budget: payload.budget?.trim() || null,
      localTip: payload.localTip?.trim() || null,
      userBadge: payload.userBadge === "Local Guide" ? "Local Guide" : "Verified Traveler",
      isActive: true,
    },
    include: storyInclude,
  })

  return mapStoryRecord(created)
}

/**
 * Update an existing story with strict author/provider/admin ownership verification
 */
export async function updateCommunityStory(
  storyId: string,
  payload: {
    location?: string
    caption?: string
    budget?: string
    localTip?: string
    tags?: string[]
  },
  requestingUserId: string,
  requestingUserRole: string = "USER",
  requestingUserEmail?: string | null
): Promise<{ success: boolean; story?: CommunityStory; error?: string; status: number }> {
  const existing = await prisma.story.findUnique({
    where: { id: storyId },
    include: {
      provider: { select: { userId: true } },
    },
  })

  if (!existing) {
    return { success: false, error: "Story not found", status: 404 }
  }

  const isOwner =
    existing.authorId === requestingUserId ||
    existing.provider?.userId === requestingUserId ||
    isUserAdmin(requestingUserRole, requestingUserEmail)

  if (!isOwner) {
    return {
      success: false,
      error: "You are not authorized to edit this story",
      status: 403,
    }
  }

  const updateData: Prisma.StoryUpdateInput = {}

  if (payload.location !== undefined && payload.location.trim()) {
    const nextLoc = payload.location.trim()
    updateData.location = nextLoc
    if (nextLoc !== existing.location) {
      const matched = await matchPackageToLocation(nextLoc)
      if (matched.packageRefId) {
        updateData.package = { connect: { id: matched.packageRefId } }
      }
    }
  }

  if (payload.caption !== undefined) {
    const cleanCaption = payload.caption.trim()
    updateData.content = cleanCaption
    updateData.excerpt = cleanCaption.slice(0, 180)
  }

  if (payload.budget !== undefined) {
    updateData.budget = payload.budget.trim() || null
  }

  if (payload.localTip !== undefined) {
    updateData.localTip = payload.localTip.trim() || null
  }

  if (payload.tags) {
    updateData.tags = payload.tags
  }

  const updated = await prisma.story.update({
    where: { id: storyId },
    data: updateData,
    include: storyInclude,
  })

  const likeExists = await prisma.storyLike.findUnique({
    where: { storyId_userId: { storyId, userId: requestingUserId } },
    select: { id: true },
  })

  return {
    success: true,
    story: mapStoryRecord(updated, likeExists ? new Set([storyId]) : undefined),
    status: 200,
  }
}

export async function toggleStoryLike(
  storyId: string,
  userId: string
): Promise<{ success: boolean; likesCount: number; isLiked: boolean }> {
  return await prisma.$transaction(async (tx) => {
    const story = await tx.story.findFirst({
      where: { id: storyId, isActive: true },
      select: { id: true },
    })

    if (!story) {
      return { success: false, likesCount: 0, isLiked: false }
    }

    const existing = await tx.storyLike.findUnique({
      where: { storyId_userId: { storyId, userId } },
      select: { id: true },
    })

    let isLiked = false
    if (existing) {
      await tx.storyLike.delete({ where: { id: existing.id } })
      isLiked = false
    } else {
      await tx.storyLike.create({
        data: { storyId, userId },
      })
      isLiked = true
    }

    const exactCount = await tx.storyLike.count({
      where: { storyId },
    })

    await tx.story.update({
      where: { id: storyId },
      data: { likesCount: exactCount },
    })

    return {
      success: true,
      likesCount: exactCount,
      isLiked,
    }
  })
}

/**
 * Delete a story with strict author/provider/admin authorization check
 */
export async function deleteCommunityStory(
  storyId: string,
  requestingUserId: string,
  requestingUserRole: string = "USER",
  requestingUserEmail?: string | null
): Promise<{ success: boolean; error?: string; status: number }> {
  const existing = await prisma.story.findUnique({
    where: { id: storyId },
    include: {
      provider: { select: { userId: true } },
    },
  })

  if (!existing) {
    return { success: false, error: "Story not found", status: 404 }
  }

  const isOwner =
    existing.authorId === requestingUserId ||
    existing.provider?.userId === requestingUserId ||
    isUserAdmin(requestingUserRole, requestingUserEmail)

  if (!isOwner) {
    return {
      success: false,
      error: "You are not authorized to delete this story. Only the original author can delete their post.",
      status: 403,
    }
  }

  await prisma.story.delete({ where: { id: storyId } })
  return { success: true, status: 200 }
}

/**
 * Resolve target user by ID or friendly alias/name
 */
async function resolveTargetUser(userIdOrName: string) {
  const trimmed = userIdOrName.trim()
  if (!trimmed) return null

  const byId = await prisma.user.findFirst({
    where: { id: trimmed, deletedAt: null },
    select: { id: true, name: true, image: true, bio: true },
  })
  if (byId) return byId

  const normalizedName = trimmed.startsWith("user-")
    ? trimmed.replace(/^user-/, "").replace(/-/g, " ").trim()
    : trimmed
  if (!normalizedName) return null

  return prisma.user.findFirst({
    where: {
      deletedAt: null,
      name: { equals: normalizedName, mode: "insensitive" },
    },
    select: { id: true, name: true, image: true, bio: true },
  })
}

/**
 * Get User Profile Data & Aggregate Stats from PostgreSQL
 */
export async function getUserProfile(
  userId: string,
  currentUserId?: string | null
): Promise<UserProfileData | null> {
  if (userId === "current-user" && !currentUserId) {
    return null
  }
  const effectiveLookup =
    userId === "current-user" && currentUserId ? currentUserId : userId

  const targetUser = await resolveTargetUser(effectiveLookup)
  if (!targetUser) return null

  const [rows, followersCount, followRow] = await Promise.all([
    prisma.story.findMany({
      where: {
        isActive: true,
        OR: [
          { authorId: targetUser.id },
          { provider: { userId: targetUser.id } },
        ],
      },
      include: storyInclude,
      orderBy: { createdAt: "desc" },
    }),
    prisma.userFollow.count({
      where: { followingId: targetUser.id },
    }),
    currentUserId && currentUserId !== targetUser.id
      ? prisma.userFollow.findUnique({
          where: {
            followerId_followingId: {
              followerId: currentUserId,
              followingId: targetUser.id,
            },
          },
          select: { id: true },
        })
      : Promise.resolve(null),
  ])

  let likedIds: Set<string> | undefined
  if (currentUserId && rows.length > 0) {
    const likes = await prisma.storyLike.findMany({
      where: {
        userId: currentUserId,
        storyId: { in: rows.map((r) => r.id) },
      },
      select: { storyId: true },
    })
    likedIds = new Set(likes.map((l) => l.storyId))
  }

  const stories = rows.map((r) => mapStoryRecord(r, likedIds))
  const uniquePlaces = new Set(
    stories.map((s) => s.location.toLowerCase()).filter(Boolean)
  ).size
  const totalLikes = stories.reduce((acc, s) => acc + s.likesCount, 0)

  return {
    userId: targetUser.id,
    userName: targetUser.name || "Travelytrip Explorer",
    userAvatar: targetUser.image || DEFAULT_AVATAR,
    userBio:
      targetUser.bio ||
      "Passionate traveler sharing community journeys on Travelytrip.",
    userBadge: stories[0]?.userBadge || "Verified Traveler",
    stats: {
      storiesCount: stories.length,
      placesExplored: uniquePlaces,
      likesReceived: totalLikes,
      followersCount,
      isFollowing: Boolean(followRow),
    },
    stories,
  }
}

/**
 * Toggle Follow / Unfollow state for a user in PostgreSQL
 */
export async function toggleUserFollow(
  targetUserId: string,
  currentUserId: string
): Promise<{
  success: boolean
  isFollowing: boolean
  followersCount: number
  error?: string
  status?: number
}> {
  const targetUser = await resolveTargetUser(targetUserId)
  if (!targetUser) {
    return {
      success: false,
      isFollowing: false,
      followersCount: 0,
      error: "User not found",
      status: 404,
    }
  }

  if (targetUser.id === currentUserId) {
    return {
      success: false,
      isFollowing: false,
      followersCount: 0,
      error: "You cannot follow yourself",
      status: 400,
    }
  }

  const existing = await prisma.userFollow.findUnique({
    where: {
      followerId_followingId: {
        followerId: currentUserId,
        followingId: targetUser.id,
      },
    },
    select: { id: true },
  })

  let isFollowing = false
  if (existing) {
    await prisma.userFollow.delete({ where: { id: existing.id } })
    isFollowing = false
  } else {
    await prisma.userFollow.create({
      data: {
        followerId: currentUserId,
        followingId: targetUser.id,
      },
    })
    isFollowing = true
  }

  const followersCount = await prisma.userFollow.count({
    where: { followingId: targetUser.id },
  })

  return {
    success: true,
    isFollowing,
    followersCount,
  }
}

/**
 * Comments API: Get Comments for a story from PostgreSQL
 */
export async function getStoryComments(storyId: string): Promise<StoryComment[] | null> {
  const story = await prisma.story.findFirst({
    where: { id: storyId, isActive: true },
    select: { id: true },
  })
  if (!story) return null

  const rows = await prisma.storyComment.findMany({
    where: { storyId },
    include: {
      user: {
        select: { id: true, name: true, image: true },
      },
    },
    orderBy: { createdAt: "asc" },
  })

  return rows.map((r) => ({
    id: r.id,
    storyId: r.storyId,
    userId: r.userId,
    userName: r.user.name || "Traveler",
    userAvatar: r.user.image || DEFAULT_AVATAR,
    text: r.text,
    createdAt: r.createdAt.toISOString(),
  }))
}

/**
 * Comments API: Add Comment to a story in PostgreSQL
 */
export async function addStoryComment(payload: {
  storyId: string
  userId: string
  text: string
}): Promise<StoryComment | null> {
  const comment = await prisma.$transaction(async (tx) => {
    const story = await tx.story.findFirst({
      where: { id: payload.storyId, isActive: true },
      select: { id: true },
    })
    if (!story) return null

    const created = await tx.storyComment.create({
      data: {
        storyId: payload.storyId,
        userId: payload.userId,
        text: payload.text.trim(),
      },
      include: {
        user: {
          select: { id: true, name: true, image: true },
        },
      },
    })

    const exactCommentsCount = await tx.storyComment.count({
      where: { storyId: payload.storyId },
    })

    await tx.story.update({
      where: { id: payload.storyId },
      data: { commentsCount: exactCommentsCount },
    })

    return created
  })

  if (!comment) return null

  return {
    id: comment.id,
    storyId: comment.storyId,
    userId: comment.userId,
    userName: comment.user.name || "Traveler",
    userAvatar: comment.user.image || DEFAULT_AVATAR,
    text: comment.text,
    createdAt: comment.createdAt.toISOString(),
  }
}
