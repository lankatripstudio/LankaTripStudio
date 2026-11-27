"use client";

import { useEffect, useState } from "react";
import { fetchCities } from "@/lib/expertApi";
import type { ArrivalDayChoice, ArrivalDayPreference } from "@/lib/arrivalDay";

const FALLBACK_PLACES = [
  "Gangaramaya Temple", "Galle Face Green", "Colombo National Museum",
  "Pettah Floating Market", "Independence Memorial Hall", "Colombo Lotus Tower",
];
const OPTIONS: { value: ArrivalDayPreference; label: string }[] = [
  { value: "visit", label: "I want to visit places and do activities." },
  { value: "rest", label: "I prefer to rest." },
  { value: "decide_later", label: "I will decide later." },
];

export function ArrivalDaySelector({ value, onChange }: { value: ArrivalDayChoice; onChange: (value: ArrivalDayChoice) => void }) {
  const [places, setPlaces] = useState<string[]>(FALLBACK_PLACES);

  useEffect(() => {
    if (value.arrivalDayPreference !== "visit") return;
    let active = true;
    void fetchCities().then((cities) => {
      const colombo = cities.find((city) => city.name.toLowerCase() === "colombo");
      const catalogPlaces = colombo?.activities.map((activity) => activity.name).filter(Boolean) ?? [];
      if (active) setPlaces([...new Set([...catalogPlaces, ...FALLBACK_PLACES, ...value.arrivalColomboActivities])]);
    }).catch(() => { if (active) setPlaces(FALLBACK_PLACES); });
    return () => { active = false; };
  }, [value.arrivalDayPreference]);

  return <fieldset className="rounded-3xl border border-[#0d2b2a]/15 bg-white p-5 text-[#0d2b2a] sm:p-6">
    <legend className="px-1 text-base font-extrabold">Would you like to visit places or do activities on your arrival day in Sri Lanka?</legend>
    <p className="mt-1 text-xs text-[#46636c]">Arrival location: Bandaranaike International Airport / Colombo</p>
    <div className="mt-4 grid gap-3 md:grid-cols-3">
      {OPTIONS.map((option) => <label key={option.value} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm font-bold ${value.arrivalDayPreference === option.value ? "border-[#0d2b2a] bg-[#b6fce1]/50" : "border-[#0d2b2a]/15 hover:border-[#0d2b2a]/50"}`}>
        <input type="radio" name="arrivalDayPreference" value={option.value} checked={value.arrivalDayPreference === option.value}
          onChange={() => onChange({ arrivalDayPreference: option.value, arrivalColomboActivities: option.value === "visit" ? value.arrivalColomboActivities : [] })}
          className="mt-0.5 size-4 accent-[#0d2b2a]" />{option.label}
      </label>)}
    </div>
    {value.arrivalDayPreference === "visit" && <div className="mt-5 border-t border-[#0d2b2a]/10 pt-4">
      <p className="text-sm font-bold">Choose Colombo places and activities</p>
      <p className="mt-1 text-xs text-[#46636c]">Select every place you want on Day 1. Colombo catalog attractions appear when available.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {places.map((place) => <label key={place} className="flex cursor-pointer items-start gap-2 rounded-xl border border-[#0d2b2a]/15 p-3 text-xs font-semibold">
          <input type="checkbox" checked={value.arrivalColomboActivities.includes(place)} onChange={() => onChange({ ...value,
            arrivalColomboActivities: value.arrivalColomboActivities.includes(place)
              ? value.arrivalColomboActivities.filter((name) => name !== place)
              : [...value.arrivalColomboActivities, place],
          })} className="mt-0.5 size-4 accent-[#0d2b2a]" />{place}
        </label>)}
      </div>
    </div>}
  </fieldset>;
}
