"use client";

import { Minus, Plus } from "lucide-react";
import type { PlannerState } from "@/lib/planner";
import { tripLength } from "@/lib/planner";
import { TIERS } from "@/lib/site";
import { todayLocalYYYYMMDD } from "@/lib/tripDates";
import { Field, Input } from "@/components/ui/Field";
import { Group, OptionTile, StepTitle } from "@/components/plan/Choice";
import type { TourPreferences } from "@/types/travel";

type Update = (patch: Partial<TourPreferences>, extra?: Partial<PlannerState>) => void;

export function StepDates({ state, update }: { state: PlannerState; update: Update }) {
  const p = state.preferences;
  const days = tripLength(state);
  const today = todayLocalYYYYMMDD();
  const setChildren = (count: number) => update({ children: count, childrenAges: Array.from({ length: count }, (_, i) => p.childrenAges[i] ?? null) });

  return (
    <div>
      <StepTitle title="When are you coming, and who with?">Day 1 starts in Colombo when you land. Your last day ends at the airport.</StepTitle>

      <Group title="Your dates" hint={days ? `${days} days in Sri Lanka` : "3 to 31 days"}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Arrival in Colombo" htmlFor="arrival">
            <Input id="arrival" type="date" min={today} value={p.startDate}
              onChange={(event) => update({ startDate: event.target.value })} />
          </Field>
          <Field label="Departure from Colombo" htmlFor="departure">
            <Input id="departure" type="date" min={p.startDate || today} value={state.departureDate}
              onChange={(event) => update({}, { departureDate: event.target.value })} />
          </Field>
        </div>
      </Group>

      <Group title="Travellers">
        <div className="grid gap-3 sm:grid-cols-2">
          <Counter label="Adults" hint="13 and over" value={p.adults} min={1} max={12} onChange={(adults) => update({ adults })} />
          <Counter label="Children" hint="0 to 12" value={p.children} min={0} max={8} onChange={setChildren} />
        </div>
        {p.children > 0 && (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {p.childrenAges.map((age, index) => (
              <Field key={index} label={`Child ${index + 1} age`} htmlFor={`child-${index}`}>
                <Input id={`child-${index}`} type="number" inputMode="numeric" min={0} max={12} value={age ?? ""}
                  onChange={(event) => {
                    const next = [...p.childrenAges];
                    next[index] = event.target.value === "" ? null : Number(event.target.value);
                    update({ childrenAges: next });
                  }} />
              </Field>
            ))}
          </div>
        )}
      </Group>

      <Group title="How do you like to stay?">
        <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
          {TIERS.map((tier) => (
            <OptionTile key={tier.id} selected={p.tier === tier.id} onClick={() => update({ tier: tier.id })} title={tier.label} line={tier.line} />
          ))}
        </div>
      </Group>
    </div>
  );
}

function Counter({ label, hint, value, min, max, onChange }: { label: string; hint: string; value: number; min: number; max: number; onChange: (value: number) => void }) {
  const button = "grid size-9 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-lagoon hover:text-lagoon disabled:opacity-35";
  return (
    <div className="flex items-center justify-between rounded-xl border border-line bg-white px-3.5 py-2.5">
      <div><p className="text-[0.92rem] font-semibold">{label}</p><p className="text-xs text-ink-faint">{hint}</p></div>
      <div className="flex items-center gap-3">
        <button type="button" className={button} onClick={() => onChange(value - 1)} disabled={value <= min} aria-label={`Fewer ${label.toLowerCase()}`}><Minus size={16} /></button>
        <span className="w-6 text-center text-lg font-semibold" aria-live="polite">{value}</span>
        <button type="button" className={button} onClick={() => onChange(value + 1)} disabled={value >= max} aria-label={`More ${label.toLowerCase()}`}><Plus size={16} /></button>
      </div>
    </div>
  );
}
