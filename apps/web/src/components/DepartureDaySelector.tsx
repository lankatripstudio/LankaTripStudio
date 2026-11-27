"use client";

import { useEffect, useState } from "react";
import { fetchCities } from "@/lib/expertApi";
import { airportTransferHours, sightseeingWindowHours, type DepartureDayChoice, type DepartureDayPreference } from "@/lib/departureDay";

interface Place { name: string; hours: number }
const OPTIONS: { value: DepartureDayPreference; label: string }[] = [
  { value: "visit", label: "I want to visit places and do activities." },
  { value: "airport_direct", label: "I prefer to travel directly to the airport." },
  { value: "decide_later", label: "I will decide later." },
];
function fallback(city: string): Place[] {
  const name = city.toLowerCase();
  if (name.includes("negombo")) return [{ name: "Negombo Lagoon morning walk", hours: 1 }, { name: "Negombo Beach stroll", hours: 1 }];
  if (name.includes("colombo")) return [{ name: "Colombo Fort morning walk", hours: 1 },
    { name: "Galle Face Green stroll", hours: 1 }, { name: "Gangaramaya Temple visit", hours: 1.25 }];
  return [{ name: `${city} morning walk`, hours: 1 }, { name: `${city} local market visit`, hours: 1.25 }];
}
export function DepartureDaySelector({ value, onChange, finalCity }: {
  value: DepartureDayChoice; onChange: (value: DepartureDayChoice) => void; finalCity: string;
}) {
  const [places, setPlaces] = useState<Place[]>(() => fallback(finalCity));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (value.departureDayPreference !== "visit") return;
    let active = true;
    void fetchCities().then((cities) => {
      const city = cities.find((item) => item.name.toLowerCase() === finalCity.toLowerCase());
      const listed = city?.activities.filter((item) => item.durationHours > 0 && item.durationHours <= 1.75)
        .map((item) => ({ name: item.name, hours: item.durationHours })) ?? [];
      if (active) setPlaces([...new Map([...fallback(finalCity), ...listed]
        .map((place) => [place.name, place])).values()]);
    }).catch(() => { if (active) setPlaces(fallback(finalCity)); });
    return () => { active = false; };
  }, [finalCity, value.departureDayPreference]);

  const windowHours = sightseeingWindowHours(value.departureTime, finalCity);
  const suitable = places.filter((place) => Math.max(place.hours, 1.25) <= windowHours);
  const selectedHours = value.departureActivities.reduce((sum, name) => sum + Math.max(places.find((place) => place.name === name)?.hours ?? 1.25, 1.25), 0);
  const cutoffMinutes = value.departureTime ? value.departureTime.split(":").map(Number)
    .reduce((hour, minute, index) => index === 0 ? hour * 60 : hour + minute, 0) - 180 - airportTransferHours(finalCity) * 60 : 0;
  const cutoff = cutoffMinutes > 0 ? `${String(Math.floor(cutoffMinutes / 60)).padStart(2, "0")}:${String(Math.round(cutoffMinutes % 60)).padStart(2, "0")}` : "before 08:00";
  return <fieldset className="rounded-3xl border border-[#0d2b2a]/15 bg-white p-5 text-[#0d2b2a] sm:p-6">
    <legend className="px-1 text-base font-extrabold">Would you like to visit places or do activities on your departure day?</legend>
    <p className="mt-1 text-xs text-[#46636c]">Final city: {finalCity} · Bandaranaike International Airport (CMB)</p>
    <div className="mt-4 grid gap-3 md:grid-cols-3">{OPTIONS.map((option) =>
      <label key={option.value} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm font-bold ${value.departureDayPreference === option.value ? "border-[#0d2b2a] bg-[#b6fce1]/50" : "border-[#0d2b2a]/15 hover:border-[#0d2b2a]/50"}`}>
        <input type="radio" name="departureDayPreference" value={option.value} checked={value.departureDayPreference === option.value}
          onChange={() => { setError(null); onChange({ ...value, departureDayPreference: option.value,
            departureActivities: option.value === "visit" ? value.departureActivities : [] }); }} className="mt-0.5 size-4 accent-[#0d2b2a]" />{option.label}
      </label>)}</div>
    {value.departureDayPreference === "visit" && <div className="mt-5 border-t border-[#0d2b2a]/10 pt-4">
      <label className="text-sm font-bold">Departure Flight Time
        <input type="time" value={value.departureTime} onChange={(event) => { setError(null); onChange({ ...value, departureTime: event.target.value, departureActivities: [] }); }}
          className="mt-2 block w-full max-w-xs rounded-xl border border-[#0d2b2a]/20 p-3 text-sm" required />
      </label>
      <p className="mt-2 text-xs text-[#46636c]">Allow 3 hours at CMB plus about {airportTransferHours(finalCity)} hours from {finalCity}. Assuming an 08:00 sightseeing start, finish by {cutoff}.</p>
      {!value.departureTime ? <p className="mt-3 text-xs font-semibold">Choose your flight time to see suitable activities.</p>
        : suitable.length === 0 ? <p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-900">This flight leaves too little time for safe sightseeing. Choose direct airport travel or decide later.</p>
          : <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{suitable.map((place) =>
            <label key={place.name} className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#0d2b2a]/15 p-3 text-xs font-semibold">
              <input type="checkbox" checked={value.departureActivities.includes(place.name)} onChange={() => {
                const selected = value.departureActivities.includes(place.name);
                if (!selected && selectedHours + Math.max(place.hours, 1.25) > windowHours) { setError("These activities exceed the safe sightseeing window before your airport transfer."); return; }
                setError(null); onChange({ ...value, departureActivities: selected
                  ? value.departureActivities.filter((name) => name !== place.name) : [...value.departureActivities, place.name] });
              }} className="mt-0.5 size-4 accent-[#0d2b2a]" />{place.name} · about {place.hours} h
            </label>)}</div>}
      {error && <p role="alert" className="mt-2 text-xs font-semibold text-red-700">{error}</p>}
    </div>}
  </fieldset>;
}
