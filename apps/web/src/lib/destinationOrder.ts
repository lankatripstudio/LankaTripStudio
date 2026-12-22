import type { PlaceRef } from "@/lib/travel";
import { slugify } from "@/lib/site";

export type RouteLocation = Pick<PlaceRef, "slug" | "name">;
const normalize = (value: unknown) => typeof value === "string" ? value.trim().toLocaleLowerCase("en") : "";

/** Generated daily locations, in first-visit order. Preferences are not a generated route. */
export function generatedLocations(days: unknown, catalog: RouteLocation[]): RouteLocation[] {
  if (!Array.isArray(days)) return [];
  const seen = new Set<string>();
  const locations: RouteLocation[] = [];
  for (const day of days) {
    if (!day || typeof day.city !== "string" || !day.city.trim()) continue;
    const name = day.city.trim();
    const match = catalog.find((place) => place && (normalize(place.name) === normalize(name) || place.slug === slugify(name)));
    const location = { name: match?.name?.trim() || name, slug: match?.slug || slugify(name) };
    if (!location.slug || seen.has(location.slug)) continue;
    seen.add(location.slug);
    locations.push(location);
  }
  return locations;
}

/** A multi-location listing belongs to its first matching route stop, once only. */
export function groupByDestination<T extends { slug: string }>(items: T[], locations: RouteLocation[], references: (item: T) => readonly RouteLocation[] | null | undefined) {
  const groups = locations.map((location) => ({ location, items: [] as T[] }));
  const seen = new Set<string>();
  for (const item of items) {
    if (!item || !item.slug || seen.has(item.slug)) continue;
    const refs = references(item);
    if (!Array.isArray(refs)) continue;
    const group = groups.find(({ location }) => refs.some((ref) => ref && (
      ref.slug ? ref.slug === location.slug : typeof ref.name === "string" && normalize(ref.name) === normalize(location.name)
    )));
    if (!group) continue;
    seen.add(item.slug);
    group.items.push(item);
  }
  return groups;
}
