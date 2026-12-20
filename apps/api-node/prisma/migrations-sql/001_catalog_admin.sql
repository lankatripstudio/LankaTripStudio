-- Lanka Trip Studio: catalog fields managed from the admin console.
-- Safe to run more than once: every change checks whether it already exists.

ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "Interests"   text    NOT NULL DEFAULT '';
ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "MinNights"   integer NOT NULL DEFAULT 1;
ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "IdealNights" integer NOT NULL DEFAULT 2;
ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "MaxNights"   integer NOT NULL DEFAULT 3;
ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "Popularity"  integer NOT NULL DEFAULT 3;
ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "IsFeatured"  boolean NOT NULL DEFAULT false;
ALTER TABLE "Cities" ADD COLUMN IF NOT EXISTS "SortOrder"   integer NOT NULL DEFAULT 0;

ALTER TABLE "CityActivities" ADD COLUMN IF NOT EXISTS "Latitude"         double precision;
ALTER TABLE "CityActivities" ADD COLUMN IF NOT EXISTS "Longitude"        double precision;
ALTER TABLE "CityActivities" ADD COLUMN IF NOT EXISTS "LocationVerified" boolean NOT NULL DEFAULT true;
ALTER TABLE "CityActivities" ADD COLUMN IF NOT EXISTS "Tags"             text    NOT NULL DEFAULT '';
ALTER TABLE "CityActivities" ADD COLUMN IF NOT EXISTS "Provider"         text    NOT NULL DEFAULT '';
ALTER TABLE "CityActivities" ADD COLUMN IF NOT EXISTS "PartnerUrl"       text    NOT NULL DEFAULT '';
ALTER TABLE "CityActivities" ADD COLUMN IF NOT EXISTS "TrackingLink"     text    NOT NULL DEFAULT '';
ALTER TABLE "CityActivities" ADD COLUMN IF NOT EXISTS "WhyChosen"        text    NOT NULL DEFAULT '';
ALTER TABLE "CityActivities" ADD COLUMN IF NOT EXISTS "Rank"             integer NOT NULL DEFAULT 0;
ALTER TABLE "CityActivities" ADD COLUMN IF NOT EXISTS "LastCheckedAt"    timestamptz;

CREATE TABLE IF NOT EXISTS "interests" (
  "id"          uuid PRIMARY KEY,
  "name"        text NOT NULL,
  "description" text NOT NULL DEFAULT '',
  "imageUrl"    text NOT NULL DEFAULT '',
  "domainKey"   text NOT NULL DEFAULT 'adventure_wildlife',
  "sortOrder"   integer NOT NULL DEFAULT 0,
  "isVisible"   boolean NOT NULL DEFAULT true,
  "createdAt"   timestamptz(6) NOT NULL DEFAULT now(),
  "updatedAt"   timestamptz(6) NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "interests_name_key" ON "interests" ("name");

CREATE TABLE IF NOT EXISTS "partners" (
  "id"          uuid PRIMARY KEY,
  "name"        text NOT NULL,
  "role"        text NOT NULL DEFAULT '',
  "website"     text NOT NULL DEFAULT '',
  "logoUrl"     text NOT NULL DEFAULT '',
  "description" text NOT NULL DEFAULT '',
  "sortOrder"   integer NOT NULL DEFAULT 0,
  "isVisible"   boolean NOT NULL DEFAULT true,
  "createdAt"   timestamptz(6) NOT NULL DEFAULT now(),
  "updatedAt"   timestamptz(6) NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "partners_name_key" ON "partners" ("name");
