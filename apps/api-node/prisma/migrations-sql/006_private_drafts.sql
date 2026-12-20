-- Saved trips are private: a secret key for guests, an owner for signed-in travellers (safe to run more than once).
ALTER TABLE "trip_drafts" ADD COLUMN IF NOT EXISTS "accessKeyHash" text NOT NULL DEFAULT '';
ALTER TABLE "trip_drafts" ADD COLUMN IF NOT EXISTS "ownerUserId" uuid;
CREATE INDEX IF NOT EXISTS "IX_trip_drafts_owner" ON "trip_drafts" ("ownerUserId", "updatedAt");
