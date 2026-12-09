"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { STEPS, buildItinerary, clearState, initialState, loadState, saveState, validateStep, type PlannerState } from "@/lib/planner";
import { Button } from "@/components/ui/Button";
import { Alert, Skeleton, Spinner } from "@/components/ui/Feedback";
import { StepDates } from "@/components/plan/StepDates";
import { StepStyle } from "@/components/plan/StepStyle";
import { StepArrival } from "@/components/plan/StepArrival";
import { ItineraryView } from "@/components/plan/ItineraryView";
import { cx } from "@/lib/cx";
import type { TourPreferences } from "@/types/travel";

export function PlannerWizard() {
  const query = useSearchParams();
  const { cities, loading, error: catalogError } = usePublicCatalog();
  const [state, setState] = useState<PlannerState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [building, setBuilding] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  // Restore an unfinished plan, unless the visitor arrived with new choices from another page.
  useEffect(() => {
    const fresh = ["days", "pace", "interests", "cities", "mode", "model"].some((key) => query.has(key));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState((fresh ? null : loadState()) ?? initialState(query));
  }, [query]);

  useEffect(() => { if (state) saveState(state); }, [state]);

  if (!state) return <div className="container-page py-16"><Skeleton className="h-[32rem]" /></div>;

  const update = (patch: Partial<TourPreferences>, extra: Partial<PlannerState> = {}) => {
    setError(null);
    setState((current) => current && ({ ...current, ...extra, itinerary: null, preferences: { ...current.preferences, ...patch } }));
  };
  const goTo = (step: number) => {
    setState((current) => current && { ...current, step });
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const next = () => {
    const problem = validateStep(state.step, state, cities);
    if (problem) { setError(problem); return; }
    setError(null);
    if (state.step < 2) { goTo(state.step + 1); return; }
    setBuilding(true);
    // Let the "building" state paint before the planner runs.
    window.setTimeout(() => {
      try {
        const itinerary = buildItinerary(state, cities);
        setState((current) => current && { ...current, itinerary, step: 3 });
        top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "We couldn't build that route. Try changing your places or dates.");
      } finally {
        setBuilding(false);
      }
    }, 350);
  };
  const restart = () => { clearState(); setError(null); setState(initialState(new URLSearchParams())); };

  const showResult = state.step === 3 && state.itinerary;

  return (
    <div ref={top} className="container-page scroll-mt-24 py-10 md:py-14">
      {/* Progress */}
      <ol className="no-scrollbar flex gap-2 overflow-x-auto pb-2" aria-label="Planner steps">
        {STEPS.map((label, index) => {
          const done = index < state.step || (index === 3 && showResult);
          const current = index === state.step;
          const reachable = index < state.step || (index === 3 && Boolean(state.itinerary));
          return (
            <li key={label} className="shrink-0">
              <button type="button" disabled={!reachable} onClick={() => goTo(index)} aria-current={current ? "step" : undefined}
                className={cx("flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition",
                  current ? "bg-lagoon text-white" : done ? "bg-lagoon-soft text-lagoon-deep hover:bg-lagoon-soft/70" : "bg-shell text-ink-faint ring-1 ring-line")}>
                <span className={cx("grid size-5 place-items-center rounded-full text-[0.7rem]", current ? "bg-white/25" : done ? "bg-lagoon text-white" : "bg-mist")}>
                  {done && !current ? <Check size={12} strokeWidth={3} /> : index + 1}
                </span>
                {label}
              </button>
            </li>
          );
        })}
      </ol>

      {catalogError && <Alert className="mt-6">{catalogError}</Alert>}

      {showResult ? (
        <div className="mt-10">
          <ItineraryView state={state} days={state.itinerary!} cities={cities}
            onEdit={goTo} onRestart={restart} onSaved={(id) => setState((current) => current && { ...current, savedDraftId: id })} />
        </div>
      ) : (
        <div className="card mt-8 p-6 md:p-10">
          {loading && state.step > 0 ? <Skeleton className="h-96" /> : (
            <>
              {state.step === 0 && <StepDates state={state} update={update} />}
              {state.step === 1 && <StepStyle state={state} update={update} cities={cities} />}
              {state.step === 2 && <StepArrival state={state} update={update} cities={cities} />}
            </>
          )}
          {error && <Alert className="mt-8">{error}</Alert>}
          <div className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-6">
            <Button variant="ghost" onClick={() => goTo(Math.max(0, state.step - 1))} disabled={state.step === 0}><ArrowLeft size={17} /> Back</Button>
            <Button size="lg" onClick={next} disabled={building || (state.step > 0 && loading)}>
              {building ? <><Spinner /> Building your route…</> : state.step === 2 ? <><Sparkles size={18} /> Build my route</> : <>Continue <ArrowRight size={18} /></>}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
