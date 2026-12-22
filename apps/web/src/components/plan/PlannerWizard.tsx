"use client";

import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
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
import { useT, type TKey } from "@/lib/i18n";

const QUESTION_STEPS = STEPS.slice(0, 3);
const STEP_KEYS: TKey[] = ["pw.s1", "pw.s2", "pw.s3"];

/** The planner's checks are written in English; show them in the chosen language. */
const PROBLEMS: Record<string, TKey> = {
  "Choose an arrival date today or later.": "pw.e1",
  "Choose a departure date on or after your arrival.": "pw.e2",
  "Trips can be 3 to 31 days long. Please adjust your dates.": "pw.e3",
  "Please include at least one adult.": "pw.e4",
  "Enter each child's age as a whole number from 0 to 12.": "pw.e5",
  "Destinations are still loading. Please wait a moment.": "pw.e6",
  "Choose at least one thing you love.": "pw.e7",
  "Choose at least one place you want to visit.": "pw.e8",
  "Remove places that are no longer available.": "pw.e9",
  "Choose at least one Colombo place for your arrival day.": "pw.e10",
  "Add your flight time so we can plan the last morning.": "pw.e11",
  "Choose at least one place for your last day, or go straight to the airport.": "pw.e12",
};
function localizeProblem(t: (key: TKey, vars?: Record<string, string | number>) => string, message: string): string {
  if (PROBLEMS[message]) return t(PROBLEMS[message]);
  const time = /^There isn't enough time before your flight for that many stops in (.+)\. Choose fewer, or go straight to the airport\.$/.exec(message);
  return time ? t("pw.e13", { city: time[1] }) : message;
}


/**
 * The trip planner: one short question card at a time, with "your trip so far" alongside
 * (a side card on computers, a slim summary on phones) and the Back / Continue buttons always in reach.
 */
export function PlannerWizard() {
  const { t } = useT();
  const query = useSearchParams();
  const { cities, loading, error: catalogError } = usePublicCatalog();
  const [state, setState] = useState<PlannerState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [building, startBuilding] = useTransition();
  const top = useRef<HTMLDivElement>(null);
  const scrollRequested = useRef(false);

  // Restore an unfinished plan, unless the visitor arrived with new choices from another page.
  useEffect(() => {
    const fresh = ["days", "pace", "interests", "cities", "mode"].some((key) => query.has(key));
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState((fresh ? null : loadState()) ?? initialState(query));
  }, [query]);

  useEffect(() => { if (state) saveState(state); }, [state]);

  useLayoutEffect(() => {
    if (!scrollRequested.current) return;
    scrollRequested.current = false;
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [state?.step, state?.itinerary]);

  if (!state) return <div className="container-page pb-16"><Skeleton className="h-[30rem] rounded-[1.75rem]" /></div>;

  const update = (patch: Partial<TourPreferences>, extra: Partial<PlannerState> = {}) => {
    setError(null);
    setState((current) => current && ({ ...current, ...extra, itinerary: null, preferences: { ...current.preferences, ...patch } }));
  };
  const goTo = (step: number) => { setError(null); scrollRequested.current = true; setState((current) => current && { ...current, step }); };
  const next = () => {
    const problem = validateStep(state.step, state, cities);
    if (problem) { setError(localizeProblem(t, problem)); return; }
    setError(null);
    if (state.step < 2) { goTo(state.step + 1); return; }
    startBuilding(() => {
      try {
        const itinerary = buildItinerary(state, cities);
        scrollRequested.current = true;
        setState((current) => current && { ...current, itinerary, step: 3 });
      } catch (caught) {
        setError(caught instanceof Error ? localizeProblem(t, caught.message) : t("pw.fail"));
      }
    });
  };
  const restart = () => { clearState(); setError(null); scrollRequested.current = true; setState(initialState(new URLSearchParams())); };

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
              <span className="uppercase tracking-[0.14em] text-sun-deep">{t("pw.stepOf", { n: step + 1, total: 3 })}</span>
              <span className="text-ink-faint">{t(STEP_KEYS[step])}</span>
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
            <Button variant="ghost" onClick={() => goTo(Math.max(0, step - 1))} disabled={step === 0}><ArrowLeft size={17} /> {t("pw.back")}</Button>
            <Button onClick={next} disabled={building || (step > 0 && loading)} className="min-w-[10rem]">
              {building ? <><Spinner /> {t("pw.building")}</> : step === 2 ? <><Sparkles size={17} /> {t("qp.go")}</> : <>{t("pw.continue")} <ArrowRight size={17} /></>}
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
