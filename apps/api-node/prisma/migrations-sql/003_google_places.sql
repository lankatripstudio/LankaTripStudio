-- Google Places link for hotel photos. Only the place ID is stored (Google allows keeping place IDs);
-- photos are requested from Google when shown.
ALTER TABLE "hotels" ADD COLUMN IF NOT EXISTS "googlePlaceId" text NOT NULL DEFAULT '';
ALTER TABLE "hotels" ADD COLUMN IF NOT EXISTS "googleName"    text NOT NULL DEFAULT '';
ALTER TABLE "hotels" ADD COLUMN IF NOT EXISTS "googleStatus"  text NOT NULL DEFAULT '';
