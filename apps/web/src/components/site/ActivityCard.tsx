import Link from "next/link";
import { Clock, ExternalLink, MapPin } from "lucide-react";
import type { CityPlace } from "@/types/travel";
import { SafeImage } from "@/components/ui/SafeImage";
import { Badge } from "@/components/ui/Feedback";
import { slugify } from "@/lib/site";

export function mapsLink(place: Pick<CityPlace, "lat" | "lng" | "name">, city: string): string {
  return place.lat != null && place.lng != null
    ? `https://maps.google.com/?q=${place.lat},${place.lng}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.name}, ${city}, Sri Lanka`)}`;
}

/** One thing to do: photo, interest, short description, time needed, map and (if set) the partner link. */
export function ActivityCard({ place, city, interestLabel, showCity = true }: { place: CityPlace; city: string; interestLabel: string; showCity?: boolean }) {
  return (
    <article className="card group flex h-full flex-col overflow-hidden">
      {place.imageUrl ? (
        <div className="relative overflow-hidden">
          <SafeImage src={place.imageUrl} alt={place.name} className="aspect-[16/10] w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
          <Badge tone="lagoon" className="absolute left-3 top-3 bg-white/95">{interestLabel}</Badge>
        </div>
      ) : <span aria-hidden className="h-1.5 bg-gradient-to-r from-lagoon via-lagoon to-sun" />}
      <div className="flex flex-1 flex-col p-5">
        {!place.imageUrl && <Badge tone="lagoon" className="mb-3 self-start">{interestLabel}</Badge>}
        {showCity && (
          <Link href={`/destinations/${slugify(city)}`} className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-sun-deep hover:text-lagoon">
            <MapPin size={13} /> {city}
          </Link>
        )}
        <h3 className="mt-1.5 font-sans text-lg font-bold leading-snug">{place.name}</h3>
        {place.description && <p className="mt-1.5 line-clamp-3 text-sm text-ink-soft">{place.description}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-4 text-xs font-semibold">
          {place.durationHours ? <span className="flex items-center gap-1 text-ink-faint"><Clock size={13} /> About {place.durationHours} h</span> : null}
          <a href={mapsLink(place, city)} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-lagoon hover:underline">
            <MapPin size={13} /> {place.lat != null ? (place.locationVerified === false ? "Map (approx.)" : "Map") : "Find on map"}
          </a>
          {place.partnerUrl && (
            <a href={place.partnerUrl} target="_blank" rel="sponsored nofollow noreferrer" className="flex items-center gap-1 text-lagoon hover:underline">
              Check price{place.provider ? ` on ${place.provider}` : ""} <ExternalLink size={12} />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
