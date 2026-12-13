import dns from "node:dns"

if (typeof dns.setDefaultResultOrder === "function") {
  dns.setDefaultResultOrder("ipv4first")
}

import { PrismaClient } from "@prisma/client"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

function createPrismaClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    transactionOptions: {
      maxWait: 10_000,
      timeout: 15_000,
    },
  })
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient()

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma
}

// Register graceful disconnect once on Node.js runtime shutdown
const globalForHandlers = globalThis as unknown as {
  __prismaShutdownRegistered?: boolean
}

if (typeof process !== "undefined" && typeof process.on === "function" && !globalForHandlers.__prismaShutdownRegistered) {
  globalForHandlers.__prismaShutdownRegistered = true
  process.on("beforeExit", () => {
    void prisma.$disconnect().catch(() => {})
  })
}
