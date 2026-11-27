import { money, roundMoney } from "../lib/core";
import type { Prisma } from "../generated/prisma/client";
import { arrivalDaySummary, type ArrivalDayChoice } from "./arrivalDay";
import { assessRoute } from "../utils/routeFeasibility";
import { departureDaySummary, type DepartureDayChoice, DEFAULT_DEPARTURE_DAY } from "./departureDay";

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
  void interests;
  const assessment = assessRoute(stops.map((stop) => ({ id: stop.CityId, name: stop.Cities.Name,
    lat: stop.Cities.Latitude, lng: stop.Cities.Longitude })), stops.reduce((sum, stop) => sum + stop.StayNights, 0) + 1);
  const ordered = [
    ...stops.filter((stop) => stop.Cities.Name.toLowerCase() === "colombo"),
    ...assessment.ordered.slice(1).map((city) => stops.find((stop) => stop.CityId === city.id)!),
  ];
  return ordered.map((stop, index) => ({ ...stop, SortOrder: index + 1 }));
}
export function routeResponse(tripDraftId: string, stops: Stop[], interests: string[], arrivalDay: ArrivalDayChoice = {
  arrivalDayPreference: "decide_later", arrivalColomboActivities: [],
}, departureDay: DepartureDayChoice = DEFAULT_DEPARTURE_DAY) {
  const ordered = [...stops].sort((a, b) => a.SortOrder - b.SortOrder);
  const feasibility = assessRoute(ordered.map((stop) => ({ id: stop.CityId, name: stop.Cities.Name,
    lat: stop.Cities.Latitude, lng: stop.Cities.Longitude })), ordered.reduce((sum, stop) => sum + stop.StayNights, 0) + 1);
  const distance = feasibility.legs.reduce((sum, leg) => sum + leg.directKm, 0);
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
  if (days.length > 1) {
    const last = days[days.length - 1];
    last.activities = departureDay.departureDayPreference === "visit" ? departureDay.departureActivities : [];
    last.summary = `Day ${last.dayNumber}: ${departureDaySummary(departureDay)}`;
  }
  return { tripDraftId, arrivalDayPreference: arrivalDay.arrivalDayPreference,
    arrivalColomboActivities: arrivalDay.arrivalColomboActivities,
    ...departureDay,
    destinationsCsv: ["Colombo", ...ordered.map((stop) => stop.Cities.Name).filter((name) => name !== "Colombo")].join(", "),
    totalDistanceKm: Math.round(distance * 10) / 10,
    estimatedRoadKm: feasibility.legs.reduce((sum, leg) => sum + leg.roadKm, 0),
    estimatedDriveHours: feasibility.totalDriveHours, driveLegs: feasibility.legs, routeWarnings: feasibility.warnings,
    stops: ordered.map((stop) => ({ cityId: stop.CityId, city: stop.Cities.Name, latitude: stop.Cities.Latitude,
      longitude: stop.Cities.Longitude, stayNights: stop.StayNights, stayPriority: stop.StayPriority, sortOrder: stop.SortOrder })), days };
}
