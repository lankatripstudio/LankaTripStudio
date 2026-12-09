"use client";

import { Compass, MapPinned, Sparkles } from "lucide-react";
import type { PlannerState } from "@/lib/planner";
import { tripLength } from "@/lib/planner";
import { PACES } from "@/lib/site";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { planDestinations, tooManyPinned } from "@/lib/expertEngine";
import { maxDestinations } from "@/lib/routeFeasibility";
import { Chip, ChoiceCard, Group, StepTitle } from "@/components/plan/Choice";
import { Alert } from "@/components/ui/Feedback";
import type { CityData, TourPreferences } from "@/types/travel";

type Update = (patch: Partial<TourPreferences>) => void;

export function StepStyle({ state, update, cities }: { state: PlannerState; update: Update; cities: CityData[] }) {
  const p = state.preferences;
  const days = tripLength(state);
  const catalog = usePublicCatalog();
  // Interests come from the admin console; fall back to the ones the destinations use.
  const interests = catalog.interests.length
    ? catalog.interests.map((item) => ({ id: item.name, label: item.name, hint: item.description }))
    : [...new Set(cities.flatMap((city) => city.primaryInterests))].map((name) => ({ id: name, label: name, hint: "" }));
  const destinations = cities.filter((city) => city.name !== "Colombo");
  const picked = p.selectedDestinations.filter((name) => name !== "Colombo");
  const limit = maxDestinations(days || 3);

  const toggle = (list: string[], value: string) => list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  const preview = p.planningType === "destination" && picked.length && days >= 3 && !tooManyPinned(picked, days, cities)
    ? planDestinations({ totalDays: days, pace: p.pace, interests: p.interests, pinned: picked, mode: "destination" }, cities) : null;

  return (
    <div>
      <StepTitle title="What kind of trip feels right?">The planner uses these answers to choose places, the order, and how long to stay in each.</StepTitle>

      <Group title="How would you like to plan?">
        <div className="grid gap-3 md:grid-cols-2">
          <ChoiceCard selected={p.planningType === "experience"} onClick={() => update({ planningType: "experience" })}
            icon={<Sparkles size={19} />} title="Suggest places for me" description="Choose what you love and we pick the destinations." />
          <ChoiceCard selected={p.planningType === "destination"} onClick={() => update({ planningType: "destination" })}
            icon={<MapPinned size={19} />} title="I know where I want to go" description="Pick your places — we fill any gaps and plan the days." />
        </div>
      </Group>

      {p.planningType === "destination" && (
        <Group title="Places you want to visit" hint={`Up to ${limit} for ${days || "your"} days`}>
          <div className="flex flex-wrap gap-2">
            {destinations.map((city) => (
              <Chip key={city.id} selected={picked.includes(city.name)} onClick={() => update({ selectedDestinations: toggle(picked, city.name) })}
                disabled={!picked.includes(city.name) && picked.length >= limit}>
                {city.name}
              </Chip>
            ))}
          </div>
          {preview && preview.autoAdded.length > 0 && (
            <div className="mt-5 rounded-2xl bg-lagoon-soft/60 p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold text-lagoon-deep"><Compass size={16} /> The planner will also add:</p>
              <ul className="mt-2 space-y-1 text-ink-soft">
                {preview.stops.filter((stop) => !stop.pinned).map((stop) => (
                  <li key={stop.city.id}><strong className="text-ink">{stop.city.name}</strong> · {stop.nights} {stop.nights === 1 ? "day" : "days"} · {stop.reason}</li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-ink-faint">Chosen by your interests, distance from your places, and each place&apos;s ideal stay. Pick a place yourself to replace a suggestion.</p>
            </div>
          )}
          {preview?.errors.length ? <Alert className="mt-4">{preview.errors.join(" ")}</Alert> : null}
        </Group>
      )}

      <Group title={p.planningType === "experience" ? "What do you love?" : "What do you love? (optional)"}
        hint={p.planningType === "experience" ? "Choose one or more" : "Helps us fill any gaps"}>
        <div className="grid gap-3 sm:grid-cols-2">
          {interests.map((interest) => (
            <ChoiceCard key={interest.id} selected={p.interests.includes(interest.id)} onClick={() => update({ interests: toggle(p.interests, interest.id) })}
              title={interest.label} description={interest.hint} />
          ))}
        </div>
      </Group>

      <Group title="Your pace">
        <div className="grid gap-3 md:grid-cols-3">
          {PACES.map((pace) => (
            <ChoiceCard key={pace.id} selected={p.pace === pace.id} onClick={() => update({ pace: pace.id })} title={pace.label}
              description={<><span className="block font-medium text-ink">{pace.line}</span><span className="mt-1 block">{pace.detail}</span></>} />
          ))}
        </div>
      </Group>
    </div>
  );
}
