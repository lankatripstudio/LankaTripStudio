export interface RouteCity { id: string; name: string; lat: number; lng: number }
export interface RouteLeg { from: string; to: string; directKm: number; roadKm: number; driveHours: number }
export interface RouteAssessment {
  ordered: RouteCity[];
  legs: RouteLeg[];
  maxDestinations: number;
  destinationCount: number;
  totalDriveHours: number;
  errors: string[];
  warnings: string[];
}

export const COLOMBO: RouteCity = { id: "colombo-anchor", name: "Colombo", lat: 6.9271, lng: 79.8612 };
export const CMB: RouteCity = { id: "cmb-airport", name: "Bandaranaike International Airport (CMB)", lat: 7.1802, lng: 79.8841 };

export function maxDestinations(totalDays: number): number {
  if (totalDays <= 3) return 1;
  if (totalDays <= 5) return 2;
  if (totalDays <= 8) return 3;
  if (totalDays <= 11) return 4;
  if (totalDays <= 14) return 5;
  return Math.min(7, Math.floor(totalDays / 2.5));
}

export function haversineKm(a: RouteCity, b: RouteCity): number {
  const radians = (value: number) => value * Math.PI / 180;
  const deltaLat = radians(b.lat - a.lat), deltaLng = radians(b.lng - a.lng);
  const angle = Math.sin(deltaLat / 2) ** 2 + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(deltaLng / 2) ** 2;
  return 6371.0088 * 2 * Math.asin(Math.sqrt(Math.min(1, angle)));
}

export function estimateLeg(from: RouteCity, to: RouteCity): RouteLeg {
  const directKm = haversineKm(from, to);
  const roadKm = directKm * 1.35;
  return { from: from.name, to: to.name, directKm: Math.round(directKm), roadKm: Math.round(roadKm),
    driveHours: Math.round(roadKm / 42 * 10) / 10 };
}

export function assessRoute(cities: RouteCity[], totalDays: number): RouteAssessment {
  const max = maxDestinations(totalDays);
  const unique = [...new Map(cities.map((city) => [city.name.toLowerCase(), city])).values()];
  const destinations = unique.filter((city) => city.name.toLowerCase() !== "colombo");
  const errors: string[] = [], warnings: string[] = [];
  if (!Number.isInteger(totalDays) || totalDays < 1 || totalDays > 60) errors.push("Trip duration must be between 1 and 60 days.");
  if (destinations.length > max) errors.push(`${totalDays} days allow at most ${max} destinations beyond the Colombo arrival/departure anchor. Remove ${destinations.length - max} city or extend the trip.`);
  let best = destinations;
  let bestKm = Infinity;
  function search(path: RouteCity[], remaining: RouteCity[]) {
    if (!remaining.length) {
      const chain = [COLOMBO, ...path, CMB];
      const distance = chain.slice(1).reduce((sum, city, index) => sum + haversineKm(chain[index], city), 0);
      if (distance < bestKm) { bestKm = distance; best = path; }
      return;
    }
    for (let index = 0; index < remaining.length; index++)
      search([...path, remaining[index]], remaining.filter((_, item) => item !== index));
  }
  if (destinations.length <= 7) search([], destinations);
  const ordered = [COLOMBO, ...best];
  const chain = [...ordered, CMB];
  const legs = chain.slice(1).map((city, index) => estimateLeg(chain[index], city));
  const totalDriveHours = Math.round(legs.reduce((sum, leg) => sum + leg.driveHours, 0) * 10) / 10;
  if (legs.some((leg) => leg.driveHours > 6.5)) errors.push("One transfer exceeds 6.5 hours. Add an intermediate stop or choose closer destinations.");
  if (legs.length && totalDriveHours / legs.length > 4.5) errors.push("Average transfer time exceeds 4.5 hours. Reduce distance or add days.");
  if (totalDriveHours > totalDays * 14 * 0.3) errors.push("Driving exceeds 30% of awake trip time. Reduce destinations or extend the trip.");
  for (const leg of legs.filter((item) => item.driveHours > 4.5 && item.driveHours <= 6.5))
    warnings.push(`${leg.from} to ${leg.to} is about ${leg.driveHours} hours by road; plan a full transfer day.`);
  return { ordered, legs, maxDestinations: max, destinationCount: destinations.length, totalDriveHours, errors, warnings };
}
