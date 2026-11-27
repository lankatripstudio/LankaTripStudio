import { arrivalDayNote, arrivalDayTitle, type ArrivalDayChoice } from "@/lib/arrivalDay";

export function ArrivalDaySummary({ choice }: { choice: ArrivalDayChoice }) {
  return <section className="rounded-3xl border border-[#0d2b2a]/15 bg-white p-5 text-[#0d2b2a] shadow-sm sm:p-6">
    <p className="text-xs font-extrabold uppercase tracking-widest text-[#0d7a59]">Bandaranaike International Airport / Colombo</p>
    <h2 className="font-editorial mt-2 text-xl font-bold">Day 1 — {arrivalDayTitle(choice.arrivalDayPreference)}</h2>
    <p className="mt-2 text-sm text-[#46636c]">{arrivalDayNote(choice)}</p>
  </section>;
}
