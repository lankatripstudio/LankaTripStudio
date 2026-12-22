/** Isolated loopback API for browser tests. Never connects to a database or external service. */
import { createServer } from "node:http";
import { CITIES_DATABASE } from "../src/lib/knowledgeBase";
import { slugify } from "../src/lib/site";

const places = [...CITIES_DATABASE].reverse().map((city, i) => ({
  slug: slugify(city.name), name: city.name, region: city.region, province: city.region, tagline: city.description,
  image: "", images: [], interests: city.primaryInterests, bestTime: "Year round", visitRank: i + 1,
  latitude: city.lat, longitude: city.lng, idealNights: 2, activityCount: 1, hotelCount: 1,
}));
const activities = places.map((place) => ({ slug: `${place.slug}-activity`, title: `${place.name} activity`, summary: "Browser test activity", interest: "Nature & Scenery", tags: [], duration: "2 hours", rating: 4.5, reviewCount: 12, priceFromUsd: 10, image: "", fallbackImage: "", destinations: [place], partner: null }));
const hotels = places.map((place) => ({ slug: `${place.slug}-stay`, name: `${place.name} stay`, area: place.name, tier: "Budget", stars: 3, whySelected: "Browser test stay", description: "Test stay", bookingScore: 8, bookingReviews: 12, agodaScore: null, agodaReviews: null, image: "", fallbackImage: "", destinations: [place], partners: [], hasWebsite: false }));
const cars = places.map((place) => ({ slug: `${place.slug}-car`, name: `${place.name} test car`, category: "Car", carClass: "Economy", seats: 4, bags: 2, transmission: "Automatic", supplier: "Fixture", pickupPoint: place.name, image: "", destination: { ...place, image: "" } }));
let mode = "normal";
let failSave = false;
const saves: { method: string; path: string; payload: unknown; key?: string }[] = [];

createServer(async (req, res) => {
  const path = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
  const json = (value: unknown, status = 200) => { res.writeHead(status, { "Content-Type": "application/json" }); res.end(JSON.stringify(value)); };
  const body = async () => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    return JSON.parse(Buffer.concat(chunks).toString() || "{}");
  };
  if (path === "/__test/control") { const input = await body(); mode = input.mode ?? "normal"; failSave = input.failSave ?? false; return json({ mode, failSave }); }
  if (path === "/__test/saves") return json(saves);
  if (path === "/api/travel/site-config") return json({ cjImpressionsPid: null, text: {} });
  if (path === "/api/travel/destinations") return json(mode === "empty" ? [] : places);
  if (path === "/api/travel/activities") return json(mode === "empty" ? [] : mode === "partial" ? [
    ...activities.map((item) => ({ ...item, tags: undefined, destinations: [null, ...item.destinations] })),
    activities[0], { slug: "missing-location", title: "Unassigned activity", destinations: null },
  ] : activities);
  if (path === "/api/travel/hotels") return json(mode === "empty" ? [] : hotels);
  if (path === "/api/travel/cars") return json(mode === "cars-error" ? { message: "Fixture vehicle failure" } : { cars: mode === "empty" ? [] : cars, categories: ["Car"], maxDaysAhead: 360, maxRentalDays: 30 }, mode === "cars-error" ? 503 : 200);
  if (path === "/api/catalog/cities") return json(CITIES_DATABASE.map((city) => ({ id: city.id, name: city.name, province: city.region, latitude: city.lat, longitude: city.lng, description: city.description, imageUrl: "", interests: city.primaryInterests, activities: city.places.map((place) => ({ ...place, estimatedPriceUsd: 10, imageUrl: "" })) })));
  if (path.startsWith("/api/catalog/")) return json([]);
  if (path.startsWith("/api/drafts") && ["POST", "PUT"].includes(req.method ?? "")) {
    const payload = await body();
    saves.push({ method: req.method!, path, payload, key: req.headers["x-draft-key"] as string | undefined });
    if (failSave) return json({ message: "Fixture save failed; please retry." }, 503);
    return json({ ...payload, id: "browser-draft", accessKey: "a".repeat(64), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  }
  json({ message: `Unknown fixture path ${path}` }, 404);
}).listen(5159, "127.0.0.1", () => console.log("Fixture API ready at http://127.0.0.1:5159"));
