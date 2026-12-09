"use client";

import { BedDouble, CalendarClock, Plane, Sun } from "lucide-react";
import type { PlannerState } from "@/lib/planner";
import { finalCityFor } from "@/lib/planner";
import { Field, Input } from "@/components/ui/Field";
import { Chip, ChoiceCard, Group, StepTitle } from "@/components/plan/Choice";
import type { CityData, TourPreferences } from "@/types/travel";

type Update = (patch: Partial<TourPreferences>) => void;

export function StepArrival({ state, update, cities }: { state: PlannerState; update: Update; cities: CityData[] }) {
  const p = state.preferences;
  const colombo = cities.find((city) => city.name === "Colombo");
  const finalCity = p.departureDayPreference === "visit" ? finalCityFor(state, cities) : null;
  const finalPlaces = cities.find((city) => city.name === finalCity)?.places ?? [];
  const toggle = (list: string[], value: string) => list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  return (
    <div>
      <StepTitle title="First and last days">Long flights are tiring. Tell us how you would like to spend the day you land and the day you leave.</StepTitle>

      <Group title="When does your flight land?" hint="Optional">
        <div className="max-w-xs">
          <Field label="Landing time in Colombo (CMB)" htmlFor="landing">
            <Input id="landing" type="time" value={p.flightArrivalTime} onChange={(event) => update({ flightArrivalTime: event.target.value })} />
          </Field>
        </div>
      </Group>

      <Group title="Arrival day">
        <div className="grid gap-3 md:grid-cols-3">
          <ChoiceCard selected={p.arrivalDayPreference === "rest"} onClick={() => update({ arrivalDayPreference: "rest", arrivalColomboActivities: [] })}
            icon={<BedDouble size={19} />} title="Rest and settle in" description="Check in and take it easy." />
          <ChoiceCard selected={p.arrivalDayPreference === "visit"} onClick={() => update({ arrivalDayPreference: "visit" })}
            icon={<Sun size={19} />} title="See a little of Colombo" description="A few easy stops near the hotel." />
          <ChoiceCard selected={p.arrivalDayPreference === "decide_later"} onClick={() => update({ arrivalDayPreference: "decide_later", arrivalColomboActivities: [] })}
            icon={<CalendarClock size={19} />} title="Decide later" description="Keep the day open for now." />
        </div>
        {p.arrivalDayPreference === "visit" && (
          <div className="mt-4 flex flex-wrap gap-2">
            {(colombo?.places ?? []).map((place) => (
              <Chip key={place.id} selected={p.arrivalColomboActivities.includes(place.name)}
                onClick={() => update({ arrivalColomboActivities: toggle(p.arrivalColomboActivities, place.name) })}>{place.name}</Chip>
            ))}
            {!colombo?.places.length && <p className="text-sm text-ink-faint">No Colombo places are listed yet.</p>}
          </div>
        )}
      </Group>

      <Group title="Departure day">
        <div className="grid gap-3 md:grid-cols-3">
          <ChoiceCard selected={p.departureDayPreference === "airport_direct"} onClick={() => update({ departureDayPreference: "airport_direct", departureActivities: [] })}
            icon={<Plane size={19} />} title="Straight to the airport" description="No stops on the way." />
          <ChoiceCard selected={p.departureDayPreference === "visit"} onClick={() => update({ departureDayPreference: "visit" })}
            icon={<Sun size={19} />} title="One last morning out" description="A stop or two before the transfer." />
          <ChoiceCard selected={p.departureDayPreference === "decide_later"} onClick={() => update({ departureDayPreference: "decide_later", departureActivities: [] })}
            icon={<CalendarClock size={19} />} title="Decide later" description="Keep the day open for now." />
        </div>
        {p.departureDayPreference === "visit" && (
          <div className="mt-5 space-y-4">
            <div className="max-w-xs">
              <Field label="Flight departure time" htmlFor="flight-out">
                <Input id="flight-out" type="time" value={p.departureTime} onChange={(event) => update({ departureTime: event.target.value })} />
              </Field>
            </div>
            <div>
              <p className="text-sm font-semibold">Your last night is in {finalCity}. Choose what to see:</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {finalPlaces.map((place) => (
                  <Chip key={place.id} selected={p.departureActivities.includes(place.name)}
                    onClick={() => update({ departureActivities: toggle(p.departureActivities, place.name) })}>{place.name}</Chip>
                ))}
              </div>
            </div>
          </div>
        )}
      </Group>
    </div>
  );
}
