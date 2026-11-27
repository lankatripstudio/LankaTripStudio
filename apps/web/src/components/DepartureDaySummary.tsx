import { departureDayNote, departureDayTitle, type DepartureDayChoice } from "@/lib/departureDay";

export function DepartureDaySummary({ choice, city }: { choice: DepartureDayChoice; city: string }) {
  return <section className="rounded-3xl border border-[#0d2b2a]/15 bg-white p-5 text-[#0d2b2a] shadow-sm sm:p-6">
    <p className="text-xs font-extrabold uppercase tracking-widest text-[#0d7a59]">{city} → Bandaranaike International Airport (CMB)</p>
    <h2 className="font-editorial mt-2 text-xl font-bold">{departureDayTitle(choice)}</h2>
    <p className="mt-2 text-sm text-[#46636c]">{departureDayNote(choice)}</p>
  </section>;
}
