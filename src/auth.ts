import dns from "node:dns"
if (dns && typeof dns.setDefaultResultOrder === "function") {
  dns.setDefaultResultOrder("ipv4first")
}

import { prisma } from "@/lib/prisma"
import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import GoogleProvider from "next-auth/providers/google"
import CredentialsProvider from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { z } from "zod"
import { sanitizeCallbackUrl } from "@/lib/urlSecurity"

const credentialsSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6),
})

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      authorization: {
        url: "https://accounts.google.com/o/oauth2/v2/auth",
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
        },
      },
      token: "https://oauth2.googleapis.com/token",
      userinfo: "https://openidconnect.googleapis.com/v1/userinfo",
    }),
    CredentialsProvider({
      id: "credentials",
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials)
        if (!parsed.success) return null

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        })

        if (!user || !user.password || user.deletedAt) return null

        const passwordMatch = await bcrypt.compare(
          parsed.data.password,
          user.password
        )
        if (!passwordMatch) return null

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        }
      },
    }),
    CredentialsProvider({
      id: "phone-otp",
      name: "Phone OTP",
      credentials: {
        userId: { label: "User ID", type: "text" },
        token: { label: "Token", type: "text" },
      },
      async authorize(credentials) {
        if (!credentials?.userId || !credentials?.token) return null

        // Atomically consume single-use token inside a transaction to prevent replay races
        const user = await prisma.$transaction(async (tx) => {
          const deleted = await tx.verificationToken.deleteMany({
            where: {
              token: credentials.token as string,
              identifier: `phone-auth:${credentials.userId}`,
              expires: { gte: new Date() },
            },
          })

          if (deleted.count === 0) {
            return null
          }

          return tx.user.findUnique({
            where: { id: credentials.userId as string },
          })
        })

        if (!user || user.deletedAt) return null

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
        }
      },
    }),
  ],
  callbacks: {
    async redirect({ url, baseUrl }) {
      if (url.startsWith("/")) {
        return `${baseUrl}${sanitizeCallbackUrl(url)}`
      }
      try {
        const parsed = new URL(url)
        if (parsed.origin === baseUrl) {
          return url
        }
      } catch {
        // Fallback to baseUrl
      }
      return baseUrl
    },
    async signIn({ user }) {
      if (!user?.id) return true
      try {
        const dbUser = await prisma.user.findUnique({
          where: { id: user.id },
          select: { deletedAt: true },
        })
        if (dbUser?.deletedAt) {
          return false
        }
      } catch {
        // Allow on transient lookup error if user wasn't created yet
      }
      return true
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string
        token.role = (user as { role?: string }).role ?? "USER"
        token.loginAt = Date.now()
        if (user.name) token.name = user.name
        if (user.email) token.email = user.email
        if (user.image) token.picture = user.image
      }
      // Safely fetch fresh role, name, email, deletion status, and session revocation from DB
      if (token.id) {
        try {
          const [dbUser, revocationMarker] = await Promise.all([
            prisma.user.findUnique({
              where: { id: token.id as string },
              select: { role: true, name: true, email: true, image: true, deletedAt: true },
            }),
            !user
              ? prisma.verificationToken.findFirst({
                  where: { identifier: `session-revoked:${token.id}` },
                  orderBy: { expires: "desc" },
                })
              : Promise.resolve(null),
          ])

          if (!dbUser || dbUser.deletedAt) {
            delete (token as { id?: string }).id
            delete (token as { role?: string }).role
            token.deleted = true
            return token
          }

          if (revocationMarker) {
            const tsStr = revocationMarker.token.split(":").pop()
            const revokedTs = tsStr ? Number(tsStr) : NaN
            const tokenLoginAt = (token as { loginAt?: unknown }).loginAt
            const tokenIat = (token as { iat?: unknown }).iat
            const issuedAtMs =
              typeof tokenLoginAt === "number"
                ? tokenLoginAt
                : typeof tokenIat === "number"
                  ? tokenIat * 1000
                  : null
            if (Number.isFinite(revokedTs) && issuedAtMs !== null && issuedAtMs < revokedTs) {
              delete (token as { id?: string }).id
              delete (token as { role?: string }).role
              token.deleted = true
              return token
            }
          }

          token.deleted = false
          token.role = dbUser.role
          if (dbUser.name) token.name = dbUser.name
          if (dbUser.email) token.email = dbUser.email
          if (dbUser.image) token.picture = dbUser.image
        } catch (error) {
          console.warn("Could not refresh user role from DB in jwt callback:", error)
        }
      }
      return token
    },
    async session({ session, token }) {
      if (token?.deleted || !token?.id) {
        return { ...session, user: undefined as unknown as typeof session.user }
      }
      if (token && session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        if (token.name) session.user.name = token.name as string
        if (token.email) session.user.email = token.email as string
        if (token.picture) session.user.image = token.picture as string
      }
      return session
    },
  },
})