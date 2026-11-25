"use client";

import { useEffect, useMemo, useRef } from "react";
import "leaflet/dist/leaflet.css";

interface GeoCoord { name: string; lat: number; lng: number }

const SRI_LANKA_COORDS: Record<string, GeoCoord> = {
  Colombo: { name: "Colombo", lat: 6.9271, lng: 79.8612 },
  Negombo: { name: "Negombo", lat: 7.2008, lng: 79.8737 },
  Kandy: { name: "Kandy", lat: 7.2906, lng: 80.6337 },
  Sigiriya: { name: "Sigiriya", lat: 7.957, lng: 80.7603 },
  Dambulla: { name: "Dambulla", lat: 7.8742, lng: 80.6511 },
  "Nuwara Eliya": { name: "Nuwara Eliya", lat: 6.9497, lng: 80.7891 },
  Ella: { name: "Ella", lat: 6.8667, lng: 81.0466 },
  Yala: { name: "Yala", lat: 6.3698, lng: 81.5046 },
  Galle: { name: "Galle", lat: 6.0535, lng: 80.221 },
  Mirissa: { name: "Mirissa", lat: 5.9483, lng: 80.4716 },
  Trincomalee: { name: "Trincomalee", lat: 8.5874, lng: 81.2152 },
};

export function SriLankaRouteMap({
  destinationsCsv = "", showRoute = false, heightClass = "h-[360px]",
  selectedHotels = [], vehicle,
}: {
  destinationsCsv?: string;
  showRoute?: boolean;
  heightClass?: string;
  selectedHotels?: { name: string; destination: string }[];
  vehicle?: { type: string; capacity: number; driverName: string; status: string };
}) {
  const mapElement = useRef<HTMLDivElement>(null);
  const stops = useMemo(() => destinationsCsv.split(",").map((name) => name.trim()).filter(Boolean)
    .flatMap((name) => {
      const match = Object.keys(SRI_LANKA_COORDS).find((key) => key.toLowerCase() === name.toLowerCase());
      return match ? [SRI_LANKA_COORDS[match]] : [];
    }), [destinationsCsv]);

  useEffect(() => {
    let cancelled = false;
    let map: import("leaflet").Map | null = null;
    async function mountMap() {
      const leaflet = await import("leaflet");
      if (cancelled || !mapElement.current) return;
      map = leaflet.map(mapElement.current, { scrollWheelZoom: false }).setView([7.2, 80.8], 7);
      leaflet.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      if (showRoute && stops.length > 0) {
        const coordinates = stops.map((stop) => [stop.lat, stop.lng] as [number, number]);
        coordinates.forEach((coordinate, index) => {
          leaflet.circleMarker(coordinate, { radius: 9, color: "#0c0f12", weight: 2, fillColor: "#f6ff52", fillOpacity: 1 })
            .bindTooltip(`${index + 1}. ${stops[index].name}`, { permanent: true, direction: "top" }).addTo(map!);
        });
        if (coordinates.length > 1) leaflet.polyline(coordinates, { color: "#0c0f12", weight: 4 }).addTo(map);
        map.fitBounds(leaflet.latLngBounds(coordinates), { padding: [35, 35], maxZoom: 11 });
      }
    }
    void mountMap();
    return () => { cancelled = true; map?.remove(); };
  }, [stops, showRoute]);

  return <div>
    <div className={`relative w-full overflow-hidden rounded-2xl border border-[#123a4a]/15 bg-[#d8e3e2] ${heightClass}`}>
      <div ref={mapElement} role="img" aria-label={`Sri Lanka route map: ${stops.map((stop) => stop.name).join(" to ")}`} className="h-full w-full" />
    </div>
    {showRoute && <div className="mt-3 grid gap-3 text-xs text-[#123a4a] sm:grid-cols-2">
      <div className="rounded-xl bg-white p-3"><p className="font-extrabold">Route stops</p><p className="mt-1">{stops.map((stop, index) => `${index + 1}. ${stop.name}`).join(" → ") || "No destinations selected"}</p></div>
      <div className="rounded-xl bg-white p-3"><p className="font-extrabold">Selected hotels</p><p className="mt-1">{selectedHotels.length ? selectedHotels.map((hotel) => `${hotel.name} (${hotel.destination})`).join(", ") : "No hotel selected yet"}</p></div>
      {vehicle && <div className="rounded-xl bg-white p-3 sm:col-span-2"><p className="font-extrabold">Vehicle and driver</p><p className="mt-1">{vehicle.type} · Capacity {vehicle.capacity} · Driver {vehicle.driverName} · {vehicle.status}</p></div>}
    </div>}
  </div>;
}
