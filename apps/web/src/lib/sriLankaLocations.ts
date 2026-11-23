export interface SriLankaPlace {
  name: string;
  lat: number;
  lng: number;
  region: string;
  tagline: string;
  imageUrl: string;
}

export const SRI_LANKA_PLACES: Record<string, SriLankaPlace> = {
  colombo: {
    name: "Colombo",
    lat: 6.9271,
    lng: 79.8612,
    region: "Western Province",
    tagline: "Coastal capital, dining & arrival hub",
    imageUrl: "/images/colombo.jpg",
  },
  negombo: {
    name: "Negombo",
    lat: 7.2008,
    lng: 79.8737,
    region: "Western Coast",
    tagline: "Lagoon, beach & airport-side stays",
    imageUrl: "/images/negombo.webp",
  },
  sigiriya: {
    name: "Sigiriya",
    lat: 7.957,
    lng: 80.7603,
    region: "Cultural Triangle",
    tagline: "Lion Rock fortress & Minneriya safaris",
    imageUrl: "/images/sigiriya.jpg",
  },
  dambulla: {
    name: "Dambulla",
    lat: 7.8742,
    lng: 80.6511,
    region: "Cultural Triangle",
    tagline: "Cave temples & central highland gateway",
    imageUrl: "/images/dabulla.jpg",
  },
  kandy: {
    name: "Kandy",
    lat: 7.2906,
    lng: 80.6337,
    region: "Central Highlands",
    tagline: "Temple of the Tooth, botanical gardens & tea hills",
    imageUrl: "/images/kandy.jpg",
  },
  ella: {
    name: "Ella",
    lat: 6.8667,
    lng: 81.0466,
    region: "Uva Highlands",
    tagline: "Nine Arch Bridge, scenic rail & misty trails",
    imageUrl: "/images/ella.jpg",
  },
  galle: {
    name: "Galle",
    lat: 6.0329,
    lng: 80.2168,
    region: "Southern Coast",
    tagline: "UNESCO Dutch Fort, beaches & whale watching",
    imageUrl: "/images/galle.jpg",
  },
  "southern coast": {
    name: "Southern Coast",
    lat: 5.9549,
    lng: 80.555,
    region: "Southern Province",
    tagline: "Mirissa, Weligama & Unawatuna beaches",
    imageUrl: "/images/coast.jpg",
  },
  mirissa: {
    name: "Mirissa",
    lat: 5.9483,
    lng: 80.4716,
    region: "Southern Coast",
    tagline: "Whale watching, surf & palm-lined beaches",
    imageUrl: "/images/mirissa.webp",
  },
  yala: {
    name: "Yala",
    lat: 6.3698,
    lng: 81.5046,
    region: "Deep South",
    tagline: "Leopard safaris & coastal wilderness",
    imageUrl: "/images/yala.jpg",
  },
  nuwara: {
    name: "Nuwara Eliya",
    lat: 6.9497,
    lng: 80.7891,
    region: "Tea Country",
    tagline: "High-altitude tea estates & cool climate",
    imageUrl: "/images/nuwara_eliya.jpg",
  },
  trincomalee: {
    name: "Trincomalee",
    lat: 8.5874,
    lng: 81.2152,
    region: "Eastern Coast",
    tagline: "Pigeon Island snorkeling & Nilaveli bay",
    imageUrl: "/images/trincomalee.jpg",
  },
};

export function getDestinationImageUrl(destination: string): string {
  const normalized = destination.trim().toLowerCase();
  return (
    Object.values(SRI_LANKA_PLACES).find(
      (place) => place.name.toLowerCase() === normalized
    )?.imageUrl ?? "/images/coast.jpg"
  );
}

export function resolveSriLankaStops(destinationsCsv: string): SriLankaPlace[] {
  const tokens = destinationsCsv
    .split(/[,+|→-]/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const matched: SriLankaPlace[] = [];
  for (const token of tokens) {
    const exact = SRI_LANKA_PLACES[token];
    if (exact && !matched.some((m) => m.name === exact.name)) {
      matched.push(exact);
      continue;
    }
    const partialKey = Object.keys(SRI_LANKA_PLACES).find(
      (k) => token.includes(k) || k.includes(token)
    );
    if (partialKey) {
      const place = SRI_LANKA_PLACES[partialKey];
      if (!matched.some((m) => m.name === place.name)) {
        matched.push(place);
      }
    }
  }

  return matched.length > 0
    ? matched
    : [
        SRI_LANKA_PLACES.colombo,
        SRI_LANKA_PLACES.kandy,
        SRI_LANKA_PLACES.sigiriya,
        SRI_LANKA_PLACES.ella,
        SRI_LANKA_PLACES.galle,
      ];
}
