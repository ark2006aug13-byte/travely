import { z } from "zod"

const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/

function isPrivateOrLoopbackIp(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "").toLowerCase()

  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true
  }

  // IPv6 loopback / unspecified / link-local / unique local / IPv4-mapped
  if (
    host === "::1" ||
    host === "::" ||
    host.startsWith("fe80:") ||
    host.startsWith("fc") ||
    host.startsWith("fd")
  ) {
    return true
  }

  const ipv4MappedMatch = host.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/)
  const candidateIpv4 = ipv4MappedMatch ? ipv4MappedMatch[1] : host

  // Reject numeric/octal/hex obfuscated single-label hosts (e.g. 2130706433, 0x7f000001)
  if (/^(0x[0-9a-f]+|\d+)$/i.test(candidateIpv4)) {
    return true
  }

  const ipv4Match = candidateIpv4.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (!ipv4Match) {
    return false
  }

  const octets = ipv4Match.slice(1).map((part) => Number(part))
  if (octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) {
    return true
  }

  const [a, b] = octets
  if (a === 0 || a === 10 || a === 127) return true
  if (a === 169 && b === 254) return true
  if (a === 172 && b >= 16 && b <= 31) return true
  if (a === 192 && b === 168) return true
  if (a === 100 && b >= 64 && b <= 127) return true
  if (a >= 224) return true

  return false
}

/**
 * Ensures redirect callback URLs are strict local relative paths (no open redirects).
 */
export function sanitizeCallbackUrl(url: string | null | undefined, fallback = "/"): string {
  if (!url || typeof url !== "string") return fallback

  const trimmed = url.trim()
  if (
    !trimmed ||
    CONTROL_CHAR_REGEX.test(trimmed) ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\")
  ) {
    return fallback
  }

  try {
    const parsed = new URL(trimmed, "https://travely.local")
    if (parsed.origin !== "https://travely.local") {
      return fallback
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return fallback
  }
}

/**
 * Validates that a media URL is either a safe local path starting with "/"
 * or a public HTTPS URL (blocking javascript:, data:, localhost, and private/loopback IPs).
 */
export function isSafeMediaUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== "string") return false
  const trimmed = rawUrl.trim()
  if (!trimmed || trimmed.length > 2048 || CONTROL_CHAR_REGEX.test(trimmed)) {
    return false
  }

  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//") && !trimmed.includes("\\")
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== "https:") {
      return false
    }
    if (parsed.username || parsed.password) {
      return false
    }
    if (!parsed.hostname || isPrivateOrLoopbackIp(parsed.hostname)) {
      return false
    }
    return true
  } catch {
    return false
  }
}

export const safeMediaUrlSchema = z
  .string()
  .trim()
  .min(1, "Media URL is required")
  .max(2048, "Media URL is too long")
  .refine(isSafeMediaUrl, {
    message: "Invalid or unsafe media URL. Use a relative path or public HTTPS URL.",
  })
