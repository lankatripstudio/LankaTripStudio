import { connection } from "next/server";
import { getActivities, getHotels } from "@/lib/travel";
import { getFlightRoutes } from "@/lib/flights";
import { getCars } from "@/lib/cars";
import { TravelHubTabs, type HubData } from "@/components/home/TravelHubTabs";

/**
 * "Everything for your trip": what the site can book, with real items from the catalog —
 * stays, things to do, flight routes and rental cars. Data comes from the API (cached a minute).
 */
export async function TravelHub() {
  await connection();
  const [hotels, activities, flights, cars] = await Promise.all([
    getHotels().catch(() => []), getActivities().catch(() => []),
    getFlightRoutes().catch(() => ({ routes: [], maxDaysAhead: 360 })), getCars().catch(() => ({ cars: [], maxDaysAhead: 330, maxRentalDays: 90, categories: [] })),
  ]);
  const score = (h: (typeof hotels)[number]) => Math.max(h.bookingScore ?? 0, h.agodaScore ?? 0);
  const firstOfEach = <T,>(items: T[], key: (item: T) => string, count: number) => {
    const seen = new Set<string>(); const out: T[] = [];
    for (const item of items) { const k = key(item); if (seen.has(k)) continue; seen.add(k); out.push(item); if (out.length === count) break; }
    return out;
  };

  const data: HubData = {
    stays: {
      count: hotels.length,
      items: firstOfEach([...hotels].filter((h) => h.image || h.fallbackImage).sort((a, b) => score(b) - score(a)), (h) => h.destinations[0]?.slug ?? h.slug, 4)
        .map((h) => ({ href: `/hotels/${h.slug}`, title: h.name, sub: [h.destinations[0]?.name, score(h) ? `${score(h).toFixed(1)}/10` : ""].filter(Boolean).join(" · "), image: h.image || h.fallbackImage })),
    },
    things: {
      count: activities.length,
      items: firstOfEach([...activities].filter((a) => a.image || a.fallbackImage).sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0)), (a) => a.destinations[0]?.slug ?? a.slug, 4)
        .map((a) => ({ href: `/activities/${a.slug}`, title: a.title, sub: [a.destinations[0]?.name, a.duration].filter(Boolean).join(" · "), image: a.image || a.fallbackImage })),
    },
    flights: {
      count: flights.routes.length,
      items: flights.routes.slice(0, 4).map((r) => ({ href: `/flights/${r.slug}`, title: r.title, sub: `${r.origin.code} → ${r.destination.code} · ${r.destination.country}`, image: r.image })),
    },
    cars: {
      count: cars.cars.length,
      items: firstOfEach(cars.cars.filter((c) => c.image), (c) => c.name, 4)
        .map((c) => ({ href: `/car-rental?destination=${c.destination.slug}`, title: c.name, sub: [c.category, c.seats ? `${c.seats} seats` : ""].filter(Boolean).join(" · "), image: c.image, cutout: true })),
    },
  };
  return <TravelHubTabs data={data} />;
}
