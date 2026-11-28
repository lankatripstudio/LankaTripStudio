const CITY_IMAGE_PATHS: Record<string, string> = {
  colombo: "/images/colombo.jpg",
  ella: "/images/ella.jpg",
  galle: "/images/galle.jpg",
  kandy: "/images/kandy.jpg",
  kitulgala: "/images/hero-ella.jpg",
  "nuwara eliya": "/images/nuwara_eliya.jpg",
  mirissa: "/images/mirissa.webp",
  sigiriya: "/images/sigiriya.jpg",
  yala: "/images/yala.jpg",
};

export function sriLankaImageForLocation(location: string): string {
  const normalized = location.trim().toLowerCase();
  const exactMatch = CITY_IMAGE_PATHS[normalized];
  if (exactMatch) return exactMatch;

  const matchingCity = Object.entries(CITY_IMAGE_PATHS).find(([name]) =>
    normalized.includes(name),
  );
  return matchingCity?.[1] ?? "/images/coast.jpg";
}
