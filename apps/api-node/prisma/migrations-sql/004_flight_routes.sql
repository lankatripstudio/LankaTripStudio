-- Popular flight routes for /flights (safe to run more than once).
CREATE TABLE IF NOT EXISTS "flight_routes" (
  "id" uuid PRIMARY KEY,
  "slug" text NOT NULL,
  "originIata" text NOT NULL,
  "destinationIata" text NOT NULL,
  "title" text NOT NULL DEFAULT '',
  "summary" text NOT NULL DEFAULT '',
  "description" text NOT NULL DEFAULT '',
  "tips" text NOT NULL DEFAULT '',
  "imageUrl" text NOT NULL DEFAULT '',
  "rank" integer NOT NULL DEFAULT 0,
  "isVisible" boolean NOT NULL DEFAULT true,
  "createdAt" timestamptz(6) NOT NULL DEFAULT now(),
  "updatedAt" timestamptz(6) NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "flight_routes_slug_key" ON "flight_routes" ("slug");
CREATE INDEX IF NOT EXISTS "IX_flight_routes_visible_rank" ON "flight_routes" ("isVisible", "rank");
-- Extra click detail without personal data (for flights: the departure date the visitor chose).
ALTER TABLE "outbound_clicks" ADD COLUMN IF NOT EXISTS "detail" text NOT NULL DEFAULT '';
