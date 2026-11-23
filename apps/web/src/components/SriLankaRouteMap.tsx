"use client";

interface GeoCoord {
  name: string;
  lat: number;
  lng: number;
}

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
  destinationsCsv = "",
  showRoute = false,
  heightClass = "h-[360px]",
}: {
  destinationsCsv?: string;
  showRoute?: boolean;
  heightClass?: string;
}) {
  const parsedNames = destinationsCsv
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const stops: GeoCoord[] = parsedNames.map((raw) => {
    const match = Object.keys(SRI_LANKA_COORDS).find(
      (k) => k.toLowerCase() === raw.toLowerCase()
    );
    return match ? SRI_LANKA_COORDS[match] : SRI_LANKA_COORDS.Kandy;
  });

  // Only drop a map marker when a trip is booked (showRoute === true)
  const primaryStop = showRoute && stops.length > 0 ? stops[0] : null;

  // Landscape bbox aspect ratio (2.4° lng x 0.95° lat) prevents world-zoom grey gaps in wide containers
  const mapSrc = primaryStop
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${(
        primaryStop.lng - 2.4
      ).toFixed(4)}%2C${(primaryStop.lat - 0.95).toFixed(4)}%2C${(
        primaryStop.lng + 2.4
      ).toFixed(4)}%2C${(primaryStop.lat + 0.95).toFixed(
        4
      )}&layer=mapnik&marker=${primaryStop.lat.toFixed(
        4
      )}%2C${primaryStop.lng.toFixed(4)}`
    : "https://www.openstreetmap.org/export/embed.html?bbox=77.80%2C5.75%2C83.60%2C9.95&layer=mapnik";

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-[#123a4a]/15 bg-[#d8e3e2] ${heightClass}`}
    >
      <iframe
        key={mapSrc}
        title="Sri Lanka Map"
        className="block h-full w-full border-0"
        loading="lazy"
        src={mapSrc}
      />
    </div>
  );
}