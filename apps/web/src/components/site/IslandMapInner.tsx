"use client";

import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import Link from "next/link";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { cx } from "@/lib/cx";

export interface MapPoint {
  id: string; lat: number; lng: number; title: string; subtitle?: string; href?: string;
  kind: "city" | "activity"; approximate?: boolean; external?: string;
}

const icon = (kind: MapPoint["kind"], approximate?: boolean) => L.divIcon({
  className: "",
  iconSize: kind === "city" ? [26, 26] : [18, 18],
  iconAnchor: kind === "city" ? [13, 13] : [9, 9],
  html: kind === "city"
    ? `<span style="display:block;width:26px;height:26px;border-radius:9999px;background:#135955;border:4px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,.3)"></span>`
    : `<span style="display:block;width:18px;height:18px;border-radius:9999px;background:${approximate ? "#fff" : "#f5ae22"};border:3px solid ${approximate ? "#f5ae22" : "#fff"};box-shadow:0 3px 8px rgba(0,0,0,.3)"></span>`,
});

function Fit({ points, focus }: { points: MapPoint[]; focus: "island" | "points" }) {
  const map = useMap();
  useEffect(() => {
    if (focus === "island" || points.length === 0) { map.fitBounds([[5.85, 79.5], [9.9, 81.95]], { padding: [10, 10] }); return; }
    if (points.length === 1) { map.setView([points[0].lat, points[0].lng], 12); return; }
    map.fitBounds(L.latLngBounds(points.map((point) => [point.lat, point.lng] as [number, number])), { padding: [36, 36], maxZoom: 13 });
  }, [map, points, focus]);
  return null;
}

/** Calm, light map of Sri Lanka with destination (teal) and activity (gold) markers. */
export function IslandMapInner({ points, className, focus = "points" }: { points: MapPoint[]; className?: string; focus?: "island" | "points" }) {
  return (
    <div className={cx("overflow-hidden rounded-[1.5rem] ring-1 ring-line [&_.leaflet-tile-pane]:[filter:grayscale(0.85)_contrast(1.05)_brightness(1.04)_sepia(0.12)]", className)}>
      <MapContainer center={[7.85, 80.7]} zoom={7} scrollWheelZoom={false} className="size-full min-h-80" attributionControl>
        <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" maxZoom={19}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
        {points.map((point) => (
          <Marker key={point.id} position={[point.lat, point.lng]} icon={icon(point.kind, point.approximate)} title={point.title}>
            <Popup>
              <div className="min-w-40 font-sans">
                <p className="text-sm font-bold text-ink">{point.title}</p>
                {point.subtitle && <p className="text-xs text-ink-soft">{point.subtitle}</p>}
                {point.approximate && <p className="mt-1 text-xs text-warn">Approximate position</p>}
                <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
                  {point.href && <Link href={point.href} className="text-lagoon">Open</Link>}
                  {point.external && <a href={point.external} target="_blank" rel="noreferrer" className="text-lagoon">Google Maps</a>}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
        <Fit points={points} focus={focus} />
      </MapContainer>
    </div>
  );
}
