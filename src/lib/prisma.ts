import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Returns true only when a PostgreSQL DATABASE_URL is configured.
 * Prevents crashes on Vercel when DATABASE_URL is absent or still pointing to a legacy file: URL.
 */
export function hasDatabaseUrl(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

export function getPrismaClient(): PrismaClient | null {
  if (!hasDatabaseUrl()) return null;
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
    });
  }
  return globalForPrisma.prisma;
}

/**
 * Backwards-compatible export for CLI scripts (e.g. prisma/seed.ts).
 * Prefer `getPrismaClient()` + `hasDatabaseUrl()` in runtime routes.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrismaClient();
    if (!client) {
      throw new Error(
        "DATABASE_URL is not configured with a PostgreSQL connection string."
      );
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (client as any)[prop];
  },
});
