-- Rental cars per destination for /car-rental and destination pages (safe to run more than once).
CREATE TABLE IF NOT EXISTS "car_rentals" (
  "id" uuid PRIMARY KEY,
  "slug" text NOT NULL,
  "cityId" uuid NOT NULL REFERENCES "Cities"("Id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "category" text NOT NULL DEFAULT 'Car',
  "carClass" text NOT NULL DEFAULT '',
  "seats" integer,
  "bags" integer,
  "transmission" text NOT NULL DEFAULT '',
  "supplier" text NOT NULL DEFAULT '',
  "pickupPoint" text NOT NULL DEFAULT '',
  "imageUrl" text NOT NULL DEFAULT '',
  "pickupLat" double precision NOT NULL,
  "pickupLng" double precision NOT NULL,
  "pickupName" text NOT NULL,
  "vehicleId" text NOT NULL DEFAULT '',
  "note" text NOT NULL DEFAULT '',
  "rank" integer NOT NULL DEFAULT 0,
  "isVisible" boolean NOT NULL DEFAULT true,
  "createdAt" timestamptz(6) NOT NULL DEFAULT now(),
  "updatedAt" timestamptz(6) NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS "car_rentals_slug_key" ON "car_rentals" ("slug");
CREATE INDEX IF NOT EXISTS "IX_car_rentals_city" ON "car_rentals" ("cityId", "isVisible", "rank");
