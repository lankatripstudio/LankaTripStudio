"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CalendarDays, Footprints, Heart } from "lucide-react";
import { PACES } from "@/lib/site";
import { interestNames, usePublicCatalog } from "@/lib/usePublicCatalog";
import { interestLabel, useT, type TKey } from "@/lib/i18n";

/** Hero form: pick length, pace and one interest, then continue in the full planner. */
export function QuickPlanner() {
  const router = useRouter();
  const { t } = useT();
  const [days, setDays] = useState("10");
  const [pace, setPace] = useState("Relaxed");
  const catalog = usePublicCatalog();
  const options = interestNames(catalog);
  const [chosen, setChosen] = useState("");
  const interest = options.includes(chosen) ? chosen : options[0] ?? "";
  const setInterest = setChosen;
  const paceKey: Record<string, TKey> = { Relaxed: "pace.relaxed", Moderate: "pace.moderate", Fast: "pace.packed" };

  const start = () => router.push(`/plan?${new URLSearchParams({ days, pace, interests: interest })}`);
  const field = "flex items-center gap-3 rounded-2xl px-4 py-3 transition hover:bg-mist";
  const select = "w-full appearance-none bg-transparent text-[0.92rem] font-semibold text-ink focus:outline-none";
  const label = "block text-[0.68rem] font-semibold uppercase tracking-[0.12em] text-ink-faint";

  return (
    <div className="rounded-[1.5rem] bg-white p-2 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.55)]">
      <div className="grid gap-1 md:grid-cols-[1fr_1fr_1.25fr_auto]">
        <label className={field}>
          <CalendarDays size={20} className="shrink-0 text-sun-deep" />
          <span className="min-w-0 flex-1"><span className={label}>{t("qp.length")}</span>
            <select value={days} onChange={(event) => setDays(event.target.value)} className={select}>
              {[5, 7, 10, 14, 18, 21].map((value) => <option key={value} value={value}>{t("qp.days", { n: value })}</option>)}
            </select></span>
        </label>
        <label className={field}>
          <Footprints size={20} className="shrink-0 text-sun-deep" />
          <span className="min-w-0 flex-1"><span className={label}>{t("qp.pace")}</span>
            <select value={pace} onChange={(event) => setPace(event.target.value)} className={select}>
              {PACES.map((item) => <option key={item.id} value={item.id}>{t(paceKey[item.id])}</option>)}
            </select></span>
        </label>
        <label className={field}>
          <Heart size={20} className="shrink-0 text-sun-deep" />
          <span className="min-w-0 flex-1"><span className={label}>{t("qp.love")}</span>
            <select value={interest} onChange={(event) => setInterest(event.target.value)} className={select}>
              {options.map((name) => <option key={name} value={name}>{interestLabel(t, name)}</option>)}
            </select></span>
        </label>
        <button onClick={start} className="flex items-center justify-center gap-2 rounded-2xl bg-lagoon px-6 py-4 text-sm font-semibold text-white transition hover:bg-lagoon-deep">
          {t("qp.go")} <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}
