# Lanka Trip Studio — PostgreSQL Database Backup & Restore Guide

All database schema and full-data backup files for `trip_lanka_db` are stored in `apps/api-node/prisma/`:

- **`schema.prisma`** — Active Prisma schema introspected from `trip_lanka_db` for the Node.js + Express backend (`apps/api-node`).
- **`triplanka_full_dump.sql`** — Complete PostgreSQL schema + seed data dump (users, roles, cities, activities, agencies, listings).
- **`schema.sql`** — Structure-only SQL schema backup.

---

## 1. Restore Database from Scratch (New Teammate Setup)

### Option A: Using `psql` in PowerShell (Windows)
1. Create an empty database named `trip_lanka_db` in PostgreSQL (via pgAdmin 4 or `createdb -U postgres trip_lanka_db`).
2. Run the full dump restore from the repository root (`Trip Lanka`):
   ```powershell
   $psql = Get-ChildItem "C:\Program Files\PostgreSQL\*\bin\psql.exe" | Select-Object -Last 1 -ExpandProperty FullName
   & $psql -U postgres -d trip_lanka_db -f "apps\api-node\prisma\triplanka_full_dump.sql"