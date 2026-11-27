import "dotenv/config";
import { spawnSync } from "node:child_process";
import { existsSync, renameSync, rmSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is missing from .env");

const url = new URL(databaseUrl);
const executable = process.env.PG_DUMP_PATH ?? path.join(
  process.env.ProgramFiles ?? "C:\\Program Files", "PostgreSQL", "18", "bin", "pg_dump.exe",
);
if (!existsSync(executable)) throw new Error(`pg_dump.exe was not found at ${executable}`);

const output = path.resolve("prisma", "triplanka_full_dump.sql");
if (existsSync(output)) throw new Error(`Backup already exists: ${output}`);
const temporary = `${output}.tmp-${randomUUID()}`;
const environment = {
  ...process.env,
  PGHOST: url.hostname,
  PGPORT: url.port || "5432",
  PGUSER: decodeURIComponent(url.username),
  PGPASSWORD: decodeURIComponent(url.password),
};

try {
  const result = spawnSync(executable, [
    "--no-password", "--clean", "--if-exists", "--file", temporary,
    decodeURIComponent(url.pathname.slice(1)),
  ], { env: environment, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`pg_dump failed with exit code ${result.status}`);
  renameSync(temporary, output);
  console.log(`Backup saved to ${output}`);
} catch (error) {
  rmSync(temporary, { force: true });
  throw error;
}
