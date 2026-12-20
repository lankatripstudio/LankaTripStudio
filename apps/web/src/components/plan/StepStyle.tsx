"use client";

import { Compass, MapPinned, Sparkles } from "lucide-react";
import type { PlannerState } from "@/lib/planner";
import { tripLength } from "@/lib/planner";
import { PACES } from "@/lib/site";
import { useT, interestLabel, paceLabel } from "@/lib/i18n";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { planDestinations, tooManyPinned } from "@/lib/expertEngine";
import { maxDestinations } from "@/lib/routeFeasibility";
import { Chip, ChoiceCard, Group, OptionTile, StepTitle } from "@/components/plan/Choice";
import { Alert } from "@/components/ui/Feedback";
import type { CityData, TourPreferences } from "@/types/travel";

type Update = (patch: Partial<TourPreferences>) => void;

export function StepStyle({ state, update, cities }: { state: PlannerState; update: Update; cities: CityData[] }) {
  const { t } = useT();
  const p = state.preferences;
  const days = tripLength(state);
  const catalog = usePublicCatalog();
  // Interests come from the admin console; fall back to the ones the destinations use.
  const interests = catalog.interests.length
    ? catalog.interests.map((item) => ({ id: item.name, label: interestLabel(t, item.name), hint: item.description }))
    : [...new Set(cities.flatMap((city) => city.primaryInterests))].map((name) => ({ id: name, label: interestLabel(t, name), hint: "" }));
  const destinations = cities.filter((city) => city.name !== "Colombo");
  const picked = p.selectedDestinations.filter((name) => name !== "Colombo");
  const limit = maxDestinations(days || 3);

  const toggle = (list: string[], value: string) => list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  const preview = p.planningType === "destination" && picked.length && days >= 3 && !tooManyPinned(picked, days, cities)
    ? planDestinations({ totalDays: days, pace: p.pace, interests: p.interests, pinned: picked, mode: "destination" }, cities) : null;

  return (
    <div>
      <StepTitle title={t("ss.title")}>{t("ss.intro")}</StepTitle>

      <Group title={t("ss.how")}>
        <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
          <OptionTile selected={p.planningType === "experience"} onClick={() => update({ planningType: "experience" })}
            icon={<Sparkles size={17} />} title={t("ss.suggest")} line={t("ss.suggest.x")} />
          <OptionTile selected={p.planningType === "destination"} onClick={() => update({ planningType: "destination" })}
            icon={<MapPinned size={17} />} title={t("ss.know")} line={t("ss.know.x")} />
        </div>
      </Group>

      {p.planningType === "destination" && (
        <Group title={t("ss.places")} hint={days ? t("ss.upTo", { n: limit, days }) : t("ss.upToAny", { n: limit })}>
          <div className="flex flex-wrap gap-2">
            {destinations.map((city) => (
              <Chip key={city.id} selected={picked.includes(city.name)} onClick={() => update({ selectedDestinations: toggle(picked, city.name) })}
                disabled={!picked.includes(city.name) && picked.length >= limit}>
                {city.name}
              </Chip>
            ))}
          </div>
          {preview && preview.autoAdded.length > 0 && (
            <div className="mt-4 rounded-xl bg-lagoon-soft/50 p-3.5 text-sm">
              <p className="flex items-center gap-2 font-semibold text-lagoon-deep"><Compass size={16} /> {t("ss.add")}</p>
              <ul className="mt-2 space-y-1 text-ink-soft">
                {preview.stops.filter((stop) => !stop.pinned).map((stop) => (
                  <li key={stop.city.id}><strong className="text-ink">{stop.city.name}</strong> · {t(stop.nights === 1 ? "it.day" : "it.days", { n: stop.nights })} · {stop.reason}</li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-ink-faint">{t("ss.chosen")}</p>
            </div>
          )}
          {preview?.errors.length ? <Alert className="mt-4">{preview.errors.join(" ")}</Alert> : null}
        </Group>
      )}

      <Group title={p.planningType === "experience" ? t("ss.love") : t("ss.loveOpt")}
        hint={p.planningType === "experience" ? t("ss.oneOrMore") : t("ss.gaps")}>
        <div className="grid gap-2 sm:grid-cols-2">
          {interests.map((interest) => (
            <ChoiceCard key={interest.id} selected={p.interests.includes(interest.id)} onClick={() => update({ interests: toggle(p.interests, interest.id) })}
              title={interest.label} description={interest.hint} />
          ))}
        </div>
      </Group>

      <Group title={t("ss.pace")}>
        <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
          {PACES.map((pace) => (
            <OptionTile key={pace.id} selected={p.pace === pace.id} onClick={() => update({ pace: pace.id })} title={paceLabel(t, pace.id)} line={t(`pace.${pace.id}.line`)} />
          ))}
        </div>
        <p className="mt-2.5 text-xs text-ink-faint">{t(`pace.${p.pace}.detail`)}</p>
      </Group>
    </div>
  );
}
