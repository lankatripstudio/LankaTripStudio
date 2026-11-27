import { CITIES_DATABASE } from "@/lib/knowledgeBase";
import { assessRoute } from "@/lib/routeFeasibility";

export function assessNamedRoute(names: string[], totalDays: number) {
  return assessRoute(names.map((name) => CITIES_DATABASE.find((city) => city.name.toLowerCase() === name.toLowerCase()))
    .filter((city): city is NonNullable<typeof city> => Boolean(city))
    .map((city) => ({ id: city.id, name: city.name, lat: city.lat, lng: city.lng })), totalDays);
}
