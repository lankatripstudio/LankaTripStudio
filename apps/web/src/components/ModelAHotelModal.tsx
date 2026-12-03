"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { PlannedHotel } from "@/lib/generatedItinerary";
import { resolveListingImageUrl } from "@/lib/partnerApi";
import { handleImageError } from "@/lib/imageFallback";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5158";
type CatalogHotel = { id: string; title: string; destination: string; description: string;
  starRating: number | null; basePriceUsd: number; imageUrl: string };
type HotelTier = PlannedHotel["tier"];

function hotelTier(hotel: CatalogHotel): HotelTier {
  if ((hotel.starRating ?? 0) >= 5 || hotel.basePriceUsd >= 300) return "Luxury";
  if ((hotel.starRating ?? 0) <= 3 && hotel.basePriceUsd < 150) return "Budget";
  return "Normal";
}

export function ModelAHotelModal({ stops, bookedHotels, onAdd }: {
  stops: { city: string; stayNights: number }[];
  bookedHotels: PlannedHotel[];
  onAdd: (hotel: PlannedHotel) => void;
}) {
  const [open, setOpen] = useState(false);
  const [hotels, setHotels] = useState<CatalogHotel[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stopIndex, setStopIndex] = useState(0);
  const [tier, setTier] = useState<HotelTier>("Normal");

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    void Promise.resolve().then(() => { setLoading(true); setError(null); });
    void fetch(`${API_BASE}/api/catalog/listings?category=hotels`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load hotels from the catalog.");
        return response.json() as Promise<CatalogHotel[]>;
      })
      .then((items) => { if (!controller.signal.aborted) setHotels(items); })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Could not load hotels.");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [open]);

  const city = stops[stopIndex]?.city;
  const visible = hotels.filter((hotel) => hotel.destination.toLowerCase() === city?.toLowerCase() && hotelTier(hotel) === tier);
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger className="rounded-full border border-[#0d2b2a] px-5 py-3 text-xs font-bold text-[#0d2b2a] hover:bg-[#b6fce1]">Book Hotels</DialogTrigger>
    <DialogContent showCloseButton={false} className="max-h-[90vh] w-full overflow-y-auto border border-[#0d2b2a]/15 bg-[#f7fbf9] p-0 sm:max-w-3xl">
      <DialogHeader className="bg-[#0d2b2a] px-6 py-5 text-white">
        <DialogTitle className="text-2xl font-bold">Book Hotels</DialogTitle>
        <DialogDescription className="text-sm text-[#d8e3e2]">Choose a stop and add catalog hotels to your itinerary.</DialogDescription>
      </DialogHeader>
      <div className="space-y-5 px-6 pb-6">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex-1 text-xs font-bold text-[#0d2b2a]">Itinerary stop
            <select className="mt-1.5 w-full rounded-xl border border-[#0d2b2a]/20 bg-white px-3 py-2.5 text-sm" value={stopIndex}
              onChange={(event) => setStopIndex(Number(event.target.value))}>
              {stops.map((stop, index) => stop.stayNights > 0 ? <option key={index} value={index}>Stop {index + 1}: {stop.city} ({stop.stayNights} nights)</option> : null)}
            </select>
          </label>
          <DialogClose className="rounded-full border border-[#0d2b2a]/20 px-4 py-2.5 text-xs font-bold">Close</DialogClose>
        </div>
        <div className="flex flex-wrap gap-2" aria-label="Hotel tier">
          {(["Normal", "Budget", "Luxury"] as const).map((option) =>
            <button key={option} type="button" aria-pressed={tier === option} onClick={() => setTier(option)}
              className={`rounded-full px-4 py-2 text-xs font-bold ${tier === option ? "bg-[#0d2b2a] text-white" : "border border-[#0d2b2a]/20 bg-white text-[#0d2b2a]"}`}>{option}</button>)}
        </div>
        {loading && <p className="text-sm text-[#46636c]">Loading hotels...</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {!loading && !error && !visible.length && <p className="rounded-xl bg-white p-4 text-sm text-[#46636c]">No {tier.toLowerCase()} hotels are currently listed for {city}.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {visible.map((hotel) => {
            const added = bookedHotels.some((item) => item.listingId === hotel.id && item.stopIndex === stopIndex);
            return <article key={hotel.id} className="overflow-hidden rounded-2xl border border-[#0d2b2a]/15 bg-white">
              <img src={resolveListingImageUrl(hotel.imageUrl) || "/images/venue-fallback-hotel.jpg"} alt="" onError={(event) => handleImageError(event, "Hotel")} className="h-36 w-full object-cover" />
              <div className="space-y-2 p-4">
                <h3 className="text-sm font-bold text-[#0d2b2a]">{hotel.title}</h3>
                <p className="line-clamp-2 text-xs text-[#46636c]">{hotel.description}</p>
                <p className="text-xs font-semibold text-[#46636c]">{hotel.starRating ?? "Unrated"} stars · From ${hotel.basePriceUsd} / night</p>
                <button type="button" disabled={added} onClick={() => onAdd({ id: crypto.randomUUID(), listingId: hotel.id,
                  title: hotel.title, city: hotel.destination, tier, stopIndex, basePriceUsd: hotel.basePriceUsd })}
                  className="rounded-full bg-[#b6fce1] px-4 py-2 text-xs font-bold text-[#0d2b2a] disabled:opacity-50">{added ? "Added to Plan" : "Add to Plan"}</button>
              </div>
            </article>;
          })}
        </div>
      </div>
    </DialogContent>
  </Dialog>;
}
