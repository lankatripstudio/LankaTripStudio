import { CITIES_DATABASE } from "@/lib/knowledgeBase";
import { assessRoute } from "@/lib/routeFeasibility";
import type { CityData } from "@/types/travel";

export function assessNamedRoute(names: string[], totalDays: number, catalog: CityData[] = CITIES_DATABASE) {
  return assessRoute(names.map((name) => catalog.find((city) => city.name.toLowerCase() === name.toLowerCase()))
    .filter((city): city is NonNullable<typeof city> => Boolean(city))
    .map((city) => ({ id: city.id, name: city.name, lat: city.lat, lng: city.lng })), totalDays);
}
