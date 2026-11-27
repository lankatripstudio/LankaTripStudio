import "dotenv/config";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is missing from .env");

const url = new URL(databaseUrl);
const executable = process.env.PG_DUMP_PATH ?? path.join(
  process.env.ProgramFiles ?? "C:\\Program Files", "PostgreSQL", "18", "bin", "pg_dump.exe",
);
if (!existsSync(executable)) throw new Error(`pg_dump.exe was not found at ${executable}`);

const schemaOnly = process.argv.includes("--schema-only");
const output = schemaOnly
  ? path.resolve("prisma", "database", "schema.sql")
  : path.resolve("prisma", "triplanka_full_dump.sql");
if (!schemaOnly && existsSync(output)) throw new Error(`Backup already exists: ${output}`);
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
    ...(schemaOnly ? ["--schema-only", "--no-owner", "--no-privileges"] : []),
    decodeURIComponent(url.pathname.slice(1)),
  ], { env: environment, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`pg_dump failed with exit code ${result.status}`);
  if (schemaOnly) {
    writeFileSync(output, `${readFileSync(temporary, "utf8").trimEnd()}\n`);
    rmSync(temporary);
  } else {
    renameSync(temporary, output);
  }
  console.log(`${schemaOnly ? "Schema" : "Backup"} saved to ${output}`);
} catch (error) {
  rmSync(temporary, { force: true });
  throw error;
}
