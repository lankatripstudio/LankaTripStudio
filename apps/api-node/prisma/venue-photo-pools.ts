// Curated Unsplash photography. Each ID is checked by scripts/verify-venue-photos.cjs.
// These are representative stock photos for sample listings, not photos of the named venues.
export const photo = (id: string): string =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&q=80`;

const HOTEL_CITY = [
  "1566073771259-6a8506099945", "1540541338287-41700207dee6",
  "1582719508461-905c673771fd", "1568084680786-a84f91d1153c",
  "1621131491441-f43835a00e41", "1743521715435-e724474813b2",
  "1791729469125-0791d0afe6d6", "1742276996766-392f323c2eed",
];
const HOTEL_COAST = [
  "1549294413-26f195200c16", "1568084680786-a84f91d1153c",
  "1690314749019-2754cc7bfac9", "1439130490301-25e322d88054",
  "1611151394056-319824d98c09", "1678913308053-316cee77afe9",
  "1570213489059-0aac6626cade", "1742171046853-0961eabdc7d4",
];
const HOTEL_HILL = [
  "1768737817105-756189e1251c", "1754078219069-7565df2033b0",
  "1789591901246-2d6f0e538fdc", "1789487973372-6808d7c189de",
  "1768245074705-dd5dd8eb3b0c", "1610195771759-7926c38df364",
  "1704831862404-0affc8991086", "1601996202505-483153cf4c11",
];
const HOTEL_JUNGLE = [
  "1672573648466-77272b1f9a86", "1774280954999-9758f11f3d41",
  "1789591901246-2d6f0e538fdc", "1791535771068-e0fa043957dc",
  "1543125070-3a0cba9dcf67", "1768700532319-b590898ae9c0",
  "1714614869668-d4f0c525980e", "1621342357236-78f93058291f",
];
const RESTAURANT = [
  "1742281095650-dd3c50c08772", "1742281095661-29de44440bb6",
  "1571167366136-b57e07761625", "1765100479761-2359e22fbe16",
  "1758448786233-2051ecd150c8", "1414235077428-338989a2e8c0",
  "1766832255363-c9f060ade8b0", "1658387574991-3b37e828bca9",
];
const NIGHT_CLUB = [
  "1764510377343-e5b12385791b", "1763630054130-0129c32d3f7f",
  "1763630055527-7ed1071b248f", "1772187727779-fdcdde1b307d",
  "1760598742492-7ad941e658e5", "1635989205790-60cbd634036b",
  "1566737236500-c8ac43014a67", "1516450360452-9312f5e86fc7",
];
const PUB = [
  "1779372178480-28385582bf53", "1779372178574-63c046670373",
  "1766500616162-4ca819ff24a3", "1779658360953-94cef93343c2",
  "1763626343502-b0b1f26b43d4", "1759373203258-fb412835de5a",
  "1514933651103-005eec06c04b", "1572116469696-31de0f17cc34",
];
const SHOW = [
  "1663471984093-5925e87e72d5", "1783255334215-a116040c55d1",
  "1783255334109-94fef29889dd", "1704797390752-2d8cff863644",
  "1756694915673-27d70e714fa2", "1783255333986-8e73e8f0f10c",
  "1545224144-b38cd309ef69", "1541804627596-3b5b9ef58c93",
];

export const PHOTO_POOLS = { hotelCity: HOTEL_CITY, hotelCoast: HOTEL_COAST,
  hotelHill: HOTEL_HILL, hotelJungle: HOTEL_JUNGLE, restaurant: RESTAURANT,
  nightClub: NIGHT_CLUB, pub: PUB, show: SHOW } as const;

export type VenueType = "Hotel" | "Restaurant" | "Night Club" | "Pub" | "Show";

function hotelPool(city: string): readonly string[] {
  if (city === "Colombo") return HOTEL_CITY;
  if (["Galle", "Mirissa"].includes(city)) return HOTEL_COAST;
  if (["Ella", "Kandy", "Nuwara Eliya"].includes(city)) return HOTEL_HILL;
  return HOTEL_JUNGLE;
}

export function venuePhoto(type: VenueType, city: string, index: number): string {
  const pool = type === "Hotel" ? hotelPool(city)
    : type === "Restaurant" ? RESTAURANT : type === "Night Club" ? NIGHT_CLUB
    : type === "Pub" ? PUB : SHOW;
  const cityOffset = ["Colombo", "Ella", "Galle", "Kandy", "Kitulgala", "Mirissa",
    "Nuwara Eliya", "Ratnapura", "Sigiriya", "Yala"].indexOf(city);
  return photo(pool[(index + Math.max(cityOffset, 0)) % pool.length]);
}

// Subject-specific photos for the legacy activity catalog and its six older listings.
const ACTIVITY_PHOTO_IDS: Record<string, string> = {
  "Galle Face Walk": "1791729469125-0791d0afe6d6",
  "Lotus Tower": "1740812517506-0deafbf82f03",
  "Pettah Market Tour": "1581420515590-cee76de451b5",
  "Little Adam's Peak": "1578517929034-db013fd86597",
  "Nine Arches Bridge": "1566296314736-6eaac1ca0cb9",
  "Ravana Falls": "1520168646905-00463442afb6",
  "Hikkaduwa Reef": "1708649290066-5f617003b93f",
  "Jungle Beach": "1589534345827-e619f9b2dd2b",
  "Kayaking": "1565113051777-a5b348a45d40",
  "Unawatuna Beach": "1679754767470-d0dda4882da2",
  "Cultural Dance": "1783255334215-a116040c55d1",
  "Royal Botanic Gardens": "1743670477262-a5eb37b32f02",
  "Temple of the Tooth": "1665849050430-5e8c16bacf7e",
  "Belilena Cave": "1631641551473-fbe46919289d",
  "Kelani River Whitewater Rafting": "1642933196504-62107dac9258",
  "Blue Whale Watching": "1658307433457-244e8e9d72fd",
  "Coconut Tree Hill": "1589534345827-e619f9b2dd2b",
  "Weligama Surf Lessons": "1711122870436-18bb64d24f67",
  "Gregory Lake Boating": "1766735141559-cfa64ac536f2",
  "Horton Plains Hike": "1603731510149-3cdcd45927a5",
  "Pedro Tea Estate Tour": "1641149750086-b11cd21d1f60",
  "Lion Rock Fortress": "1612862862126-865765df2ded",
  "Minneriya Safari": "1719807633728-7ff13f7f2b61",
  "Pidurangala Hike": "1580794749460-76f97b7180d8",
  "Sithulpawwa Rock Hermitage": "1742281998803-382acf73c2a3",
  "Yala Leopard Safari": "1728455470905-156f4278056a",
  "Nine Arches & Pekoe Trail Tea Estate Walk": "1566296314736-6eaac1ca0cb9",
  "Kandy Temple of the Tooth & Royal Botanical Gardens": "1665849050430-5e8c16bacf7e",
  "Sigiriya Lion Rock Sunrise Guided Ascent": "1612862862126-865765df2ded",
  "Yala Block 1 Private 4x4 Leopard Safari": "1728455470905-156f4278056a",
};

const GEM_PHOTOS: Record<string, string> = {
  "Colombo sapphire showroom visit": "1613843351058-1dd06fda7c02",
  "Galle bespoke jewellery workshop": "1783771686998-0af6c0efec6e",
  "Ratnapura gem mine and sapphire discovery": "1635301336310-3b9f2ac9a83d",
};

export const SUPPLEMENTAL_PHOTO_IDS = [
  ...Object.values(ACTIVITY_PHOTO_IDS), ...Object.values(GEM_PHOTOS),
  "1549317661-bd32c8ce0db2", "1644259036069-67b2cd269af3",
  "1698761519339-2aee1b681801",
] as const;

export function correctedCityPhoto(city: string): string | null {
  if (city === "Ratnapura") return photo("1644259036069-67b2cd269af3");
  if (city === "Kitulgala") return photo("1698761519339-2aee1b681801");
  return null;
}

export function activityPhoto(name: string, category: string, city: string): string {
  const exact = ACTIVITY_PHOTO_IDS[name] ?? GEM_PHOTOS[name];
  if (exact) return photo(exact);
  if (/gem|jewel/i.test(category)) return photo(GEM_PHOTOS["Colombo sapphire showroom visit"]);
  if (/beach|water/i.test(category)) return photo(ACTIVITY_PHOTO_IDS["Unawatuna Beach"]);
  if (/food|dining/i.test(category)) return venuePhoto("Restaurant", city, 0);
  if (/culture|heritage|show/i.test(category)) return venuePhoto("Show", city, 0);
  return photo(ACTIVITY_PHOTO_IDS["Horton Plains Hike"]);
}

export function listingPhoto(category: number, title: string, city: string): string {
  if (category === 0) return venuePhoto("Hotel", city, 2);
  if (category === 1) return venuePhoto("Restaurant", city, 2);
  if (category === 2) return venuePhoto(/club|dance|dj/i.test(title) ? "Night Club" : "Pub", city, 2);
  if (category === 4) return venuePhoto("Show", city, 2);
  if (category === 5 || category === 6) return photo("1549317661-bd32c8ce0db2");
  return activityPhoto(title, "Adventure", city);
}
