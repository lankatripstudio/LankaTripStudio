/**
 * Starting catalog from "Sri Lanka Destinations & Activities – Interest and Map Guide" (December 2026).
 *
 * This file is only used ONCE, by `npm run catalog:setup`, to fill an empty catalog.
 * After that, everything lives in the database and is changed from the admin console.
 *
 * - Coordinates come from the guide. `verified: false` marks the ones the guide lists as "approx. – verify".
 * - Places from the guide's destination list that have no mapped position are imported without a position
 *   (`lat`/`lng` null) so an admin can add it later.
 * - Short descriptions and visit lengths were written for the import; review them in the admin console.
 */

export interface GuideInterest { name: string; description: string; domainKey: string; imageUrl: string }
export interface GuideActivity {
  name: string; interest: string; lat: number | null; lng: number | null; verified: boolean;
  hours: number; description: string;
}
export interface GuideCity {
  name: string; aliases?: string[]; province: string; lat: number; lng: number; interests: string[];
  minNights: number; idealNights: number; maxNights: number; popularity: number; featured?: boolean;
  description: string; imageUrl: string; activities: GuideActivity[];
}
export interface GuidePartner { name: string; role: string; website: string; logoUrl: string; description: string }

export const GUIDE_INTERESTS: GuideInterest[] = [
  { name: "History & Culture", domainKey: "culture_heritage", imageUrl: "/images/kandy.jpg",
    description: "Ancient cities, temples, forts and museums." },
  { name: "Nature & Scenery", domainKey: "adventure_wildlife", imageUrl: "/images/ella.jpg",
    description: "Tea hills, waterfalls, lakes and viewpoints." },
  { name: "Beach & Relaxation", domainKey: "beaches_water", imageUrl: "/images/mirissa.webp",
    description: "Quiet bays, surf towns and sunset evenings." },
  { name: "Wildlife", domainKey: "adventure_wildlife", imageUrl: "/images/yala.jpg",
    description: "Safaris for elephants, leopards and birds." },
  { name: "Adventure", domainKey: "adventure_wildlife", imageUrl: "/images/hero-ella.jpg",
    description: "Hikes, rafting, surfing and climbs." },
  { name: "Food", domainKey: "food_dining", imageUrl: "/images/colombo.jpg",
    description: "Markets, spice gardens and local food." },
];

export const GUIDE_PARTNERS: GuidePartner[] = [
  { name: "Booking.com", role: "Hotels & stays", website: "https://www.booking.com", logoUrl: "",
    description: "Hotels, guesthouses and villas." },
  { name: "Agoda", role: "Hotels & stays", website: "https://www.agoda.com", logoUrl: "",
    description: "Hotels and holiday homes across Asia." },
  { name: "GetYourGuide", role: "Tours & activities", website: "https://www.getyourguide.com", logoUrl: "",
    description: "Tours, tickets and experiences." },
  { name: "Mytrip", role: "Flights", website: "https://www.mytrip.com", logoUrl: "",
    description: "Flights to and from Sri Lanka." },
];

const a = (name: string, interest: string, lat: number | null, lng: number | null, verified: boolean, hours: number, description: string): GuideActivity =>
  ({ name, interest, lat, lng, verified, hours, description });

export const GUIDE_CITIES: GuideCity[] = [
  { name: "Negombo", province: "Western Province", lat: 7.2083, lng: 79.8358,
    interests: ["Beach & Relaxation", "History & Culture", "Food"], minNights: 1, idealNights: 1, maxNights: 2, popularity: 2,
    description: "A relaxed beach town close to the airport, with a Dutch canal, fishing villages and old churches.",
    imageUrl: "/images/negombo.webp", activities: [
      a("Old Dutch Fort", "History & Culture", 7.2135, 79.8392, true, 1, "The remains of the fort built during the Dutch period, near the lagoon mouth."),
      a("Dutch Canal", "Nature & Scenery", 7.1990, 79.8400, false, 2, "A colonial-era canal lined with palms and village life, best seen by boat."),
      a("Sandy beaches", "Beach & Relaxation", 7.2085, 79.8330, true, 3, "Long golden beaches for an easy first or last day in Sri Lanka."),
      a("Fishing villages", "History & Culture", null, null, false, 1.5, "Watch the morning catch come in and see traditional outrigger boats."),
      a("Old churches", "History & Culture", null, null, false, 1, "Colourful Catholic churches that earned Negombo the name \"Little Rome\"."),
      a("Kochchikade Market", "Food", null, null, false, 1, "A local market for fresh produce, snacks and everyday Sri Lankan life."),
    ] },
  { name: "Anuradhapura", province: "North Central Province", lat: 8.3114, lng: 80.4037,
    interests: ["History & Culture", "Nature & Scenery"], minNights: 1, idealNights: 2, maxNights: 2, popularity: 4,
    description: "Sri Lanka's first great royal capital, with vast stupas, sacred temples and ancient bathing ponds.",
    imageUrl: "", activities: [
      a("Mihintale", "History & Culture", 8.3503, 80.5063, true, 2.5, "The hilltop where Buddhism is said to have arrived in Sri Lanka, with wide views."),
      a("Kuttam Pokuna", "History & Culture", 8.3407, 80.3970, false, 1, "A pair of beautifully built ancient bathing ponds."),
      a("Brazen Palace", "History & Culture", 8.3469, 80.3958, true, 1, "The stone pillars of a great monastic building from the ancient city."),
      a("Ancient city ruins", "History & Culture", null, null, false, 4, "Dagobas, monasteries and reservoirs across the sacred city."),
      a("Temples", "History & Culture", null, null, false, 2, "Active temples and shrines that still draw pilgrims every day."),
    ] },
  { name: "Polonnaruwa", province: "North Central Province", lat: 7.9403, lng: 81.0188,
    interests: ["History & Culture", "Wildlife", "Nature & Scenery"], minNights: 1, idealNights: 1, maxNights: 2, popularity: 3,
    description: "A medieval royal city of palaces and rock-cut Buddhas, close to elephant-rich national parks.",
    imageUrl: "", activities: [
      a("Royal Palace", "History & Culture", 7.9399, 81.0016, true, 1.5, "The ruins of King Parakramabahu's palace and council chamber."),
      a("Gal Viharaya", "History & Culture", 7.9672, 81.0035, true, 1, "Large Buddha figures carved into a single granite rock face."),
      a("Safari in Kaudulla", "Wildlife", 8.1500, 80.9000, false, 4, "A jeep safari to see elephants gathering around the reservoir."),
      a("Aukana Buddha", "History & Culture", null, null, false, 1.5, "A tall standing Buddha carved from rock in ancient times."),
      a("Minneriya National Park", "Wildlife", null, null, false, 4, "A national park known for large elephant gatherings in the dry season."),
    ] },
  { name: "Sigiriya", province: "Central Province", lat: 7.9570, lng: 80.7603,
    interests: ["History & Culture", "Nature & Scenery", "Adventure"], minNights: 1, idealNights: 2, maxNights: 3, popularity: 5, featured: true,
    description: "Home of the Lion Rock fortress and a good base for the cultural triangle.",
    imageUrl: "/images/sigiriya.jpg", activities: [
      a("The Rock of Sigiriya", "History & Culture", 7.9570, 80.7603, true, 3, "Climb the 5th-century rock fortress past frescoes and the Lion Gate."),
    ] },
  { name: "Dambulla", province: "Central Province", lat: 7.8567, lng: 80.6492,
    interests: ["History & Culture", "Nature & Scenery", "Food"], minNights: 1, idealNights: 1, maxNights: 2, popularity: 3,
    description: "A crossroads town known for its painted cave temple.",
    imageUrl: "/images/dabulla.jpg", activities: [
      a("Cave Temple", "History & Culture", 7.8570, 80.6496, true, 1.5, "Caves filled with Buddha statues and painted ceilings above the town."),
      a("Herbal and Spice Garden", "Food", 7.8700, 80.6600, false, 1, "See how cinnamon, pepper and other spices are grown."),
    ] },
  { name: "Kandy", province: "Central Province", lat: 7.2906, lng: 80.6337,
    interests: ["History & Culture", "Nature & Scenery"], minNights: 1, idealNights: 2, maxNights: 3, popularity: 5, featured: true,
    description: "The hill capital beside a calm lake, home of the Temple of the Tooth.",
    imageUrl: "/images/kandy.jpg", activities: [
      a("Temple of the Tooth", "History & Culture", 7.2937, 80.6413, true, 1.5, "Sri Lanka's most sacred temple, which holds the relic of the Buddha's tooth."),
      a("Kandy Town Bazaar", "Food", 7.2915, 80.6360, true, 1.5, "A busy town market for fruit, spices and snacks."),
      a("Gem Museum", "History & Culture", 7.2850, 80.6270, false, 1, "Learn how Sri Lankan gems are mined, cut and valued."),
      a("Arts and Crafts Centre", "History & Culture", null, null, false, 1, "Traditional crafts such as wood carving, brass and lacquer work."),
      a("Lapidary", "History & Culture", null, null, false, 1, "Watch gem cutters shape and polish stones."),
    ] },
  { name: "Nuwara Eliya", province: "Central Province", lat: 6.9497, lng: 80.7891,
    interests: ["Nature & Scenery", "Adventure"], minNights: 1, idealNights: 2, maxNights: 2, popularity: 4,
    description: "Cool tea country with colonial bungalows, a lake and the Horton Plains nearby.",
    imageUrl: "/images/nuwara_eliya.jpg", activities: [
      a("Gregory Lake", "Nature & Scenery", 6.9560, 80.7850, true, 1.5, "A lakeside park for walks, boat rides and picnics."),
      a("Horton Plains – World's End", "Adventure", 6.8024, 80.8014, true, 5, "An early-morning hike across highland plains to a sheer cliff view."),
      a("Pedro Tea Estate", "Nature & Scenery", 6.9560, 80.7620, false, 1.5, "Walk through the tea fields and see how tea is made."),
      a("Moon Plains Safari", "Nature & Scenery", null, null, false, 2, "A short jeep ride to a viewpoint over the surrounding hills."),
      a("Little England Experience", "History & Culture", null, null, false, 2, "Colonial-era buildings, gardens and the town's old-English feel."),
      a("Hakgala Botanical Garden", "Nature & Scenery", null, null, false, 2, "Hillside gardens with roses, ferns and cool mountain air."),
      a("Victoria Park", "Nature & Scenery", null, null, false, 1, "A green town park, good for an easy walk."),
      a("Lover's Leap Falls", "Nature & Scenery", null, null, false, 1.5, "A short walk through tea fields to a tall waterfall."),
    ] },
  { name: "Ella", province: "Uva Province", lat: 6.8667, lng: 81.0466,
    interests: ["Nature & Scenery", "Adventure"], minNights: 1, idealNights: 2, maxNights: 3, popularity: 5, featured: true,
    description: "A small hill village of tea slopes, viewpoints and the famous Nine Arch Bridge.",
    imageUrl: "/images/ella.jpg", activities: [
      a("Nine Arch Bridge", "Nature & Scenery", 6.8768, 81.0600, true, 1.5, "The colonial railway bridge set among tea and jungle."),
      a("Ravana Falls", "Nature & Scenery", 6.8428, 81.0494, true, 1, "A wide waterfall beside the road below Ella."),
      a("Flying Ravana", "Adventure", 6.8700, 81.0530, false, 1.5, "A zipline ride over the green valley."),
      a("Ella Bazaar", "Food", null, null, false, 1, "Ella's main street of cafés, shops and small restaurants."),
    ] },
  { name: "Kithulgala", aliases: ["Kitulgala"], province: "Sabaragamuwa Province", lat: 6.9895, lng: 80.4081,
    interests: ["Adventure", "Nature & Scenery"], minNights: 1, idealNights: 1, maxNights: 2, popularity: 3,
    description: "A rainforest village on the Kelani River, known for white-water rafting.",
    imageUrl: "", activities: [
      a("Water Rafting Adventure", "Adventure", 6.9870, 80.4100, false, 3, "White-water rafting on the Kelani River with a trained guide."),
    ] },
  { name: "Yala", province: "Southern Province", lat: 6.3724, lng: 81.5185,
    interests: ["Wildlife", "Nature & Scenery", "History & Culture"], minNights: 1, idealNights: 2, maxNights: 2, popularity: 4,
    description: "Sri Lanka's best-known safari park, famous for leopards and elephants.",
    imageUrl: "/images/yala.jpg", activities: [
      a("Yala Sanctuary / National Park", "Wildlife", 6.3724, 81.5185, true, 4, "A jeep safari for leopards, elephants, crocodiles and birds."),
      a("Sithulpawwa Temple", "History & Culture", 6.3300, 81.4350, false, 1.5, "An ancient rock temple inside the jungle near Yala."),
    ] },
  { name: "Udawalawe", province: "Sabaragamuwa Province", lat: 6.4747, lng: 80.8999,
    interests: ["Wildlife", "Nature & Scenery"], minNights: 1, idealNights: 1, maxNights: 2, popularity: 3,
    description: "Open grasslands around a reservoir, home to large herds of elephants.",
    imageUrl: "", activities: [
      a("Elephant Safari", "Wildlife", 6.4390, 80.8890, true, 4, "A jeep safari to see wild elephants in Udawalawe National Park."),
    ] },
  { name: "Unawatuna", province: "Southern Province", lat: 6.0100, lng: 80.2495,
    interests: ["Beach & Relaxation", "Nature & Scenery"], minNights: 1, idealNights: 2, maxNights: 4, popularity: 3,
    description: "A sheltered bay near Galle with calm water and an easy-going evening scene.",
    imageUrl: "", activities: [
      a("Beach", "Beach & Relaxation", 6.0100, 80.2500, true, 3, "A curved, sheltered beach that is good for swimming."),
      a("Nightlife", "Beach & Relaxation", 6.0110, 80.2480, false, 2, "Beach bars and restaurants that stay lively after sunset."),
    ] },
  { name: "Mirissa", province: "Southern Province", lat: 5.9483, lng: 80.4716,
    interests: ["Beach & Relaxation", "Nature & Scenery"], minNights: 1, idealNights: 2, maxNights: 4, popularity: 4, featured: true,
    description: "A palm-lined bay on the south coast for beach days and long sunsets.",
    imageUrl: "/images/mirissa.webp", activities: [
      a("Mirissa Beach", "Beach & Relaxation", 5.9443, 80.4585, true, 3, "A golden crescent beach with cafés along the sand."),
    ] },
  { name: "Ahangama", province: "Southern Province", lat: 5.9733, lng: 80.3633,
    interests: ["Beach & Relaxation", "History & Culture"], minNights: 1, idealNights: 2, maxNights: 4, popularity: 3,
    description: "A creative south-coast surf town with beach cafés, art and relaxed evenings.",
    imageUrl: "", activities: [
      a("Ahangama Beach", "Beach & Relaxation", 5.9700, 80.3650, true, 3, "A long beach with gentle surf breaks."),
      a("Beach side art", "History & Culture", 5.9720, 80.3640, false, 1, "Local art and design spaces along the coast."),
      a("Silver ring making", "History & Culture", 5.9730, 80.3630, false, 2, "Make your own silver ring with a local jeweller."),
      a("Sunset Drinks", "Beach & Relaxation", null, null, false, 1.5, "Watch the sun go down from a beach bar."),
      a("Outdoor Movies", "Beach & Relaxation", null, null, false, 2, "Open-air film nights by the beach."),
      a("Beachside Nightlife", "Beach & Relaxation", null, null, false, 2, "Music and evenings by the sea."),
    ] },
  { name: "Galle", province: "Southern Province", lat: 6.0329, lng: 80.2168,
    interests: ["History & Culture", "Beach & Relaxation", "Nature & Scenery"], minNights: 1, idealNights: 2, maxNights: 3, popularity: 5,
    description: "A walled Dutch fort town of ramparts, lighthouse walks and quiet lanes.",
    imageUrl: "/images/galle.jpg", activities: [
      a("Galle Fort", "History & Culture", 6.0268, 80.2170, true, 3, "Walk the ramparts and old streets of the UNESCO-listed fort."),
      a("Jungle Beach", "Beach & Relaxation", 6.0120, 80.2400, false, 2.5, "A small cove tucked behind the forest near Unawatuna."),
      a("Japanese Peace Pagoda", "Nature & Scenery", 6.0130, 80.2430, true, 1, "A white stupa on the hill with views across the bay."),
      a("Thalpe Beach", "Beach & Relaxation", null, null, false, 2, "Natural rock pools along a quiet stretch of coast."),
      a("Vijaya sea tortoise", "Nature & Scenery", null, null, false, 1, "A sea turtle hatchery where you can learn about local turtles."),
      a("Visit and Play", "Beach & Relaxation", null, null, false, 2, "Easy time around Galle's beaches and cafés."),
    ] },
  { name: "Trincomalee", province: "Eastern Province", lat: 8.5874, lng: 81.2152,
    interests: ["Beach & Relaxation", "Adventure", "History & Culture"], minNights: 2, idealNights: 3, maxNights: 4, popularity: 4,
    description: "A natural harbour on the east coast with white beaches and coral reefs.",
    imageUrl: "/images/trincomalee.jpg", activities: [
      a("Nilaveli Beach", "Beach & Relaxation", 8.7000, 81.1950, true, 3, "A long, quiet beach of soft white sand."),
      a("Pigeon Island", "Adventure", 8.7220, 81.2030, true, 3, "Snorkel over coral reefs in a small marine national park."),
      a("Koneswaram Temple", "History & Culture", 8.5810, 81.2440, true, 1.5, "A Hindu temple on a cliff above the sea."),
      a("Marble Beach", "Beach & Relaxation", null, null, false, 2.5, "A calm bay with clear water."),
    ] },
  { name: "Jaffna", province: "Northern Province", lat: 9.6615, lng: 80.0255,
    interests: ["History & Culture", "Beach & Relaxation", "Food"], minNights: 2, idealNights: 2, maxNights: 3, popularity: 3,
    description: "The northern Tamil heartland, with temples, a Dutch fort and its own food culture.",
    imageUrl: "", activities: [
      a("Jaffna Fort", "History & Culture", 9.6667, 80.0090, true, 1.5, "A star-shaped Dutch fort beside the lagoon."),
      a("Nallur Kandaswamy Temple", "History & Culture", 9.6747, 80.0290, true, 1, "One of the most important Hindu temples in Sri Lanka."),
      a("Casuarina Beach", "Beach & Relaxation", 9.7900, 79.8860, false, 2.5, "A shallow, calm beach lined with casuarina trees."),
      a("Jaffna Public Library", "History & Culture", null, null, false, 1, "A landmark library building in the town centre."),
      a("Jaffna Archaeological Museum", "History & Culture", null, null, false, 1, "Finds from the history of the Jaffna peninsula."),
    ] },
  { name: "Arugam Bay", province: "Eastern Province", lat: 6.8400, lng: 81.8350,
    interests: ["Adventure", "Beach & Relaxation", "Nature & Scenery"], minNights: 2, idealNights: 3, maxNights: 5, popularity: 4,
    description: "A laid-back east-coast surf town. These are the guide's picks for the off-season.",
    imageUrl: "", activities: [
      a("Surfing", "Adventure", 6.8400, 81.8360, true, 3, "Lessons and point breaks for all levels."),
      a("Bazaar and city visits", "Food", 6.8410, 81.8350, true, 1.5, "The small town's shops, food stalls and daily life."),
      a("Elephant Rock", "Nature & Scenery", 6.8640, 81.8290, false, 2, "A short climb to a rock viewpoint over the coast."),
      a("Nightlife on the beachside", "Beach & Relaxation", null, null, false, 2, "Beach bars and music after a day in the water."),
      a("Forest parties", "Adventure", null, null, false, 3, "Evening events away from the main beach."),
    ] },
  { name: "Knuckles", province: "Central Province", lat: 7.4167, lng: 80.7833,
    interests: ["Adventure", "Nature & Scenery", "Wildlife"], minNights: 1, idealNights: 1, maxNights: 2, popularity: 3,
    description: "A misty mountain range of cloud forest, rivers and hiking trails.",
    imageUrl: "", activities: [
      a("Knuckles Mountain Range", "Adventure", 7.4000, 80.7900, false, 6, "Guided hikes through cloud forest and village trails."),
      a("Riverstone", "Nature & Scenery", 7.4350, 80.7800, false, 2, "A high viewpoint area with a short trail and wide views."),
    ] },
  { name: "Colombo", province: "Western Province", lat: 6.9271, lng: 79.8612,
    interests: ["History & Culture", "Food", "Beach & Relaxation"], minNights: 1, idealNights: 1, maxNights: 2, popularity: 3,
    description: "Sri Lanka's busy capital by the sea, with temples, markets and a seafront promenade.",
    imageUrl: "/images/colombo.jpg", activities: [
      a("Gangaramaya Temple", "History & Culture", 6.9166, 79.8559, true, 1, "A busy Buddhist temple with a museum full of curiosities."),
      a("Galle Face", "Beach & Relaxation", 6.9270, 79.8450, true, 1.5, "The seafront green, best at sunset with street food."),
      a("Pettah Market – Local Food Bazaar", "Food", 6.9370, 79.8500, true, 2, "Crowded market streets full of spices, fruit and snacks."),
      a("Lotus Tower", "Nature & Scenery", null, null, false, 1.5, "The city's tall tower with an observation deck."),
      a("Dutch Hospital", "History & Culture", null, null, false, 1.5, "A restored colonial building with restaurants and shops."),
      a("Shopping premises", "Food", null, null, false, 2, "Shopping streets and stores around the city."),
      a("Jami Ul-Alfar Mosque", "History & Culture", null, null, false, 0.5, "The red-and-white striped mosque in Pettah."),
      a("Colombo National Museum", "History & Culture", null, null, false, 2, "Sri Lanka's largest museum of history and art."),
      a("One Galle Face Mall", "Food", null, null, false, 2, "A seafront mall with shops and a food court."),
      a("Port City", "Nature & Scenery", null, null, false, 1.5, "New waterfront land with walkways by the sea."),
      a("Beddagana Bird Sanctuary", "Wildlife", null, null, false, 1.5, "Wetland walking paths for birdwatching in the city."),
    ] },
  { name: "Bentota", province: "Southern Province", lat: 6.4260, lng: 79.9950,
    interests: ["Beach & Relaxation", "Adventure", "Nature & Scenery"], minNights: 1, idealNights: 2, maxNights: 4, popularity: 3,
    description: "A resort town where a river meets a long golden beach.",
    imageUrl: "", activities: [
      a("River Activities", "Adventure", 6.4290, 79.9990, true, 2, "Boat safaris and water sports on the Bentota River."),
      a("Golden Beach", "Beach & Relaxation", 6.4180, 79.9950, true, 3, "A wide beach for swimming and long walks."),
      a("Lunuganga", "Nature & Scenery", 6.4330, 80.0120, false, 1.5, "Geoffrey Bawa's country garden estate by the lake."),
      a("Brief Garden – Bevis Bawa", "Nature & Scenery", null, null, false, 1.5, "Bevis Bawa's quiet garden filled with sculptures."),
    ] },
  { name: "Hatton", province: "Central Province", lat: 6.8911, lng: 80.5953,
    interests: ["Nature & Scenery", "Adventure"], minNights: 1, idealNights: 1, maxNights: 2, popularity: 3,
    description: "A tea-country town surrounded by estates and waterfalls.",
    imageUrl: "", activities: [
      a("Gartmore Falls", "Nature & Scenery", 6.8970, 80.5060, false, 1.5, "A waterfall set among tea estates."),
      a("Laxapana Falls", "Nature & Scenery", 6.8970, 80.4880, false, 1.5, "One of the tallest waterfalls in the country."),
      a("Aberdeen Waterfalls", "Adventure", 6.9090, 80.5230, false, 2, "A short hike down to a wide waterfall and pool."),
      a("Tea Estates", "Nature & Scenery", null, null, false, 2, "Walks and factory visits in the surrounding tea estates."),
    ] },
  { name: "Kurunegala", province: "North Western Province", lat: 7.4863, lng: 80.3647,
    interests: ["History & Culture", "Nature & Scenery", "Adventure"], minNights: 1, idealNights: 1, maxNights: 1, popularity: 2,
    description: "A city ringed by giant rock outcrops, with a lake and old rock citadels nearby.",
    imageUrl: "", activities: [
      a("Athugala (Elephant Rock)", "Adventure", 7.4830, 80.3680, true, 1.5, "Climb the rock above the city to a large Buddha statue."),
      a("Kurunegala Lake", "Nature & Scenery", 7.4890, 80.3600, true, 1, "A walk around the lake at the foot of the rocks."),
      a("Yapahuwa Rock", "History & Culture", 7.8160, 80.3050, false, 2, "The stone stairway and ruins of a 13th-century capital."),
      a("Silver Temple", "History & Culture", null, null, false, 1, "An old rock temple near Kurunegala."),
      a("Wewala Waterfalls", "Nature & Scenery", null, null, false, 1.5, "A small waterfall outside the city."),
    ] },
  { name: "Haputale", province: "Uva Province", lat: 6.7667, lng: 80.9500,
    interests: ["Nature & Scenery", "Adventure"], minNights: 1, idealNights: 1, maxNights: 2, popularity: 2,
    description: "A ridge-top hill town with huge views over the tea country.",
    imageUrl: "", activities: [
      a("Lipton's Seat", "Nature & Scenery", 6.7456, 81.0035, false, 2.5, "A sunrise viewpoint where Thomas Lipton surveyed his tea estates."),
    ] },
  { name: "Ratnapura", province: "Sabaragamuwa Province", lat: 6.6828, lng: 80.3992,
    interests: ["History & Culture", "Nature & Scenery"], minNights: 1, idealNights: 1, maxNights: 2, popularity: 2,
    description: "The \"City of Gems\", where sapphires and other stones are mined and traded.",
    imageUrl: "", activities: [
      a("Explore Gem Market", "History & Culture", 6.6800, 80.4000, true, 1.5, "The busy street market where gem traders buy and sell."),
      a("Gem Mining", "Adventure", 6.7000, 80.3800, false, 2, "See how gems are mined from river gravel pits."),
      a("City of Gems", "History & Culture", null, null, false, 1, "An introduction to Ratnapura's long gem-trading history."),
    ] },
];
