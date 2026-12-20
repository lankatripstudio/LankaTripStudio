/**
 * Flights: types, server fetchers and small helpers shared by the flight pages.
 * Search buttons always point to our own /go/flight address, so tracking values are never in a page.
 */
import { cacheLife, cacheTag } from "next/cache";
import { API_SERVER } from "@/lib/travel";
export * from "@/lib/flightsShared";
import type { FlightRoute } from "@/lib/flightsShared";

async function get<T>(path: string): Promise<T | null> {
  const response = await fetch(`${API_SERVER}/api/travel${path}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`The travel service answered ${response.status} for ${path}`);
  return response.json() as Promise<T>;
}

export async function getFlightRoutes() {
  "use cache"; cacheLife("minutes"); cacheTag("travel", "flights");
  return (await get<{ routes: FlightRoute[]; maxDaysAhead: number }>("/flights")) ?? { routes: [], maxDaysAhead: 360 };
}
export async function getFlightRoute(slug: string) {
  "use cache"; cacheLife("minutes"); cacheTag("travel", "flights");
  return get<{ route: FlightRoute; maxDaysAhead: number }>(`/flights/${encodeURIComponent(slug)}`);
}
