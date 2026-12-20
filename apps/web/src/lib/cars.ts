import { cacheLife, cacheTag } from "next/cache";
import { API_SERVER } from "@/lib/travel";
import type { CarCatalog } from "@/lib/carsShared";
export * from "@/lib/carsShared";

/** Every car on the website (cached for a minute). Booking buttons use /go/car, never a partner link. */
export async function getCars(): Promise<CarCatalog> {
  "use cache"; cacheLife("minutes"); cacheTag("travel", "cars");
  const response = await fetch(`${API_SERVER}/api/travel/cars`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`The travel service answered ${response.status} for /cars`);
  return response.json() as Promise<CarCatalog>;
}
