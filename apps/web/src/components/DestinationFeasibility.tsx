import { assessNamedRoute } from "@/lib/routePlanning";
import type { CityData } from "@/types/travel";

export function DestinationFeasibility({ cities, totalDays, catalog }: { cities: string[]; totalDays: number; catalog?: CityData[] }) {
  const route = assessNamedRoute(cities, totalDays, catalog);
  return <section className="rounded-2xl border border-[#0d2b2a]/15 bg-[#f7fbf9] p-4 text-[#0d2b2a]">
    <p className="text-sm font-extrabold">{totalDays} days: up to {route.maxDestinations} destinations beyond Colombo</p>
    <p className="mt-1 text-xs text-[#46636c]">{route.destinationCount} selected · Start in Colombo · Finish at CMB · About {route.totalDriveHours} hours driving</p>
    {route.legs.length > 0 && <ol className="mt-3 grid gap-1 text-xs text-[#46636c]">{route.legs.map((leg, index) =>
      <li key={`${leg.from}-${leg.to}-${index}`}>{leg.from} → {leg.to}: ~{leg.driveHours} h ({leg.roadKm} km estimated road distance)</li>)}</ol>}
    {route.errors.map((error) => <p key={error} role="alert" className="mt-2 text-xs font-bold text-red-700">{error}</p>)}
    {route.warnings.map((warning) => <p key={warning} className="mt-2 text-xs font-semibold text-amber-800">{warning}</p>)}
  </section>;
}
