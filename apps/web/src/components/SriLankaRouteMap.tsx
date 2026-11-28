"use client";

import { useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";

export interface RouteMarker {
  city: string;
  lat: number;
  lng: number;
  dayNumber?: number;
  title?: string;
  places?: string[];
}

const CITY_COORDS: Record<string, [number, number]> = {
  Colombo: [6.9271, 79.8612],
  Negombo: [7.2008, 79.8737],
  Kandy: [7.2906, 80.6337],
  Sigiriya: [7.957, 80.7603],
  Dambulla: [7.8742, 80.6511],
  "Nuwara Eliya": [6.9497, 80.7891],
  Ella: [6.8667, 81.0466],
  Yala: [6.3698, 81.5046],
  Galle: [6.0535, 80.221],
  Mirissa: [5.9483, 80.4716],
  Kitulgala: [6.9934, 80.4131],
  Trincomalee: [8.5874, 81.2152],
};

interface SriLankaRouteMapProps {
  destinations?: string[];
  destinationsCsv?: string;
  stops?: RouteMarker[];
  activeDay?: number;
  onSelectCity?: (cityName: string) => void;
  height?: string;
  heightClass?: string;
  className?: string;
  showRoute?: boolean;
  selectedHotels?: { name: string; destination: string }[];
  vehicle?: { type: string; capacity: number; driverName: string; status: string };
}

export function SriLankaRouteMap({
  destinations = [],
  destinationsCsv = "",
  stops = [],
  activeDay,
  onSelectCity,
  height = "420px",
  heightClass,
  className = "",
  showRoute = true,
  selectedHotels = [],
  vehicle,
}: SriLankaRouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const leafletRef = useRef<typeof import("leaflet") | null>(null);
  const routeLayerRef = useRef<LayerGroup | null>(null);
  const onSelectCityRef = useRef(onSelectCity);
  const [mapReady, setMapReady] = useState(0);
  const routeKey = JSON.stringify({ destinations, destinationsCsv, stops, activeDay });

  useEffect(() => { onSelectCityRef.current = onSelectCity; }, [onSelectCity]);

  useEffect(() => {
    let isCancelled = false;

    async function initMap() {
      if (!mapContainerRef.current) return;
      const L = await import("leaflet");

      const container = mapContainerRef.current;
      if (isCancelled || !container) return;

      // Initialize Leaflet map centered on Sri Lanka
      const map = L.map(container, {
        scrollWheelZoom: false,
        zoomControl: true,
        zoomAnimation: false,
        fadeAnimation: false,
        markerZoomAnimation: false,
      }).setView([7.8731, 80.7718], 7.5);

      mapInstanceRef.current = map;
      leafletRef.current = L;
      routeLayerRef.current = L.layerGroup().addTo(map);

      // Add OpenStreetMap Tile Layer
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18,
      }).addTo(map);

      setMapReady((current) => current + 1);
    }

    void initMap();

    return () => {
      isCancelled = true;
      const map = mapInstanceRef.current;
      mapInstanceRef.current = null;
      routeLayerRef.current = null;
      leafletRef.current = null;
      if (map) { map.stop(); map.remove(); }
    };
  }, []);

  useEffect(() => {
      const L = leafletRef.current;
      const map = mapInstanceRef.current;
      const routeLayer = routeLayerRef.current;
      if (!L || !map || !routeLayer) return;
      routeLayer.clearLayers();
      const { destinations, destinationsCsv, stops, activeDay } = JSON.parse(routeKey) as {
        destinations: string[]; destinationsCsv: string; stops: RouteMarker[]; activeDay?: number;
      };

      // Resolve stops
      let resolvedStops: { name: string; lat: number; lng: number; day: number; places?: string[] }[] = [];

      const resolvedDestList = destinations.length > 0
        ? destinations
        : destinationsCsv
        ? destinationsCsv.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

      if (stops.length > 0) {
        resolvedStops = stops.map((s, idx) => ({
          name: s.city,
          lat: s.lat || CITY_COORDS[s.city]?.[0] || 7.0,
          lng: s.lng || CITY_COORDS[s.city]?.[1] || 80.0,
          day: s.dayNumber ?? idx + 1,
          places: s.places,
        }));
      } else if (resolvedDestList.length > 0) {
        resolvedStops = resolvedDestList
          .map((city, idx) => {
            const coord = CITY_COORDS[city];
            if (!coord) return null;
            return {
              name: city,
              lat: coord[0],
              lng: coord[1],
              day: idx + 1,
            };
          })
          .filter((stop): stop is NonNullable<typeof stop> => stop !== null);
      }

      if (resolvedStops.length > 0) {
        const latLngs: [number, number][] = resolvedStops.map((s) => [s.lat, s.lng]);

        // Draw Polyline route
        if (latLngs.length > 1) {
          L.polyline(latLngs, {
            color: "#d97706", // warm amber/ochre
            weight: 4,
            opacity: 0.85,
            dashArray: "6, 8",
          }).addTo(routeLayer);
        }

        // Draw custom markers
        resolvedStops.forEach((stop) => {
          const isActive = activeDay === stop.day;

          // Custom HTML marker pin
          const iconHtml = `
            <div style="
              background: ${isActive ? "#f59e0b" : "#0c0f12"};
              color: ${isActive ? "#000000" : "#ffffff"};
              border: 2px solid ${isActive ? "#ffffff" : "#f59e0b"};
              width: 32px;
              height: 32px;
              border-radius: 50%;
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: 800;
              font-size: 13px;
              box-shadow: 0 4px 10px rgba(0,0,0,0.35);
              transform: ${isActive ? "scale(1.25)" : "scale(1)"};
              transition: all 0.2s ease;
            ">
              ${stop.day}
            </div>
          `;

          const customIcon = L.divIcon({
            html: iconHtml,
            className: "osm-custom-marker",
            iconSize: [32, 32],
            iconAnchor: [16, 16],
          });

          const marker = L.marker([stop.lat, stop.lng], { icon: customIcon }).addTo(routeLayer);

          // Popup content
          const placesList = stop.places?.length
            ? `<div style="font-size: 11px; margin-top: 4px; color: #555;">
                <strong>Top Highlights:</strong><br/>
                ${stop.places.slice(0, 3).map((p) => `• ${p}`).join("<br/>")}
               </div>`
            : "";

          marker.bindPopup(`
            <div style="font-family: sans-serif; padding: 4px;">
              <span style="font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #d97706; font-weight: 700;">Day ${stop.day}</span>
              <h4 style="margin: 2px 0 4px 0; font-size: 16px; font-weight: 700; color: #111;">${stop.name}</h4>
              ${placesList}
            </div>
          `);

          marker.on("click", () => onSelectCityRef.current?.(stop.name));
        });

        // Fit map bounds with padding
        const bounds = L.latLngBounds(latLngs);
        map.stop();
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 10, animate: false });
      }
  }, [routeKey, mapReady]);

  return (
    <div>
    <div
      className={`relative w-full rounded-2xl overflow-hidden border border-border/40 shadow-sm bg-muted ${heightClass || ""} ${className}`}
      style={{ height: heightClass ? undefined : height }}
    >
      <div ref={mapContainerRef} className="h-full w-full z-0" />
      <div className="absolute top-3 left-3 z-[400] bg-white/90 dark:bg-black/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-border/50 text-xs font-semibold shadow-sm flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></span>
        <span>OpenStreetMap • Ceylon Route</span>
      </div>
    </div>
    {showRoute && (
      <div className="mt-3 grid gap-3 text-xs text-[#123a4a] sm:grid-cols-2">
        <div className="rounded-xl bg-white p-3">
          <p className="font-extrabold">Route stops</p>
          <p className="mt-1">{(destinations.length ? destinations : destinationsCsv.split(",").map((city) => city.trim()).filter(Boolean)).join(" → ") || "No destinations selected"}</p>
        </div>
        <div className="rounded-xl bg-white p-3">
          <p className="font-extrabold">Selected hotels</p>
          <p className="mt-1">{selectedHotels.length ? selectedHotels.map((hotel) => `${hotel.name} (${hotel.destination})`).join(", ") : "No hotel selected yet"}</p>
        </div>
        {vehicle && <div className="rounded-xl bg-white p-3 sm:col-span-2">
          <p className="font-extrabold">Vehicle and driver</p>
          <p className="mt-1">{vehicle.type} · Capacity {vehicle.capacity} · Driver {vehicle.driverName} · {vehicle.status}</p>
        </div>}
      </div>
    )}
    </div>
  );
}
