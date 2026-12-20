"use client";

import { BedDouble, CalendarClock, Plane, Sun } from "lucide-react";
import type { PlannerState } from "@/lib/planner";
import { finalCityFor } from "@/lib/planner";
import { Field, Input } from "@/components/ui/Field";
import { Chip, Group, OptionTile, StepTitle } from "@/components/plan/Choice";
import type { CityData, TourPreferences } from "@/types/travel";
import { useT } from "@/lib/i18n";

type Update = (patch: Partial<TourPreferences>) => void;

export function StepArrival({ state, update, cities }: { state: PlannerState; update: Update; cities: CityData[] }) {
  const { t } = useT();
  const p = state.preferences;
  const colombo = cities.find((city) => city.name === "Colombo");
  const finalCity = p.departureDayPreference === "visit" ? finalCityFor(state, cities) : null;
  const finalPlaces = cities.find((city) => city.name === finalCity)?.places ?? [];
  const toggle = (list: string[], value: string) => list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  return (
    <div>
      <StepTitle title={t("sa.title")}>{t("sa.intro")}</StepTitle>

      <Group title={t("sa.land")} hint={t("iq.optional")}>
        <div className="max-w-xs">
          <Field label={t("sa.landTime")} htmlFor="landing">
            <Input id="landing" type="time" value={p.flightArrivalTime} onChange={(event) => update({ flightArrivalTime: event.target.value })} />
          </Field>
        </div>
      </Group>

      <Group title={t("sa.arrival")}>
        <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
          <OptionTile selected={p.arrivalDayPreference === "rest"} onClick={() => update({ arrivalDayPreference: "rest", arrivalColomboActivities: [] })}
            icon={<BedDouble size={17} />} title={t("sa.rest")} line={t("sa.rest.x")} />
          <OptionTile selected={p.arrivalDayPreference === "visit"} onClick={() => update({ arrivalDayPreference: "visit" })}
            icon={<Sun size={17} />} title={t("sa.colombo")} line={t("sa.colombo.x")} />
          <OptionTile selected={p.arrivalDayPreference === "decide_later"} onClick={() => update({ arrivalDayPreference: "decide_later", arrivalColomboActivities: [] })}
            icon={<CalendarClock size={17} />} title={t("sa.later")} line={t("sa.later.x")} />
        </div>
        {p.arrivalDayPreference === "visit" && (
          <div className="mt-3 flex flex-wrap gap-2">
            {(colombo?.places ?? []).map((place) => (
              <Chip key={place.id} selected={p.arrivalColomboActivities.includes(place.name)}
                onClick={() => update({ arrivalColomboActivities: toggle(p.arrivalColomboActivities, place.name) })}>{place.name}</Chip>
            ))}
            {!colombo?.places.length && <p className="text-sm text-ink-faint">{t("sa.noColombo")}</p>}
          </div>
        )}
      </Group>

      <Group title={t("sa.departure")}>
        <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
          <OptionTile selected={p.departureDayPreference === "airport_direct"} onClick={() => update({ departureDayPreference: "airport_direct", departureActivities: [] })}
            icon={<Plane size={17} />} title={t("sa.direct")} line={t("sa.direct.x")} />
          <OptionTile selected={p.departureDayPreference === "visit"} onClick={() => update({ departureDayPreference: "visit" })}
            icon={<Sun size={17} />} title={t("sa.last")} line={t("sa.last.x")} />
          <OptionTile selected={p.departureDayPreference === "decide_later"} onClick={() => update({ departureDayPreference: "decide_later", departureActivities: [] })}
            icon={<CalendarClock size={17} />} title={t("sa.later")} line={t("sa.later.x")} />
        </div>
        {p.departureDayPreference === "visit" && (
          <div className="mt-5 space-y-4">
            <div className="max-w-xs">
              <Field label={t("sa.flightOut")} htmlFor="flight-out">
                <Input id="flight-out" type="time" value={p.departureTime} onChange={(event) => update({ departureTime: event.target.value })} />
              </Field>
            </div>
            <div>
              <p className="text-sm font-semibold">{t("sa.lastNight", { city: finalCity ?? "" })}</p>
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
