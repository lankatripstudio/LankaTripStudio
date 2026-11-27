import { money, roundMoney } from "../lib/core";
import type { Prisma } from "../generated/prisma/client";
import { arrivalDaySummary, type ArrivalDayChoice } from "./arrivalDay";

type Stop = Prisma.TripDestinationsGetPayload<{ include: { Cities: { include: { CityActivities: true } } } }>;
type City = Prisma.CitiesGetPayload<{ include: { CityActivities: true } }>;

export function haversineKm(a: { Latitude: number; Longitude: number }, b: { Latitude: number; Longitude: number }): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const lat1 = radians(a.Latitude), lat2 = radians(b.Latitude);
  const deltaLat = radians(b.Latitude - a.Latitude), deltaLng = radians(b.Longitude - a.Longitude);
  const angle = Math.min(1, Math.max(0, Math.sin(deltaLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) ** 2));
  return 6371.0088 * 2 * Math.atan2(Math.sqrt(angle), Math.sqrt(1 - angle));
}
export function interestMatch(city: City, interests: string[]): number {
  return city.CityActivities.filter((activity) => interests.some((interest) =>
    activity.Name.toLowerCase().includes(interest.toLowerCase()) || activity.Category.toLowerCase().includes(interest.toLowerCase()))).length;
}
export function orderRoute(stops: Stop[], interests: string[]): Stop[] {
  if (!stops.length) return [];
  const remaining = [...stops];
  remaining.sort((a, b) => interestMatch(b.Cities, interests) - interestMatch(a.Cities, interests)
    || b.StayPriority - a.StayPriority || a.Cities.Name.localeCompare(b.Cities.Name));
  const arrivalIndex = remaining.findIndex((stop) => stop.Cities.Name.toLowerCase() === "colombo");
  const ordered = [arrivalIndex >= 0 ? remaining.splice(arrivalIndex, 1)[0] : remaining.shift()!];
  while (remaining.length) {
    const current = ordered.at(-1)!;
    remaining.sort((a, b) => haversineKm(current.Cities, a.Cities) - haversineKm(current.Cities, b.Cities)
      || interestMatch(b.Cities, interests) - interestMatch(a.Cities, interests)
      || b.StayPriority - a.StayPriority || a.Cities.Name.localeCompare(b.Cities.Name));
    ordered.push(remaining.shift()!);
  }
  return ordered.map((stop, index) => ({ ...stop, SortOrder: index + 1 }));
}
export function routeResponse(tripDraftId: string, stops: Stop[], interests: string[], arrivalDay: ArrivalDayChoice = {
  arrivalDayPreference: "decide_later", arrivalColomboActivities: [],
}) {
  const ordered = [...stops].sort((a, b) => a.SortOrder - b.SortOrder);
  let distance = 0;
  if (ordered.length && ordered[0].Cities.Name.toLowerCase() !== "colombo") {
    distance += haversineKm({ Latitude: 6.9271, Longitude: 79.8612 }, ordered[0].Cities);
  }
  for (let i = 1; i < ordered.length; i++) distance += haversineKm(ordered[i - 1].Cities, ordered[i].Cities);
  const days: { dayNumber: number; city: string; activities: string[]; summary: string }[] = [{
    dayNumber: 1, city: "Colombo", activities: arrivalDay.arrivalDayPreference === "visit" ? arrivalDay.arrivalColomboActivities : [],
    summary: arrivalDaySummary(arrivalDay),
  }];
  for (const stop of ordered) {
    const activities = [...stop.Cities.CityActivities].sort((a, b) =>
      Number(interests.some((term) => b.Name.toLowerCase().includes(term.toLowerCase()) || b.Category.toLowerCase().includes(term.toLowerCase())))
      - Number(interests.some((term) => a.Name.toLowerCase().includes(term.toLowerCase()) || a.Category.toLowerCase().includes(term.toLowerCase())))
      || a.Name.localeCompare(b.Name));
    for (let night = 0; night < stop.StayNights; night++) {
      const activity = activities.length ? activities[night % activities.length].Name : "Explore the city";
      const dayNumber = days.length + 1;
      days.push({ dayNumber, city: stop.Cities.Name, activities: [activity], summary: `Day ${dayNumber}: ${stop.Cities.Name} — ${activity}` });
    }
  }
  return { tripDraftId, arrivalDayPreference: arrivalDay.arrivalDayPreference,
    arrivalColomboActivities: arrivalDay.arrivalColomboActivities,
    destinationsCsv: ["Colombo", ...ordered.map((stop) => stop.Cities.Name).filter((name) => name !== "Colombo")].join(", "),
    totalDistanceKm: Math.round(distance * 10) / 10,
    stops: ordered.map((stop) => ({ cityId: stop.CityId, city: stop.Cities.Name, latitude: stop.Cities.Latitude,
      longitude: stop.Cities.Longitude, stayNights: stop.StayNights, stayPriority: stop.StayPriority, sortOrder: stop.SortOrder })), days };
}
