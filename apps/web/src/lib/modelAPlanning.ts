import { CITIES_DATABASE } from "@/lib/knowledgeBase";
import type { CityData, CityPlace } from "@/types/travel";
import { arrivalDayNote, arrivalDayTitle, type ArrivalDayChoice, DEFAULT_ARRIVAL_DAY } from "@/lib/arrivalDay";
import { assessRoute, maxDestinations } from "@/lib/routeFeasibility";
import { departureDayNote, departureDayTitle, type DepartureDayChoice, DEFAULT_DEPARTURE_DAY } from "@/lib/departureDay";

export interface ModelAStop {
  cityId: string;
  stayNights: number;
  priority: 1 | 2 | 3;
}

export interface ModelADay {
  dayNumber: number;
  date: string;
  city: string;
  title: string;
  morning: string;
  afternoon: string;
  evening: string;
  activities: string[];
}

export function haversineKm(a: CityData, b: CityData): number {
  const toRadians = (degrees: number) => degrees * Math.PI / 180;
  const latitude = toRadians(b.lat - a.lat);
  const longitude = toRadians(b.lng - a.lng);
  const angle = Math.sin(latitude / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(longitude / 2) ** 2;
  return 6371.0088 * 2 * Math.asin(Math.sqrt(Math.min(1, angle)));
}

const interestTerms: Record<string, string[]> = {
  "Cultural & Heritage": ["cultur", "heritage", "temple"],
  "Nature & Scenery": ["nature", "scenic", "tea", "waterfall"],
  "Wildlife & Safari": ["wildlife", "safari", "animal"],
  "Beaches & Relaxation": ["beach", "coast", "surf"],
  "Adventure & Sports": ["adventure", "sport", "hike"],
  "Food & Culinary": ["food", "culinary", "dining"],
};

function placeMatches(category: string, name: string, interests: string[]): boolean {
  const text = `${category} ${name}`.toLowerCase();
  return interests.some((interest) => (interestTerms[interest] ?? [interest.toLowerCase()])
    .some((term) => text.includes(term)));
}

function interestScore(city: CityData, interests: string[]): number {
  return interests.reduce((total, interest) => {
    return total + (city.primaryInterests.includes(interest) ? 4 : 0) +
      city.places.filter((place) => placeMatches(place.category, place.name, [interest])).length;
  }, 0);
}

export function matchedCities(interests: string[]): CityData[] {
  return [...CITIES_DATABASE].sort((a, b) =>
    interestScore(b, interests) - interestScore(a, interests) || a.name.localeCompare(b.name));
}

export function rankedPlaces(city: CityData, interests: string[]): CityPlace[] {
  return [...city.places].sort((a, b) =>
    Number(placeMatches(b.category, b.name, interests)) - Number(placeMatches(a.category, a.name, interests)) ||
    a.name.localeCompare(b.name));
}

export function suggestedActivityIds(stops: ModelAStop[], interests: string[]): string[] {
  return stops.flatMap((stop) => {
    const city = CITIES_DATABASE.find((item) => item.id === stop.cityId);
    return city ? rankedPlaces(city, interests).slice(0, 2).map((place) => place.id) : [];
  });
}

export function suggestedStops(interests: string[], durationDays: number): ModelAStop[] {
  const count = Math.min(maxDestinations(durationDays) + 1, Math.floor((durationDays - 1) / 2), durationDays >= 10 ? 4 : 3);
  const ranked = matchedCities(interests);
  const colombo = CITIES_DATABASE.find((city) => city.name === "Colombo");
  const selected = colombo ? [colombo] : [];
  for (const city of ranked.filter((item) => item.id !== colombo?.id)) {
    if (selected.length >= count) break;
    const trial = [...selected, city];
    const check = assessRoute(trial.map((item) => ({ id: item.id, name: item.name, lat: item.lat, lng: item.lng })), durationDays);
    if (!check.errors.length) selected.push(city);
  }
  return balanceNights(selected.map((city, index) => ({ cityId: city.id, stayNights: 2,
    priority: (index === 0 ? 3 : 2) as 2 | 3 })), durationDays);
}

export function balanceNights(stops: ModelAStop[], durationDays: number): ModelAStop[] {
  if (!stops.length) return [];
  const nights = durationDays - 1;
  if (stops.length * 2 > nights) return stops;
  const balanced = stops.map((stop) => ({ ...stop, stayNights: 2 }));
  let remaining = nights - balanced.length * 2;
  const ranked = balanced.map((stop, index) => ({ index, priority: stop.priority }))
    .sort((a, b) => b.priority - a.priority || a.index - b.index);
  for (let index = 0; remaining > 0; index++, remaining--) balanced[ranked[index % ranked.length].index].stayNights++;
  return balanced;
}

export function shortestRoute(stops: ModelAStop[]): { stops: ModelAStop[]; distanceKm: number } {
  if (!stops.length) return { stops: [], distanceKm: 0 };
  const assessment = assessRoute(stops.map((stop) => {
    const city = CITIES_DATABASE.find((item) => item.id === stop.cityId)!;
    return { id: city.id, name: city.name, lat: city.lat, lng: city.lng };
  }), stops.reduce((sum, stop) => sum + stop.stayNights, 0) + 1);
  const colomboStop = stops.find((stop) => CITIES_DATABASE.find((city) => city.id === stop.cityId)?.name === "Colombo");
  return { stops: [...(colomboStop ? [colomboStop] : []), ...assessment.ordered.slice(1)
    .map((city) => stops.find((stop) => stop.cityId === city.id)).filter((stop): stop is ModelAStop => Boolean(stop))],
    distanceKm: Math.round(assessment.legs.reduce((sum, leg) => sum + leg.directKm, 0)) };
}

export function itineraryDays(stops: ModelAStop[], interests: string[], startDate: string, selectedPlaceIds: string[], arrivalDay: ArrivalDayChoice = DEFAULT_ARRIVAL_DAY,
  departureDay: DepartureDayChoice = DEFAULT_DEPARTURE_DAY): ModelADay[] {
  if (!startDate || !stops.length) return [];
  const days: ModelADay[] = [];
  let previousCity: CityData | undefined;
  for (const stop of stops) {
    const city = CITIES_DATABASE.find((item) => item.id === stop.cityId);
    if (!city) continue;
    const arrivalPlaces = new Set(arrivalDay.arrivalDayPreference === "visit"
      ? arrivalDay.arrivalColomboActivities.map((name) => name.toLowerCase()) : []);
    const places = rankedPlaces(city, interests).filter((place) => selectedPlaceIds.includes(place.id)
      && !(city.name === "Colombo" && arrivalPlaces.has(place.name.toLowerCase())));
    for (let night = 0; night < stop.stayNights; night++) {
      const dayNumber = days.length + 1;
      if (dayNumber === 1) {
        days.push({ dayNumber: 1, date: startDate, city: "Colombo", title: arrivalDayTitle(arrivalDay.arrivalDayPreference),
          morning: "Arrive at Bandaranaike International Airport and transfer to Colombo.",
          afternoon: arrivalDayNote(arrivalDay), evening: arrivalDay.arrivalDayPreference === "rest"
            ? "Rest at your Colombo hotel." : "Enjoy a flexible evening in Colombo.",
          activities: arrivalDay.arrivalDayPreference === "visit" ? arrivalDay.arrivalColomboActivities : [] });
        continue;
      }
      const first = previousCity ? places[night === 0 ? 0 : night * 2 - 1] : places[(night - 1) * 2];
      const second = previousCity ? (night === 0 ? undefined : places[night * 2]) : places[(night - 1) * 2 + 1];
      const transfer = night === 0 && previousCity;
      days.push({
        dayNumber,
        date: new Date(Date.parse(`${startDate}T00:00:00Z`) + (dayNumber - 1) * 86_400_000).toISOString().slice(0, 10),
        city: city.name,
        title: transfer ? `Travel to ${city.name}` : `Explore ${city.name}`,
        morning: transfer
          ? `Travel from ${previousCity!.name} to ${city.name}; the Haversine separation is about ${Math.round(haversineKm(previousCity!, city))} km (road travel is longer).`
          : first ? `Visit ${first.name}. ${first.description}` : `Explore ${city.name} at your own pace.`,
        afternoon: transfer
          ? first ? `Explore ${first.name}. ${first.description}` : `Enjoy free time in ${city.name}.`
          : second ? `Discover ${second.name}. ${second.description}` : `Enjoy free time in ${city.name}.`,
        evening: `Enjoy an unhurried evening in ${city.name}.`,
        activities: [...new Set([first?.name, ...(transfer ? [] : [second?.name])]
          .filter((name): name is string => Boolean(name)))],
      });
    }
    previousCity = city;
  }
  const last = previousCity;
  if (last) {
    const dayNumber = days.length + 1;
    days.push({ dayNumber,
      date: new Date(Date.parse(`${startDate}T00:00:00Z`) + (dayNumber - 1) * 86_400_000).toISOString().slice(0, 10),
      city: last.name, title: departureDayTitle(departureDay),
      morning: departureDay.departureDayPreference === "visit" ? `Visit ${departureDay.departureActivities.join(", ")}.` :
        departureDay.departureDayPreference === "airport_direct" ? "Check out and travel directly to the airport." : "Keep the morning flexible.",
      afternoon: departureDayNote(departureDay),
      evening: "End of planned itinerary.", activities: departureDay.departureDayPreference === "visit" ? departureDay.departureActivities : [],
    });
  }
  return days;
}
