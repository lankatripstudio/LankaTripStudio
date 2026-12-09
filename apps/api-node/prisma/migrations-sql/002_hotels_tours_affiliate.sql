-- Lanka Trip Studio: hotels, bookable activities (tours), destination stories and affiliate links.
-- Safe to run more than once.

ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "Slug"      text;
ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "Region"    text    NOT NULL DEFAULT '';
ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "Tagline"   text    NOT NULL DEFAULT '';
ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "Story"     text    NOT NULL DEFAULT '';
ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "BestTime"  text    NOT NULL DEFAULT '';
ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "Gallery"   text[]  NOT NULL DEFAULT '{}';
ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "VisitRank" integer NOT NULL DEFAULT 999;
CREATE UNIQUE INDEX IF NOT EXISTS "IX_Cities_Slug" ON "Cities" ("Slug");

CREATE TABLE IF NOT EXISTS "tours" (
  "id"            uuid PRIMARY KEY,
  "slug"          text NOT NULL UNIQUE,
  "title"         text NOT NULL,
  "summary"       text NOT NULL DEFAULT '',
  "description"   text NOT NULL DEFAULT '',
  "whySelected"   text NOT NULL DEFAULT '',
  "important"     text NOT NULL DEFAULT '',
  "interest"      text NOT NULL DEFAULT '',
  "tags"          text[] NOT NULL DEFAULT '{}',
  "duration"      text NOT NULL DEFAULT '',
  "rating"        double precision,
  "reviewCount"   integer,
  "priceFromUsd"  numeric(10,2),
  "partnerKey"    text NOT NULL DEFAULT 'getyourguide',
  "partnerUrl"    text NOT NULL DEFAULT '',
  "images"        text[] NOT NULL DEFAULT '{}',
  "latitude"      double precision,
  "longitude"     double precision,
  "rank"          integer NOT NULL DEFAULT 0,
  "isVisible"     boolean NOT NULL DEFAULT true,
  "reviewNote"    text NOT NULL DEFAULT '',
  "source"        text NOT NULL DEFAULT '',
  "lastCheckedAt" timestamptz,
  "createdAt"     timestamptz NOT NULL DEFAULT now(),
  "updatedAt"     timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS "tour_destinations" (
  "tourId"  uuid NOT NULL REFERENCES "tours"("id") ON DELETE CASCADE,
  "cityId"  uuid NOT NULL REFERENCES "Cities"("Id") ON DELETE CASCADE,
  "position" integer NOT NULL DEFAULT 0,
  PRIMARY KEY ("tourId", "cityId")
);
CREATE INDEX IF NOT EXISTS "IX_tour_destinations_city" ON "tour_destinations" ("cityId");

CREATE TABLE IF NOT EXISTS "hotels" (
  "id"             uuid PRIMARY KEY,
  "slug"           text NOT NULL UNIQUE,
  "name"           text NOT NULL,
  "area"           text NOT NULL DEFAULT '',
  "description"    text NOT NULL DEFAULT '',
  "whySelected"    text NOT NULL DEFAULT '',
  "stars"          integer,
  "tier"           text NOT NULL DEFAULT '',
  "bookingScore"   double precision,
  "bookingReviews" integer,
  "agodaScore"     double precision,
  "agodaReviews"   integer,
  "bookingUrl"     text NOT NULL DEFAULT '',
  "agodaUrl"       text NOT NULL DEFAULT '',
  "websiteUrl"     text NOT NULL DEFAULT '',
  "images"         text[] NOT NULL DEFAULT '{}',
  "latitude"       double precision,
  "longitude"      double precision,
  "rank"           integer NOT NULL DEFAULT 0,
  "isVisible"      boolean NOT NULL DEFAULT true,
  "reviewNote"     text NOT NULL DEFAULT '',
  "source"         text NOT NULL DEFAULT '',
  "lastCheckedAt"  timestamptz,
  "createdAt"      timestamptz NOT NULL DEFAULT now(),
  "updatedAt"      timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS "hotel_destinations" (
  "hotelId" uuid NOT NULL REFERENCES "hotels"("id") ON DELETE CASCADE,
  "cityId"  uuid NOT NULL REFERENCES "Cities"("Id") ON DELETE CASCADE,
  "position" integer NOT NULL DEFAULT 0,
  PRIMARY KEY ("hotelId", "cityId")
);
CREATE INDEX IF NOT EXISTS "IX_hotel_destinations_city" ON "hotel_destinations" ("cityId");

-- Affiliate (CJ) settings. Kept in the database, never in the code repository, and only readable by admins.
CREATE TABLE IF NOT EXISTS "affiliate_programs" (
  "partnerKey"   text PRIMARY KEY,
  "name"         text NOT NULL,
  "advertiserId" text NOT NULL DEFAULT '',
  "aid"          text NOT NULL DEFAULT '',
  "enabled"      boolean NOT NULL DEFAULT true,
  "updatedAt"    timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS "app_settings" (
  "key"       text PRIMARY KEY,
  "value"     text NOT NULL DEFAULT '',
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
-- One row per click on a booking button. No personal data is stored.
CREATE TABLE IF NOT EXISTS "outbound_clicks" (
  "id"         uuid PRIMARY KEY,
  "createdAt"  timestamptz NOT NULL DEFAULT now(),
  "itemType"   text NOT NULL,
  "itemId"     uuid NOT NULL,
  "itemName"   text NOT NULL DEFAULT '',
  "partnerKey" text NOT NULL,
  "tracked"    boolean NOT NULL DEFAULT false,
  "sid"        text NOT NULL DEFAULT '',
  "fromPage"   text NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS "IX_outbound_clicks_created" ON "outbound_clicks" ("createdAt");
