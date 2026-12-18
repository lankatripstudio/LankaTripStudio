"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Sparkles } from "lucide-react";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { STEPS, buildItinerary, clearState, initialState, loadState, saveState, validateStep, type PlannerState } from "@/lib/planner";
import { Button } from "@/components/ui/Button";
import { Alert, Skeleton, Spinner } from "@/components/ui/Feedback";
import { StepDates } from "@/components/plan/StepDates";
import { StepStyle } from "@/components/plan/StepStyle";
import { StepArrival } from "@/components/plan/StepArrival";
import { TripSummary } from "@/components/plan/TripSummary";
import { ItineraryView } from "@/components/plan/ItineraryView";
import { cx } from "@/lib/cx";
import type { TourPreferences } from "@/types/travel";

const QUESTION_STEPS = STEPS.slice(0, 3);

/**
 * The trip planner: one short question card at a time, with "your trip so far" alongside
 * (a side card on computers, a slim summary on phones) and the Back / Continue buttons always in reach.
 */
export function PlannerWizard() {
  const query = useSearchParams();
  const { cities, loading, error: catalogError } = usePublicCatalog();
  const [state, setState] = useState<PlannerState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [building, setBuilding] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  // Restore an unfinished plan, unless the visitor arrived with new choices from another page.
  useEffect(() => {
    const fresh = ["days", "pace", "interests", "cities", "mode"].some((key) => query.has(key));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState((fresh ? null : loadState()) ?? initialState(query));
  }, [query]);

  useEffect(() => { if (state) saveState(state); }, [state]);

  if (!state) return <div className="container-page pb-16"><Skeleton className="h-[30rem] rounded-[1.75rem]" /></div>;

  const update = (patch: Partial<TourPreferences>, extra: Partial<PlannerState> = {}) => {
    setError(null);
    setState((current) => current && ({ ...current, ...extra, itinerary: null, preferences: { ...current.preferences, ...patch } }));
  };
  const scrollUp = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const goTo = (step: number) => { setError(null); setState((current) => current && { ...current, step }); scrollUp(); };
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
        scrollUp();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "We couldn't build that route. Try changing your places or dates.");
      } finally {
        setBuilding(false);
      }
    }, 350);
  };
  const restart = () => { clearState(); setError(null); setState(initialState(new URLSearchParams())); scrollUp(); };

  if (state.step === 3 && state.itinerary) {
    return (
      <div ref={top} className="container-page scroll-mt-28 pb-20">
        <ItineraryView state={state} days={state.itinerary} cities={cities}
          onEdit={goTo} onRestart={restart} onSaved={(id) => setState((current) => current && { ...current, savedDraftId: id })} />
      </div>
    );
  }

  const step = Math.min(state.step, 2);
  return (
    <div ref={top} className="container-page scroll-mt-28 pb-28 lg:pb-20">
      {catalogError && <Alert className="mb-5">{catalogError}</Alert>}
      <div className="grid items-start gap-5 lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:gap-7">
        <TripSummary state={state} cities={cities} onEdit={goTo} />

        <section className="overflow-hidden rounded-[1.5rem] bg-white shadow-[0_24px_60px_-36px_rgb(22_58_56/0.45)] ring-1 ring-line">
          {/* Progress: three slim segments with the current question named */}
          <div className="border-b border-line px-5 pb-4 pt-5 md:px-8">
            <div className="flex items-center justify-between gap-3 text-xs font-semibold">
              <span className="uppercase tracking-[0.14em] text-sun-deep">Step {step + 1} of 3</span>
              <span className="text-ink-faint">{QUESTION_STEPS[step]}</span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-1.5" aria-hidden>
              {QUESTION_STEPS.map((label, index) => (
                <button key={label} type="button" tabIndex={-1} onClick={() => index < step && goTo(index)}
                  className={cx("h-1.5 rounded-full transition", index <= step ? "bg-lagoon" : "bg-mist", index < step && "cursor-pointer hover:bg-lagoon-deep")} />
              ))}
            </div>
          </div>

          <div className="px-5 py-6 md:px-8 md:py-8">
            {loading && step > 0 ? <Skeleton className="h-80" /> : (
              <div key={step} className="doc-rise">
                {step === 0 && <StepDates state={state} update={update} />}
                {step === 1 && <StepStyle state={state} update={update} cities={cities} />}
                {step === 2 && <StepArrival state={state} update={update} cities={cities} />}
              </div>
            )}
            {error && <Alert className="mt-6">{error}</Alert>}
          </div>

          {/* Actions: pinned to the bottom of the screen on phones */}
          <div className="lts-bookbar fixed inset-x-0 bottom-0 z-[51] flex items-center justify-between gap-3 border-t border-line bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur
            lg:static lg:z-auto lg:bg-mist/60 lg:px-8 lg:py-4 lg:backdrop-blur-none">
            <Button variant="ghost" onClick={() => goTo(Math.max(0, step - 1))} disabled={step === 0}><ArrowLeft size={17} /> Back</Button>
            <Button onClick={next} disabled={building || (step > 0 && loading)} className="min-w-[10rem]">
              {building ? <><Spinner /> Building…</> : step === 2 ? <><Sparkles size={17} /> Build my route</> : <>Continue <ArrowRight size={17} /></>}
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
