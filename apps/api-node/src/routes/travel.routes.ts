/**
 * Public pages: destinations, activities (tours) and hotels.
 * Nothing here exposes partner or tracking links: booking buttons use /go/... and the
 * server builds the commission link only when a visitor clicks.
 */
import { trackingConfig } from "../lib/affiliate";
import { readSiteText } from "../lib/siteText";
import { Router } from "express";
import { db } from "../db";
import { money, param, route, error } from "../lib/core";
import type { Prisma } from "../generated/prisma/client";
import { photoUri, placePhotos } from "../lib/googlePlaces";
import { rateLimit } from "../lib/rateLimit";

export const travelRoutes = Router();

const SLUG = /^[a-z0-9][a-z0-9-]{0,119}$/;
const slugParam = (value: string | string[] | undefined) => {
  const slug = param(value).toLowerCase();
  if (!SLUG.test(slug)) error(404, "Not found.");
  return slug;
};
const paragraphs = (text: string) => text.split(/\n\s*\n/).map((item) => item.trim()).filter(Boolean);
const splitList = (value: string) => value.split(/[;,|]/).map((item) => item.trim()).filter(Boolean);
const images = (...lists: (string[] | string | null | undefined)[]) =>
  [...new Set(lists.flat().filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()))];

function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

type City = NonNullable<Awaited<ReturnType<typeof db.cities.findFirst>>>;
const visibleCity = { IsVisible: true, Slug: { not: null } } satisfies Prisma.CitiesWhereInput;

function destinationCard(city: City, counts?: { tours: number; hotels: number }) {
  return { slug: city.Slug!, name: city.Name, region: city.Region, province: city.Province, tagline: city.Tagline,
    image: images(city.ImageUrl, city.Gallery)[0] ?? "", images: images(city.ImageUrl, city.Gallery).slice(0, 4),
    interests: splitList(city.Interests), bestTime: city.BestTime, visitRank: city.VisitRank,
    latitude: city.Latitude, longitude: city.Longitude, idealNights: city.IdealNights,
    activityCount: counts?.tours ?? 0, hotelCount: counts?.hotels ?? 0 };
}
const placeRef = (city: City) => ({ slug: city.Slug!, name: city.Name, region: city.Region });

type TourRow = Prisma.TourGetPayload<{ include: { destinations: { include: { city: true } } } }>;
type HotelRow = Prisma.HotelGetPayload<{ include: { destinations: { include: { city: true } } } }>;
const visibleDestinations = <T extends { position: number; city: City }>(rows: T[]) =>
  rows.filter((row) => row.city.IsVisible && row.city.Slug).sort((a, b) => a.position - b.position).map((row) => row.city);

function tourCard(tour: TourRow) {
  const places = visibleDestinations(tour.destinations);
  return { slug: tour.slug, title: tour.title, summary: tour.summary || tour.description.slice(0, 220),
    interest: tour.interest, tags: tour.tags, duration: tour.duration, rating: tour.rating, reviewCount: tour.reviewCount,
    priceFromUsd: tour.priceFromUsd == null ? null : money(tour.priceFromUsd),
    image: images(tour.images)[0] ?? "", fallbackImage: "",
    destinations: places.map(placeRef), partner: tour.partnerUrl ? tour.partnerKey : null };
}
const hasGoogle = (hotel: { googlePlaceId: string; googleStatus: string }) => Boolean(hotel.googlePlaceId) && hotel.googleStatus === "matched";
const googlePhoto = (slug: string, index: number) => `/api/travel/hotel-photo/${slug}/${index}`;

function hotelCard(hotel: HotelRow) {
  const places = visibleDestinations(hotel.destinations);
  return { slug: hotel.slug, name: hotel.name, area: hotel.area, tier: hotel.tier, stars: hotel.stars,
    whySelected: hotel.whySelected, description: hotel.description.slice(0, 220),
    bookingScore: hotel.bookingScore, bookingReviews: hotel.bookingReviews, agodaScore: hotel.agodaScore, agodaReviews: hotel.agodaReviews,
    // Own photos first; otherwise the hotel's Google Maps photo (when matched).
    image: images(hotel.images)[0] ?? (hasGoogle(hotel) ? googlePhoto(hotel.slug, 0) : ""), fallbackImage: "",
    imageSource: images(hotel.images)[0] ? "own" : hasGoogle(hotel) ? "google" : "",
    destinations: places.map(placeRef),
    partners: [hotel.bookingUrl ? "booking" : null, hotel.agodaUrl ? "agoda" : null].filter(Boolean) as string[],
    hasWebsite: Boolean(hotel.websiteUrl) };
}

const withPlaces = { destinations: { include: { city: true } } } as const;
const tourVisible = { isVisible: true, destinations: { some: { city: visibleCity } } } satisfies Prisma.TourWhereInput;
const hotelVisible = { isVisible: true, destinations: { some: { city: visibleCity } } } satisfies Prisma.HotelWhereInput;
const hotelOrder = (a: HotelRow, b: HotelRow) => a.rank - b.rank || a.name.localeCompare(b.name);
const tourOrder = (a: TourRow, b: TourRow) => a.rank - b.rank || a.title.localeCompare(b.title);

async function countsByCity() {
  const [tours, hotels] = await Promise.all([
    db.tourDestination.groupBy({ by: ["cityId"], _count: { _all: true }, where: { tour: { isVisible: true } } }),
    db.hotelDestination.groupBy({ by: ["cityId"], _count: { _all: true }, where: { hotel: { isVisible: true } } }),
  ]);
  const map = new Map<string, { tours: number; hotels: number }>();
  for (const row of tours) map.set(row.cityId, { tours: row._count._all, hotels: 0 });
  for (const row of hotels) map.set(row.cityId, { tours: map.get(row.cityId)?.tours ?? 0, hotels: row._count._all });
  return map;
}

/* ---------------- Destinations ---------------- */

travelRoutes.get("/destinations", route(async (_req, res) => {
  const [cities, counts] = await Promise.all([
    db.cities.findMany({ where: visibleCity, orderBy: [{ VisitRank: "asc" }, { Name: "asc" }] }),
    countsByCity(),
  ]);
  res.set("Cache-Control", "public, max-age=60");
  res.json(cities.map((city) => destinationCard(city, counts.get(city.Id))));
}));

travelRoutes.get("/destinations/:slug", route(async (req, res) => {
  const slug = slugParam(req.params.slug);
  const city = await db.cities.findFirst({ where: { ...visibleCity, Slug: slug },
    include: { CityActivities: { where: { IsVisible: true }, orderBy: [{ Rank: "asc" }, { Name: "asc" }] } } });
  if (!city) error(404, "Destination not found.");
  const [tours, hotels, others, counts] = await Promise.all([
    db.tour.findMany({ where: { ...tourVisible, destinations: { some: { cityId: city.Id } } }, include: withPlaces }),
    db.hotel.findMany({ where: { ...hotelVisible, destinations: { some: { cityId: city.Id } } }, include: withPlaces }),
    db.cities.findMany({ where: { ...visibleCity, NOT: { Id: city.Id } } }),
    countsByCity(),
  ]);
  const here = { lat: city.Latitude, lng: city.Longitude };
  const nearby = others.map((other) => ({ other, km: distanceKm(here, { lat: other.Latitude, lng: other.Longitude }) }))
    // Only places that are realistically combined with this one (within about 80 km).
    .filter((item) => item.km <= 80)
    .sort((a, b) => a.km - b.km).slice(0, 4)
    .map(({ other, km }) => ({ ...destinationCard(other, counts.get(other.Id)), distanceKm: Math.round(km) }));
  const ranked = [...cities()].findIndex((item) => item.Id === city.Id);
  function cities() { return [city!, ...others].sort((a, b) => a.VisitRank - b.VisitRank || a.Name.localeCompare(b.Name)); }
  res.set("Cache-Control", "public, max-age=60");
  res.json({
    ...destinationCard(city, counts.get(city.Id)),
    rankPosition: ranked + 1, description: city.Description, story: paragraphs(city.Story || city.Description),
    gallery: images(city.ImageUrl, city.Gallery),
    nights: { min: city.MinNights, ideal: city.IdealNights, max: city.MaxNights },
    highlights: city.CityActivities.map((place) => ({ name: place.Name, interest: place.Category, description: place.Description,
      image: place.ImageUrl, hours: place.DurationHours, latitude: place.Latitude, longitude: place.Longitude })),
    activities: tours.sort(tourOrder).map(tourCard),
    hotels: hotels.sort(hotelOrder).map(hotelCard),
    nearby,
  });
}));

/* ---------------- Activities ---------------- */

travelRoutes.get("/activities", route(async (_req, res) => {
  const tours = await db.tour.findMany({ where: tourVisible, include: withPlaces });
  const rankOf = new Map((await db.cities.findMany({ where: visibleCity, select: { Id: true, VisitRank: true } })).map((c) => [c.Id, c.VisitRank]));
  const cityRank = (tour: TourRow) => Math.min(...tour.destinations.map((d) => rankOf.get(d.cityId) ?? 999));
  res.set("Cache-Control", "public, max-age=60");
  res.json(tours.sort((a, b) => cityRank(a) - cityRank(b) || tourOrder(a, b)).map(tourCard));
}));

travelRoutes.get("/activities/:slug", route(async (req, res) => {
  const slug = slugParam(req.params.slug);
  const tour = await db.tour.findFirst({ where: { ...tourVisible, slug }, include: withPlaces });
  if (!tour) error(404, "Activity not found.");
  const places = visibleDestinations(tour.destinations);
  const primary = places[0];
  const placeIds = places.map((place) => place.Id);
  const [sameTours, hotels, allCities] = await Promise.all([
    db.tour.findMany({ where: { ...tourVisible, NOT: { id: tour.id } }, include: withPlaces }),
    db.hotel.findMany({ where: { ...hotelVisible, destinations: { some: { cityId: primary.Id } } }, include: withPlaces }),
    db.cities.findMany({ where: visibleCity }),
  ]);
  const cityById = new Map(allCities.map((city) => [city.Id, city]));
  const kmTo = (cityId: string) => { const c = cityById.get(cityId); return c ? distanceKm({ lat: primary.Latitude, lng: primary.Longitude }, { lat: c.Latitude, lng: c.Longitude }) : 9999; };
  const nearbyTours = sameTours
    .map((other) => ({ other, km: placeIds.some((idv) => other.destinations.some((d) => d.cityId === idv)) ? 0 : Math.min(...other.destinations.map((d) => kmTo(d.cityId))) }))
    .filter((item) => item.km <= 80)
    .sort((a, b) => a.km - b.km || (a.other.interest === tour.interest ? -1 : 0) - (b.other.interest === tour.interest ? -1 : 0) || tourOrder(a.other, b.other))
    .slice(0, 6).map((item) => tourCard(item.other));
  res.set("Cache-Control", "public, max-age=60");
  res.json({
    ...tourCard(tour), description: paragraphs(tour.description), whySelected: tour.whySelected, important: tour.important,
    images: images(tour.images), gallery: images(tour.images), galleryIsDestination: false,
    destinations: places.map((place) => ({ ...placeRef(place), tagline: place.Tagline, image: images(place.ImageUrl, place.Gallery)[0] ?? "",
      latitude: place.Latitude, longitude: place.Longitude, bestTime: place.BestTime })),
    latitude: tour.latitude, longitude: tour.longitude, lastCheckedAt: tour.lastCheckedAt,
    nearbyActivities: nearbyTours,
    nearbyHotels: hotels.sort(hotelOrder).slice(0, 6).map(hotelCard),
  });
}));

/* ---------------- Hotels ---------------- */

travelRoutes.get("/hotels", route(async (_req, res) => {
  const hotels = await db.hotel.findMany({ where: hotelVisible, include: withPlaces });
  const rankOf = new Map((await db.cities.findMany({ where: visibleCity, select: { Id: true, VisitRank: true } })).map((c) => [c.Id, c.VisitRank]));
  const cityRank = (hotel: HotelRow) => Math.min(...hotel.destinations.map((d) => rankOf.get(d.cityId) ?? 999));
  res.set("Cache-Control", "public, max-age=60");
  res.json(hotels.sort((a, b) => cityRank(a) - cityRank(b) || hotelOrder(a, b)).map(hotelCard));
}));

travelRoutes.get("/hotels/:slug", route(async (req, res) => {
  const slug = slugParam(req.params.slug);
  const hotel = await db.hotel.findFirst({ where: { ...hotelVisible, slug }, include: withPlaces });
  if (!hotel) error(404, "Hotel not found.");
  const places = visibleDestinations(hotel.destinations);
  const primary = places[0];
  const [others, tours] = await Promise.all([
    db.hotel.findMany({ where: { ...hotelVisible, NOT: { id: hotel.id }, destinations: { some: { cityId: { in: places.map((p) => p.Id) } } } }, include: withPlaces }),
    db.tour.findMany({ where: { ...tourVisible, destinations: { some: { cityId: { in: places.map((p) => p.Id) } } } }, include: withPlaces }),
  ]);
  // Similar stays first (same tier), then the best of the rest.
  const nearbyHotels = others.sort((a, b) => (a.tier === hotel.tier ? 0 : 1) - (b.tier === hotel.tier ? 0 : 1) || hotelOrder(a, b)).slice(0, 6);
  // Photos from the hotel's Google Maps listing (with the credit Google requires), when matched.
  let google: { src: string; credit: string; creditUrl: string }[] = [];
  if (!images(hotel.images).length && hasGoogle(hotel)) {
    google = await placePhotos(hotel.googlePlaceId).then((list) => list.map((p, i) => ({ src: googlePhoto(hotel.slug, i), credit: p.credit, creditUrl: p.creditUrl })))
      .catch((err: unknown) => { console.error("Google photos:", (err as Error).message); return []; });
  }
  res.set("Cache-Control", "public, max-age=60");
  res.json({
    ...hotelCard(hotel), description: paragraphs(hotel.description), images: images(hotel.images), googlePhotos: google,
    // Only the hotel's own photos: never a destination photo standing in for the hotel.
    gallery: images(hotel.images), galleryIsDestination: false,
    destinations: places.map((place) => ({ ...placeRef(place), tagline: place.Tagline, image: images(place.ImageUrl, place.Gallery)[0] ?? "",
      latitude: place.Latitude, longitude: place.Longitude, bestTime: place.BestTime })),
    websiteUrl: hotel.websiteUrl, latitude: hotel.latitude, longitude: hotel.longitude, lastCheckedAt: hotel.lastCheckedAt,
    primaryDestination: primary ? placeRef(primary) : null,
    nearbyHotels: nearbyHotels.map(hotelCard),
    nearbyActivities: tours.sort(tourOrder).slice(0, 6).map(tourCard),
  });
}));

/* ---------------- Search ---------------- */

/**
 * Public site settings for the page shell: website text the admin has edited, and the CJ page-impression
 * tag (its script address carries the PID by CJ's design). AIDs are never sent to the browser.
 */
travelRoutes.get("/site-config", route(async (_req, res) => {
  const [config, text] = await Promise.all([trackingConfig(), readSiteText()]);
  const pid = config.impressions && /^\d{4,12}$/.test(config.pid) ? config.pid : null;
  res.set("Cache-Control", "public, max-age=60");
  res.json({ cjImpressionsPid: pid, text });
}));

/** Small index for the search box: every visible destination, activity and hotel. */
travelRoutes.get("/search-index", route(async (_req, res) => {
  const [cities, tours, hotels] = await Promise.all([
    db.cities.findMany({ where: visibleCity, orderBy: { VisitRank: "asc" } }),
    db.tour.findMany({ where: tourVisible, include: withPlaces, orderBy: { rank: "asc" } }),
    db.hotel.findMany({ where: hotelVisible, include: withPlaces, orderBy: { rank: "asc" } }),
  ]);
  const where = (rows: { position: number; city: City }[]) => visibleDestinations(rows).map((c) => c.Name).join(", ");
  res.set("Cache-Control", "public, max-age=120");
  res.json([
    ...cities.map((c) => ({ type: "destination", slug: c.Slug, title: c.Name, subtitle: c.Tagline || c.Region, keywords: `${c.Region} ${c.Province} ${c.Interests}` })),
    ...tours.map((t) => ({ type: "activity", slug: t.slug, title: t.title, subtitle: where(t.destinations), keywords: `${t.interest} ${t.tags.join(" ")}` })),
    ...hotels.map((h) => ({ type: "hotel", slug: h.slug, title: h.name, subtitle: [h.area, where(h.destinations)].filter(Boolean).join(" · "), keywords: `${h.tier} ${h.stars ?? ""}` })),
  ]);
}));

/* ---------------- Hotel photos from Google ---------------- */

/** Redirects to one photo of a matched hotel. Our Google key stays on the server. */
travelRoutes.get("/hotel-photo/:slug/:index", rateLimit(600, 60_000), route(async (req, res) => {
  const slug = slugParam(req.params.slug);
  const index = Number(param(req.params.index));
  if (!Number.isInteger(index) || index < 0 || index > 9) error(404, "Not found.");
  const hotel = await db.hotel.findFirst({ where: { slug, isVisible: true }, select: { googlePlaceId: true, googleStatus: true } });
  if (!hotel || !hasGoogle(hotel)) error(404, "Not found.");
  const photos = await placePhotos(hotel.googlePlaceId);
  const photo = photos[index];
  if (!photo) error(404, "Not found.");
  const width = Math.min(2400, Math.max(320, Number(req.query.w) || 1600));
  const uri = await photoUri(photo.name, width);
  res.set("Cache-Control", "public, max-age=1800");
  res.redirect(302, uri);
}));
