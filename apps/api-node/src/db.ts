import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");

/**
 * One shared connection pool. Sizes can be tuned per host with DB_POOL_MAX (default 10):
 * keep it below the database plan's connection limit, divided by the number of API instances.
 */
export const db = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    max: Math.min(50, Math.max(2, Number(process.env.DB_POOL_MAX) || 10)),
    connectionTimeoutMillis: 10_000,
    idleTimeoutMillis: 30_000,
  }),
});

/** True when the error means the database could not be reached (not a bad query). */
export function isDatabaseDown(err: unknown): boolean {
  const issue = err as { code?: string; message?: string; cause?: { code?: string } };
  const code = issue?.code ?? issue?.cause?.code ?? "";
  return ["P1001", "P1002", "P1008", "P1017", "P2024", "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "57P01", "57P03", "53300"].includes(code)
    || /Can't reach database server|Connection terminated|timeout exceeded when trying to connect|too many clients/i.test(issue?.message ?? "");
}

/** Quick check used by /api/health. */
export async function databaseReady(): Promise<boolean> {
  try { await db.$queryRaw`SELECT 1`; return true; } catch { return false; }
}
