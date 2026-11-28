import { 
  CityData, 
  BusinessListing, 
  TravelAgency, 
  TourPreferences, 
  ItineraryDayPlan,
  CategoryType
} from '@/types/travel';
import { arrivalDayNote, arrivalDayTitle } from '@/lib/arrivalDay';
import { assessRoute, maxDestinations } from '@/lib/routeFeasibility';
import { departureDayNote, departureDayTitle } from '@/lib/departureDay';

export const INTEREST_OPTIONS = [
  {
    id: 'Cultural & Heritage',
    label: 'Cultural & Heritage',
    desc: 'Ancient royal cities, sacred temples & UNESCO World Heritage sites',
    iconName: 'Landmark',
  },
  {
    id: 'Nature & Scenery',
    label: 'Nature & Scenery',
    desc: 'Misty tea plantations, dramatic waterfalls & world-famous scenic train routes',
    iconName: 'Mountain',
  },
  {
    id: 'Wildlife & Safari',
    label: 'Wildlife & Safari',
    desc: 'Leopard tracking in Yala, Minneriya elephant gatherings & blue whale watching',
    iconName: 'Binoculars',
  },
  {
    id: 'Beaches & Relaxation',
    label: 'Beach & Relaxation',
    desc: 'Golden sands, turquoise surf bays, coastal coral reefs & beach clubs',
    iconName: 'Palmtree',
  },
  {
    id: 'Adventure & Sports',
    label: 'Adventure & Sports',
    desc: 'White water rafting, sunrise peak ascents, surfing & off-road jungle treks',
    iconName: 'Compass',
  },
  {
    id: 'Food & Culinary',
    label: 'Food & Culinary',
    desc: 'Authentic Ceylon spices, fresh seafood banquets & street food trails',
    iconName: 'Utensils',
  },
];

export const CITIES_DATABASE: CityData[] = [
  {
    id: 'colombo',
    name: 'Colombo',
    region: 'Western Province',
    lat: 6.9271,
    lng: 79.8612,
    description: 'Dynamic coastal capital blending colonial ramparts, vibrant street bazaars, and oceanfront dining.',
    imageUrl: 'https://images.unsplash.com/photo-1588603432300-6d376b1db7e1?q=80&w=1200&auto=format&fit=crop',
    primaryInterests: ['Cultural & Heritage', 'Food & Culinary', 'Beaches & Relaxation'],
    places: [
      {
        id: 'c-galle-face',
        name: 'Galle Face Green Sunset & Street Food',
        category: 'Food & Culinary',
        description: 'Vibrant seaside urban park famed for crispy isso wade (prawn cakes) and sunset strolls.',
        durationHours: 2,
        highlightTag: 'Sunset Spot'
      },
      {
        id: 'c-lotus-tower',
        name: 'Colombo Lotus Tower Observation Deck',
        category: 'Cultural & Heritage',
        description: 'South Asia\'s tallest self-supported tower offering 360-degree panoramic skyline views.',
        durationHours: 1.5,
        highlightTag: 'Panoramic Views'
      },
      {
        id: 'c-pettah-market',
        name: 'Pettah Floating Market & Bazaars',
        category: 'Food & Culinary',
        description: 'Atmospheric maze of open-air stalls selling local fruits, gems, textiles, and street snacks.',
        durationHours: 2.5,
        highlightTag: 'Local Culture'
      },
      {
        id: 'c-gangaramaya',
        name: 'Gangaramaya Buddhist Temple',
        category: 'Cultural & Heritage',
        description: 'Architecturally eclectic temple complex housing sacred relics and antique artifacts.',
        durationHours: 1.5,
        highlightTag: 'Spiritual Haven'
      }
    ]
  },
  {
    id: 'kandy',
    name: 'Kandy',
    region: 'Central Province',
    lat: 7.2906,
    lng: 80.6337,
    description: 'Sacred hill capital embraced by mist-veiled peaks, serene lake waters, and royal palace gardens.',
    imageUrl: 'https://images.unsplash.com/photo-1586189834743-81e714c5e89a?q=80&w=1200&auto=format&fit=crop',
    primaryInterests: ['Cultural & Heritage', 'Nature & Scenery'],
    places: [
      {
        id: 'k-tooth-temple',
        name: 'Temple of the Sacred Tooth Relic (Sri Dalada Maligawa)',
        category: 'Cultural & Heritage',
        description: 'UNESCO World Heritage shrine housing Sri Lanka\'s most venerated Buddhist relic.',
        durationHours: 2.5,
        highlightTag: 'UNESCO Site'
      },
      {
        id: 'k-botanic-gardens',
        name: 'Royal Botanic Gardens, Peradeniya',
        category: 'Nature & Scenery',
        description: '147 acres of royal flora featuring soaring Royal Palms, orchid collections, and giant Javan fig trees.',
        durationHours: 3,
        highlightTag: 'Iconic Flora'
      },
      {
        id: 'k-cultural-dance',
        name: 'Traditional Kandyan Cultural Dance Show',
        category: 'Cultural & Heritage',
        description: 'Dazzling fire-walking and rhythmic drumming performance celebrating ancient courtly arts.',
        durationHours: 1.5,
        highlightTag: 'Night Performance'
      },
      {
        id: 'k-lake-walk',
        name: 'Kandy Lake Walk & Viewpoint',
        category: 'Nature & Scenery',
        description: 'Tranquil boardwalk around the historic artificial lake built in 1807 by King Sri Wickrama Rajasinghe.',
        durationHours: 1.5,
        highlightTag: 'Peaceful Walk'
      }
    ]
  },
  {
    id: 'sigiriya',
    name: 'Sigiriya',
    region: 'Cultural Triangle',
    lat: 7.9570,
    lng: 80.7603,
    description: 'The ancient 5th-century citadel perched atop a sheer 200m granite monolith rising above emerald forests.',
    imageUrl: 'https://images.unsplash.com/photo-1586166281357-21ab9e4bf9d4?q=80&w=1200&auto=format&fit=crop',
    primaryInterests: ['Cultural & Heritage', 'Adventure & Sports', 'Wildlife & Safari'],
    places: [
      {
        id: 's-lion-rock',
        name: 'Sigiriya Lion Rock Fortress',
        category: 'Cultural & Heritage',
        description: 'UNESCO 8th Wonder with mirror walls, ancient frescoes, water gardens, and royal summit palace.',
        durationHours: 3.5,
        highlightTag: 'UNESCO Wonder'
      },
      {
        id: 's-pidurangala',
        name: 'Pidurangala Rock Sunrise Hike',
        category: 'Adventure & Sports',
        description: 'Thrilling pre-dawn trek rewarded with the most iconic golden hour panoramic view of Sigiriya Rock.',
        durationHours: 2.5,
        highlightTag: 'Epic Sunrise'
      },
      {
        id: 's-minneriya',
        name: 'Minneriya Wild Elephant Gathering Safari',
        category: 'Wildlife & Safari',
        description: 'Witness hundreds of Asian elephants gathering around ancient reservoir shores in open 4x4 jeeps.',
        durationHours: 4,
        highlightTag: 'Great Elephant Gathering'
      },
      {
        id: 's-dambulla',
        name: 'Dambulla Golden Cave Temple Complex',
        category: 'Cultural & Heritage',
        description: 'Five majestic monastery cave sanctuaries adorned with 150+ Buddha statues and vibrant rock murals.',
        durationHours: 2,
        highlightTag: 'Ancient Cave Murals'
      }
    ]
  },
  {
    id: 'ella',
    name: 'Ella',
    region: 'Uva Highlands',
    lat: 6.8667,
    lng: 81.0466,
    description: 'Laid-back hill hamlet celebrated for dramatic cloud gaps, rolling tea estates, and colonial bridges.',
    imageUrl: 'https://images.unsplash.com/photo-1582562787388-5c3d5f7d893c?q=80&w=1200&auto=format&fit=crop',
    primaryInterests: ['Nature & Scenery', 'Adventure & Sports', 'Food & Culinary'],
    places: [
      {
        id: 'e-nine-arches',
        name: 'Demodara Nine Arches Bridge',
        category: 'Nature & Scenery',
        description: 'Iconic colonial viaduct built purely of stone and brick without steel, enveloped by jungle hills.',
        durationHours: 2,
        highlightTag: 'Instagram Legend'
      },
      {
        id: 'e-little-adams',
        name: 'Little Adam\'s Peak Trek',
        category: 'Adventure & Sports',
        description: 'Scenic ridge hike with breathtaking 360-degree vistas across the Ella Gap gorge.',
        durationHours: 2.5,
        highlightTag: 'Panoramic Trek'
      },
      {
        id: 'e-ravana-falls',
        name: 'Ravana Falls & Ravana Pool Club',
        category: 'Nature & Scenery',
        description: 'Thundering 25-meter tiered cascade linked to the Ramayana epic, with neighboring cliffside day club.',
        durationHours: 2,
        highlightTag: 'Waterfall Wonder'
      },
      {
        id: 'e-tea-estate',
        name: 'Halpewatte Tea Factory Tasting Tour',
        category: 'Food & Culinary',
        description: 'Tour working Ceylon tea processing machinery and sample world-famous high-grown Black Tea.',
        durationHours: 1.5,
        highlightTag: 'Ceylon Tea Masterclass'
      }
    ]
  },
  {
    id: 'galle',
    name: 'Galle',
    region: 'Southern Coast',
    lat: 6.0535,
    lng: 80.2210,
    description: 'Living UNESCO 17th-century bastion of Dutch ramparts, jewelers, boutique villas, and turquoise seas.',
    imageUrl: 'https://images.unsplash.com/photo-1590581390576-66eb1a21cf31?q=80&w=1200&auto=format&fit=crop',
    primaryInterests: ['Cultural & Heritage', 'Beaches & Relaxation', 'Food & Culinary'],
    places: [
      {
        id: 'g-fort-ramparts',
        name: 'Beauty of Galle Fort Ramparts & Lighthouse',
        category: 'Cultural & Heritage',
        description: 'Walk the historic ramparts where waves break against coral stone walls beside the 1939 lighthouse.',
        durationHours: 2.5,
        highlightTag: 'UNESCO Living Fort'
      },
      {
        id: 'g-whale-watching',
        name: 'Mirissa Blue Whale Watching Cruise (from Galle Coast)',
        category: 'Wildlife & Safari',
        description: 'Early morning catamaran cruise offshore to encounter the world\'s largest mammals and playful dolphins.',
        durationHours: 4.5,
        highlightTag: 'Ocean Safari'
      },
      {
        id: 'g-unawatuna',
        name: 'Unawatuna Beach & Coral Reef Snorkel',
        category: 'Beaches & Relaxation',
        description: 'Crescent-shaped tropical bay with calm turquoise swimming waters, sea turtles, and beach cabanas.',
        durationHours: 3,
        highlightTag: 'Beach Bliss'
      },
      {
        id: 'g-rumassala',
        name: 'Rumassala Japanese Peace Pagoda & Jungle Beach',
        category: 'Nature & Scenery',
        description: 'Lush mythological headland crowned by a pristine Buddhist stupa overlooking the Indian Ocean.',
        durationHours: 2,
        highlightTag: 'Peaceful Sanctuary'
      }
    ]
  },
  {
    id: 'yala',
    name: 'Yala',
    region: 'Deep South',
    lat: 6.3698,
    lng: 81.5046,
    description: 'Premier wildlife sanctuary famed for boasting the world\'s highest leopard density alongside wild bears and elephants.',
    imageUrl: 'https://images.unsplash.com/photo-1612862862126-865765df2dad?q=80&w=1200&auto=format&fit=crop',
    primaryInterests: ['Wildlife & Safari', 'Adventure & Sports'],
    places: [
      {
        id: 'y-block1-safari',
        name: 'Yala Block 1 Private Leopard Safari',
        category: 'Wildlife & Safari',
        description: 'Dawn and dusk 4x4 open safari searching for elusive Sri Lankan leopards (Panthera pardus kotiya).',
        durationHours: 4,
        highlightTag: 'Leopard Country'
      },
      {
        id: 'y-sithulpawwa',
        name: 'Sithulpawwa Ancient Monastic Cave Hermitage',
        category: 'Cultural & Heritage',
        description: '2,200-year-old rock temple in the heart of the wilderness where hermit monks once meditated.',
        durationHours: 2,
        highlightTag: 'Wilderness Shrine'
      }
    ]
  },
  {
    id: 'nuwara-eliya',
    name: 'Nuwara Eliya',
    region: 'Central Highlands',
    lat: 6.9497,
    lng: 80.7891,
    description: 'Known as "Little England", nestled at 1,868m with cool mountain air, rose gardens, and premier tea estates.',
    imageUrl: 'https://images.unsplash.com/photo-1588666970311-8e60e208a765?q=80&w=1200&auto=format&fit=crop',
    primaryInterests: ['Nature & Scenery', 'Food & Culinary'],
    places: [
      {
        id: 'ne-pedro-tea',
        name: 'Pedro Tea Estate & Mountain Terrace Walk',
        category: 'Food & Culinary',
        description: 'Historic 1885 tea plantation producing aromatic Lovers Leap tea overlooking the highest peak.',
        durationHours: 2,
        highlightTag: 'Highland Tea'
      },
      {
        id: 'ne-gregory-lake',
        name: 'Gregory Lake Waterfront & Jet Skiing',
        category: 'Adventure & Sports',
        description: 'Sprawling scenic lake offering boat rides, pony trails, cycling, and lakeside bistros.',
        durationHours: 2,
        highlightTag: 'Lakeside Leisure'
      },
      {
        id: 'ne-horton-plains',
        name: 'Horton Plains & World\'s End Precipice',
        category: 'Adventure & Sports',
        description: 'Cloud-forest plateau trail terminating at a dizzying 880m sheer drop over the southern plains.',
        durationHours: 4.5,
        highlightTag: 'World\'s End'
      }
    ]
  },
  {
    id: 'mirissa',
    name: 'Mirissa',
    region: 'Southern Coast',
    lat: 5.9483,
    lng: 80.4716,
    description: 'Surf-splashed coastal haven famous for offshore whale sanctuaries, coconut groves, and vibrant beach nightlife.',
    imageUrl: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=1200&auto=format&fit=crop',
    primaryInterests: ['Beaches & Relaxation', 'Wildlife & Safari', 'Adventure & Sports'],
    places: [
      {
        id: 'm-whale-safari',
        name: 'Deep Sea Blue Whale Watching',
        category: 'Wildlife & Safari',
        description: 'Ethical boat charter out to the continental shelf where majestic blue whales and spinner dolphins feed.',
        durationHours: 4,
        highlightTag: 'Blue Whales'
      },
      {
        id: 'm-coconut-hill',
        name: 'Coconut Tree Hill Sunset Point',
        category: 'Nature & Scenery',
        description: 'Dramatic red cliff adorned with tall leaning coconut palms overlooking crashing ocean breaks.',
        durationHours: 1.5,
        highlightTag: 'Sunset Landmark'
      },
      {
        id: 'm-weligama-surf',
        name: 'Weligama Surf Bay Lessons & Board Rental',
        category: 'Adventure & Sports',
        description: 'Gentle rolling sandy-bottom waves ideal for beginners and intermediate wave riders.',
        durationHours: 2.5,
        highlightTag: 'Surf Paradise'
      }
    ]
  }
];

export const BUSINESS_PARTNERS_DATABASE: BusinessListing[] = [
  // --- HOTELS & STAYS ---
  {
    id: 'b-h-kandalama',
    category: 'Hotel',
    name: 'Heritance Kandalama',
    city: 'Sigiriya',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=1200&auto=format&fit=crop',
    rating: 4.9,
    reviewsCount: 382,
    basePrice: 240,
    pricingUnit: 'night',
    description: 'Geoffrey Bawa\'s masterwork built into a granite cliff overlooking Kandalama Lake. Features infinity pools wrapped around jungle rocks.',
    tags: ['Luxury 5★', 'Geoffrey Bawa', 'Infinity Pool', 'Spa'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Heritance+Kandalama+Sigiriya',
    features: ['Lake Views', 'Ayurveda Spa', 'Fine Dining', 'Free High-Speed WiFi'],
    roomTypes: [
      { name: 'Superior Room (Forest View)', priceMultiplier: 1.0, beds: '1 King or 2 Twin' },
      { name: 'Deluxe Room (Jacuzzi Lake View)', priceMultiplier: 1.35, beds: '1 King Bed' },
      { name: 'Panoramic Royal Suite', priceMultiplier: 2.2, beds: 'Master Suite + Balcony' }
    ]
  },
  {
    id: 'b-h-amangalla',
    category: 'Hotel',
    name: 'Amangalla Heritage Hotel',
    city: 'Galle',
    image: 'https://images.unsplash.com/photo-1542314831-c6a4d14b83b3?q=80&w=1200&auto=format&fit=crop',
    rating: 5.0,
    reviewsCount: 198,
    basePrice: 580,
    pricingUnit: 'night',
    description: 'Iconic 1684 Dutch colonial mansion located within the UNESCO Galle Fort ramparts. Antique four-poster beds, verandas, and tranquil baths.',
    tags: ['Ultra Luxury 5★', 'UNESCO Fort', 'Historic Mansion', 'Butler Service'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Amangalla+Galle+Fort',
    features: ['The Baths Hydrotherapy', 'Private Dining Veranda', 'Antique Library', 'Concierge Tour'],
    roomTypes: [
      { name: 'Bedroom (Fort View)', priceMultiplier: 1.0, beds: '1 Four-Poster King' },
      { name: 'Heritage Suite', priceMultiplier: 1.5, beds: 'Grand Bedroom + Living' },
      { name: 'Garden Pavilion Villa', priceMultiplier: 2.1, beds: 'Private Garden Villa' }
    ]
  },
  {
    id: 'b-h-98acres',
    category: 'Hotel',
    name: '98 Acres Resort & Spa',
    city: 'Ella',
    image: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?q=80&w=1200&auto=format&fit=crop',
    rating: 4.8,
    reviewsCount: 420,
    basePrice: 210,
    pricingUnit: 'night',
    description: 'Breathtaking eco-luxury chalets built on a scenic 98-acre tea estate facing Little Adam\'s Peak and the Ella Gap.',
    tags: ['Boutique 4-5★', 'Mountain Views', 'Tea Estate', 'Pool Chalets'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=98+Acres+Resort+Ella',
    features: ['Infinity Valley Pool', 'Tea Leaf Spa', 'Helipad', 'Estate Mountain Bikes'],
    roomTypes: [
      { name: 'Standard Deluxe Chalet', priceMultiplier: 1.0, beds: '1 King Bed' },
      { name: 'Superior Balcony Chalet', priceMultiplier: 1.25, beds: '1 King Bed + Daybed' },
      { name: 'Grand Executive Pool Villa', priceMultiplier: 2.0, beds: 'Private Heated Plunge Pool' }
    ]
  },
  {
    id: 'b-h-jetwing-yala',
    category: 'Hotel',
    name: 'Jetwing Yala Wilderness Lodge',
    city: 'Yala',
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?q=80&w=1200&auto=format&fit=crop',
    rating: 4.7,
    reviewsCount: 290,
    basePrice: 195,
    pricingUnit: 'night',
    description: 'Where the jungle wilderness touches the Indian Ocean. Solar-powered luxury rooms on the doorstep of Yala National Park.',
    tags: ['Wilderness 4★', 'Beachfront', 'Safari Hub', 'Eco Friendly'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Jetwing+Yala',
    features: ['75m Swimming Pool', 'Dune Dining', 'Safari Naturalists', 'Ocean Sunset Bar'],
    roomTypes: [
      { name: 'Superior Jungle Room', priceMultiplier: 1.0, beds: '1 King or 2 Doubles' },
      { name: 'Deluxe Ocean View Room', priceMultiplier: 1.3, beds: '1 King Bed' },
      { name: 'Luxury Tented Safari Suite', priceMultiplier: 1.8, beds: 'Glamping Canvas Suite' }
    ]
  },
  {
    id: 'b-h-cinnamon-colombo',
    category: 'Hotel',
    name: 'Cinnamon Grand Colombo',
    city: 'Colombo',
    image: 'https://images.unsplash.com/photo-1540541338287-41700207dee6?q=80&w=1200&auto=format&fit=crop',
    rating: 4.8,
    reviewsCount: 650,
    basePrice: 160,
    pricingUnit: 'night',
    description: 'Premier 5-star haven in the city center with 14 specialty restaurants, two swimming pools, and signature Sri Lankan hospitality.',
    tags: ['Luxury 5★', 'City Center', '14 Restaurants', 'Business & Leisure'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Cinnamon+Grand+Colombo',
    features: ['Multiple Pools', 'Angsana Spa', 'Executive Lounge', 'Shopping Arcade'],
    roomTypes: [
      { name: 'Courtyard Premium Room', priceMultiplier: 1.0, beds: '1 King or 2 Queen' },
      { name: 'Executive Ocean View Room', priceMultiplier: 1.4, beds: '1 King Bed + Lounge Access' },
      { name: 'Presidential Penthouse', priceMultiplier: 2.8, beds: 'Multi-Room Luxury' }
    ]
  },
  {
    id: 'b-h-kandy-earls',
    category: 'Hotel',
    name: 'Earl\'s Regency Hotel Kandy',
    city: 'Kandy',
    image: 'https://images.unsplash.com/photo-1568084680786-a84f91d1153c?q=80&w=1200&auto=format&fit=crop',
    rating: 4.7,
    reviewsCount: 310,
    basePrice: 140,
    pricingUnit: 'night',
    description: 'Nestled on a hillside overlooking the Mahaweli River, offering sweeping hill views and royal Kandyan decor.',
    tags: ['Comfort 4★', 'River View', 'Spa', 'Kandyan Charm'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Earls+Regency+Hotel+Kandy',
    features: ['Mahaweli River View', 'Ayurvedic Spa', 'Free Tennis Courts', 'Lounge Bar'],
    roomTypes: [
      { name: 'Deluxe Mountain View', priceMultiplier: 1.0, beds: '1 King Bed' },
      { name: 'Premium River View Room', priceMultiplier: 1.25, beds: '1 King or 2 Twin' }
    ]
  },

  // --- RESTAURANTS (FOOD) ---
  {
    id: 'b-r-ministry',
    category: 'Restaurant',
    name: 'Ministry of Crab',
    city: 'Colombo',
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?q=80&w=1200&auto=format&fit=crop',
    rating: 4.9,
    reviewsCount: 880,
    basePrice: 75,
    pricingUnit: 'person',
    description: 'Celebrated in Asia\'s 50 Best Restaurants, housed in the 400-year-old Dutch Hospital. Famous for massive wild Sri Lankan Lagoon Crabs.',
    tags: ['Fine Dining', 'Lagoon Crab', 'Asia 50 Best', 'Seafood Masterpiece'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Ministry+of+Crab+Colombo',
    features: ['Garlic Chili Crab', 'Pepper Crab', 'Prawn Feasts', 'Wine Pairings'],
    timeSlots: ['12:30 (Lunch)', '14:00 (Late Lunch)', '19:00 (First Dinner)', '21:15 (Second Dinner)']
  },
  {
    id: 'b-r-fort-printers',
    category: 'Restaurant',
    name: 'The Fort Printers Dining Room',
    city: 'Galle',
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1200&auto=format&fit=crop',
    rating: 4.8,
    reviewsCount: 240,
    basePrice: 45,
    pricingUnit: 'person',
    description: 'Fresh local coastal culinary excellence inside an 18th-century printing mansion within Galle Fort. Celebrated yellowfin tuna and prawn curries.',
    tags: ['Farm-to-Table', 'Galle Fort', 'Fresh Seafood', 'Historic Courtyard'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=The+Fort+Printers+Galle',
    features: ['Yellowfin Tuna Tataki', 'Traditional 7-Curry Claypot', 'Organic Salads'],
    timeSlots: ['12:30', '13:30', '19:30', '20:30']
  },
  {
    id: 'b-r-cafe-chill',
    category: 'Restaurant',
    name: 'Cafe Chill Ella',
    city: 'Ella',
    image: 'https://images.unsplash.com/photo-1525610553991-2bede1a236e2?q=80&w=1200&auto=format&fit=crop',
    rating: 4.7,
    reviewsCount: 920,
    basePrice: 22,
    pricingUnit: 'person',
    description: 'The energetic heartbeat of Ella. Multilevel bamboo lounge serving woodfired pizza, authentic Sri Lankan lamprais, and craft smoothies.',
    tags: ['Casual Chic', 'Woodfired Pizza', 'Lamprais', 'Bamboo Lounge'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Cafe+Chill+Ella',
    features: ['Upstairs Bamboo Terrace', 'Fresh Passionfruit Mojitos', 'Vegan Bowls'],
    timeSlots: ['12:00', '14:00', '18:00', '20:00', '22:00']
  },

  // --- NIGHT CLUBS ---
  {
    id: 'b-nc-chiller',
    category: 'NightClub',
    name: 'Chiller Room & Sky Lounge',
    city: 'Colombo',
    image: 'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?q=80&w=1200&auto=format&fit=crop',
    rating: 4.6,
    reviewsCount: 310,
    basePrice: 35,
    pricingUnit: 'person',
    description: 'Colombo\'s premier electronic club showcasing international guest DJs, state-of-the-art Void acoustics, and private VIP bottle suites.',
    tags: ['Nightclub', 'Electronic Beats', 'VIP Booths', 'Late Night'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Chiller+Room+Colombo',
    features: ['World-Class DJs', 'LED Matrix Ceiling', 'Mixology Bar', 'Valet Parking'],
    timeSlots: ['22:00 - Midnight', 'Midnight - 03:00', 'VIP Table All Night']
  },
  {
    id: 'b-nc-kama',
    category: 'NightClub',
    name: 'Kama Colombo Club Lounge',
    city: 'Colombo',
    image: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?q=80&w=1200&auto=format&fit=crop',
    rating: 4.5,
    reviewsCount: 180,
    basePrice: 30,
    pricingUnit: 'person',
    description: 'High-energy dance floor in central Colombo playing hip hop, afrobeats, and club anthems with signature bottle service.',
    tags: ['Clubbing', 'Dance Floor', 'Cocktails', 'Dress to Impress'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Kama+Colombo',
    features: ['VIP Mezzanine', 'Cocktail Shakers', 'Live Saxophonist on Weekends'],
    timeSlots: ['22:30', 'Midnight', '01:30']
  },

  // --- PUBS ---
  {
    id: 'b-p-pedlars',
    category: 'Pub',
    name: 'Pedlar\'s Inn Pub & Taproom',
    city: 'Galle',
    image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?q=80&w=1200&auto=format&fit=crop',
    rating: 4.6,
    reviewsCount: 410,
    basePrice: 20,
    pricingUnit: 'person',
    description: 'Atmospheric colonial pub nestled inside the Galle Fort with stone arches, craft beers on tap, acoustic live bands, and hearty burgers.',
    tags: ['Historic Pub', 'Live Music', 'Craft Beer', 'Fort Atmosphere'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Pedlars+Inn+Galle',
    features: ['Lion Stout on Tap', 'Live Jazz & Blues', 'Courtyard Seating'],
    timeSlots: ['17:00 (Sunset Pint)', '19:30 (Dinner & Band)', '21:30 (Late Night Drinks)']
  },
  {
    id: 'b-p-bavarian',
    category: 'Pub',
    name: 'The Bavarian German Beer Garden',
    city: 'Colombo',
    image: 'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?q=80&w=1200&auto=format&fit=crop',
    rating: 4.8,
    reviewsCount: 520,
    basePrice: 28,
    pricingUnit: 'person',
    description: 'Colombo waterfront institution serving crisp German draught beers, pork knuckles, sizzling sausages, and vibrant tavern atmosphere.',
    tags: ['Pub Classics', 'Seafront', 'Hearty Portions', 'Draft Beer'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=The+Bavarian+Colombo',
    features: ['Imported Draughts', 'Giant Steins', 'Harbour Breeze', 'Steak Plates'],
    timeSlots: ['18:00', '19:30', '21:00']
  },

  // --- ADVENTURES ---
  {
    id: 'b-a-yala-safari',
    category: 'Adventure',
    name: 'Yala National Park 4x4 Leopard Safari',
    city: 'Yala',
    image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?q=80&w=1200&auto=format&fit=crop',
    rating: 4.9,
    reviewsCount: 760,
    basePrice: 65,
    pricingUnit: 'person',
    description: 'Expert-guided private safari in modified high-suspension Land Cruisers. Spot elusive Sri Lankan leopards, sloth bears, and herds of wild tuskers.',
    tags: ['Wildlife Safari', 'Private Jeep', 'Leopards', 'Certified Naturalist'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Yala+National+Park+Safari',
    features: ['High-End Optics Included', 'Park Permits Included', 'Chilled Water & Snacks', 'Hotel Pickup'],
    timeSlots: ['05:30 (Morning Dawn Safari)', '14:30 (Afternoon Dusk Safari)', 'Full Day Expeditions']
  },
  {
    id: 'b-a-mirissa-whale',
    category: 'Adventure',
    name: 'Mirissa Blue Whale Watching Catamaran',
    city: 'Mirissa',
    image: 'https://images.unsplash.com/photo-1601581875039-e899893d520c?q=80&w=1200&auto=format&fit=crop',
    rating: 4.7,
    reviewsCount: 610,
    basePrice: 50,
    pricingUnit: 'person',
    description: 'Sail aboard a spacious two-deck ethical catamaran into the deep Indian Ocean trenches to watch majestic Blue Whales, Fin Whales, and spinner dolphins.',
    tags: ['Ocean Safari', 'Whale Watching', 'Catamaran', 'Breakfast Included'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Mirissa+Whale+Watching+Harbour',
    features: ['Upper Viewing Deck', 'Marine Biologist Onboard', 'Light Breakfast & Fresh Fruits', 'Life Jackets'],
    timeSlots: ['06:15 (Sunrise Sailing)']
  },
  {
    id: 'b-a-kitulgala-rafting',
    category: 'Adventure',
    name: 'Kitulgala White Water Rafting & Canyoning',
    city: 'Kitulgala',
    image: 'https://images.unsplash.com/photo-1530866495561-507c9faab2ed?q=80&w=1200&auto=format&fit=crop',
    rating: 4.9,
    reviewsCount: 340,
    basePrice: 40,
    pricingUnit: 'person',
    description: 'Tackle the Grade 3+ rapids of the Kelani River (filming site of The Bridge on the River Kwai) with certified whitewater instructors and cliff jumps.',
    tags: ['High Adrenaline', 'Whitewater', 'Jungle River', 'Full Safety Gear'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Kitulgala+White+Water+Rafting',
    features: ['5 Major Rapids', 'Natural Rock Waterfalls', 'Lifejackets & Helmets', 'Shower Facilities'],
    timeSlots: ['09:00 (Morning Splash)', '13:30 (Afternoon Rush)']
  },

  // --- SHOWS ---
  {
    id: 'b-s-kandyan-dance',
    category: 'Show',
    name: 'Kandyan Royal Cultural Dance & Fire Show',
    city: 'Kandy',
    image: 'https://images.unsplash.com/photo-1582562787388-5c3d5f7d893c?q=80&w=1200&auto=format&fit=crop',
    rating: 4.8,
    reviewsCount: 540,
    basePrice: 18,
    pricingUnit: 'person',
    description: 'An electrifying celebration of ancient Kandyan folklore featuring acrobatic leaps, demon masks, ritual drumming, and thrilling fire-walking.',
    tags: ['Culture', 'Fire Walking', 'Traditional Drums', 'Family Friendly'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Kandy+Lake+Club+Cultural+Dance',
    features: ['Reserved Hall Seats', 'English Program Guide', 'Photo Opportunity with Dancers'],
    timeSlots: ['17:00 (Daily Evening Show)']
  },

  // --- DRIVERS & TRANSPORT ---
  {
    id: 'b-t-suv-chauffeur',
    category: 'Transport',
    name: 'Private Luxury SUV & English Chauffeur',
    city: 'Colombo',
    image: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?q=80&w=1200&auto=format&fit=crop',
    rating: 5.0,
    reviewsCount: 680,
    basePrice: 65,
    pricingUnit: 'day',
    description: 'Dedicated air-conditioned luxury SUV (Toyota Prado or Honda Vezel) with a government-licensed, English-speaking driver-guide for your entire route.',
    tags: ['Private Chauffeur', 'AC SUV', 'Fuel Included', 'Airport CMB Pickup'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Bandaranaike+International+Airport+Colombo',
    features: ['Complimentary Bottled Water', 'Toll Charges Included', 'Child Safety Seat Available', 'Flexible Stops'],
    vehicleDetails: { model: 'Toyota Prado / Vezel SUV', capacity: 4, ac: true }
  },
  {
    id: 'b-t-scenic-train',
    category: 'Transport',
    name: 'Kandy to Ella 1st Class Scenic Train Reserved Seats',
    city: 'Kandy',
    image: 'https://images.unsplash.com/photo-1544043274-419129f21417?q=80&w=1200&auto=format&fit=crop',
    rating: 4.9,
    reviewsCount: 820,
    basePrice: 20,
    pricingUnit: 'person',
    description: 'Guaranteed reserved first-class observation car seats on the most scenic train journey in the world through misty tea estates and waterfalls.',
    tags: ['Scenic Train', 'First Class', 'Tea Country', 'Reserved Seats'],
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=Kandy+Railway+Station',
    features: ['Large Picture Windows', 'Station Luggage Portering', 'Electronic Voucher Ticket'],
    timeSlots: ['08:45 (Morning Express Train)', '11:10 (Afternoon Scenic Train)']
  }
];

export const TRAVEL_AGENCIES_DATABASE: TravelAgency[] = [
  {
    id: 'agency-lanka-vacation',
    slug: 'lanka-vacation',
    name: 'LANKA VACATION',
    tagline: 'Luxury Heritage, Cultural Triangle & Scenic Hill Country Journeys',
    sltdaLicenseNumber: 'SLTDA/TA/2026/0118',
    cityDistrict: 'Colombo & Kandy',
    logo: 'https://images.unsplash.com/photo-1586166281357-21ab9e4bf9d4?q=80&w=200&auto=format&fit=crop',
    bannerImage: 'https://images.unsplash.com/photo-1586189834743-81e714c5e89a?q=80&w=1400&auto=format&fit=crop',
    description: 'For over 18 years, Lanka Vacation has curated bespoke high-end journeys through Sri Lanka\'s royal kingdoms, sacred relics, and lush Ceylon tea hills. With a fleet of luxury Mercedes and Prado vehicles and government-licensed national tourist guides, we deliver impeccable heritage travel.',
    specialties: ['Royal Heritage & UNESCO Fortresses', 'Boutique Hill Country Estates', 'Private Chauffeur Tours', 'Curated Culinary Masterclasses'],
    languages: ['English', 'German', 'French', 'Japanese'],
    rating: 4.9,
    reviewsCount: 520,
    contactEmail: 'inquiries@lankavacation.lk',
    contactPhone: '+94 11 289 4400',
    features: ['24/7 Concierge Desk', 'SLTDA Gold Class License', 'Guaranteed 5-Star Stays', 'Exclusive Temple Access'],
    packages: [
      {
        id: 'lv-pkg-1',
        title: 'Grand Kingdoms & Highland Serenity',
        durationNights: 8,
        destinations: ['Colombo', 'Sigiriya', 'Kandy', 'Ella', 'Galle'],
        priceUsd: 1450,
        coverImage: 'https://images.unsplash.com/photo-1586166281357-21ab9e4bf9d4?q=80&w=1000&auto=format&fit=crop',
        highlights: [
          'VIP guided climb of Sigiriya Lion Rock at sunrise',
          'Temple of the Tooth private evening ceremony blessings',
          'First-class scenic hill country rail journey to Ella',
          'Luxury private stay inside the Galle Dutch Fort'
        ],
        inclusions: ['All 5-Star Boutique Hotels', 'Private Chauffeur SUV & Fuel', 'All Heritage Site Entrance Fees', 'Daily Breakfast & 4 Curated Dinners'],
        exclusions: ['International Flights', 'Travel Insurance', 'Personal Shopping'],
        dayByDay: [
          {
            day: 1,
            title: 'Welcome to the Island of Pearls',
            city: 'Colombo',
            description: 'VIP airport CMB welcome, luxury private transfer to Cinnamon Grand Colombo, evening sunset cocktail at Galle Face.',
            image: 'https://images.unsplash.com/photo-1588603432300-6d376b1db7e1?q=80&w=800&auto=format&fit=crop',
            activities: ['CMB Airport Welcome', 'Colombo Sunset Cocktail', 'Rest & Acclimatization']
          },
          {
            day: 2,
            title: 'Journey to the Ancient Rock Citadel',
            city: 'Sigiriya',
            description: 'Scenic drive to Sigiriya via Dambulla Golden Cave Temple. Check-in to Heritance Kandalama.',
            image: 'https://images.unsplash.com/photo-1586166281357-21ab9e4bf9d4?q=80&w=800&auto=format&fit=crop',
            activities: ['Dambulla Cave Monasteries', 'Check-in Heritance Kandalama', 'Lakeside Wildlife Stroll']
          },
          {
            day: 3,
            title: 'Lion Rock Fortress & Wild Elephants',
            city: 'Sigiriya',
            description: 'Early morning ascent of King Kasyapa’s sky citadel. Afternoon private jeep safari in Minneriya.',
            image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?q=80&w=800&auto=format&fit=crop',
            activities: ['Sigiriya Lion Rock Ascent', 'Traditional Organic Village Lunch', 'Minneriya Wild Elephant Safari']
          },
          {
            day: 4,
            title: 'Ascent to the Sacred Royal Capital',
            city: 'Kandy',
            description: 'Drive through spice hills to Kandy. Visit the Royal Botanic Gardens and attend the Sacred Tooth Relic evening puja.',
            image: 'https://images.unsplash.com/photo-1586189834743-81e714c5e89a?q=80&w=800&auto=format&fit=crop',
            activities: ['Spice Garden Tour', 'Peradeniya Royal Botanic Gardens', 'Temple of Tooth Ceremony']
          },
          {
            day: 5,
            title: 'World-Famous Ceylon Tea Route to Ella',
            city: 'Ella',
            description: 'Board the 1st Class observation train winding through mist-covered tea slopes and cascading falls.',
            image: 'https://images.unsplash.com/photo-1544043274-419129f21417?q=80&w=800&auto=format&fit=crop',
            activities: ['Scenic Mountain Train Journey', 'Check-in 98 Acres Resort', 'Sunset over Ella Gap']
          },
          {
            day: 6,
            title: 'Nine Arches Viaduct & Little Adam\'s Peak',
            city: 'Ella',
            description: 'Morning trek to the Nine Arches stone viaduct as the train rumbles past, followed by sunset hike.',
            image: 'https://images.unsplash.com/photo-1582562787388-5c3d5f7d893c?q=80&w=800&auto=format&fit=crop',
            activities: ['Demodara Viaduct Walk', 'Halpewatte Tea Factory Tasting', 'Little Adam\'s Peak Sunset Hike']
          },
          {
            day: 7,
            title: 'Descent to the Colonial Ramparts of Galle',
            city: 'Galle',
            description: 'Scenic coastal drive to Galle. Stroll the UNESCO Fort ramparts and check-in to Amangalla.',
            image: 'https://images.unsplash.com/photo-1590581390576-66eb1a21cf31?q=80&w=800&auto=format&fit=crop',
            activities: ['Galle Fort Ramparts Walk', 'Lighthouse Sunset Photos', 'Dinner at The Fort Printers']
          },
          {
            day: 8,
            title: 'Southern Coastline & Departure Transfer',
            city: 'Colombo',
            description: 'Relaxed coastal breakfast, turtle sanctuary visit, and private highway chauffeur transfer directly to CMB Airport.',
            image: 'https://images.unsplash.com/photo-1542314831-c6a4d14b83b3?q=80&w=800&auto=format&fit=crop',
            activities: ['Sea Turtle Conservation Sanctuary', 'Southern Highway Transfer', 'Airport CMB Departure']
          }
        ]
      }
    ]
  },
  {
    id: 'agency-amja-travels',
    slug: 'amja-travels',
    name: 'AMJA TRAVELS',
    tagline: 'High-Octane Adventure, Wildlife Safaris & Coastal Expeditions',
    sltdaLicenseNumber: 'SLTDA/TA/2026/0492',
    cityDistrict: 'Yala, Mirissa & Galle',
    logo: 'https://images.unsplash.com/photo-1612862862126-865765df2dad?q=80&w=200&auto=format&fit=crop',
    bannerImage: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?q=80&w=1400&auto=format&fit=crop',
    description: 'Specializing in wild encounters and thrill-seeking itineraries, AMJA Travels leads exhilarating leopard tracking in Yala, offshore catamaran whale expeditions, whitewater river runs, and pristine south-coast surf safaris.',
    specialties: ['Leopard & Sloth Bear Tracking', 'Deep-Sea Whale Watching', 'River Rafting & Jungle Canyoning', 'Private 4x4 Safari Expeditions'],
    languages: ['English', 'Arabic', 'Russian', 'Hindi'],
    rating: 4.8,
    reviewsCount: 460,
    contactEmail: 'safari@amjatravels.lk',
    contactPhone: '+94 91 223 8810',
    features: ['Custom 4x4 Heavy Duty Jeeps', 'Senior Wildlife Trackers', 'All Permits Pre-Booked', 'Surfing & Rafting Gear'],
    packages: [
      {
        id: 'amja-pkg-1',
        title: 'Wild Sri Lanka: Leopards, Giants & Surf',
        durationNights: 7,
        destinations: ['Colombo', 'Kitulgala', 'Yala', 'Mirissa', 'Galle'],
        priceUsd: 1180,
        coverImage: 'https://images.unsplash.com/photo-1612862862126-865765df2dad?q=80&w=1000&auto=format&fit=crop',
        highlights: [
          'Grade 3+ Kelani River Whitewater Rafting',
          'Two private 4x4 Leopard Safaris in Yala Block 1',
          'Ocean Catamaran Blue Whale cruise in Mirissa',
          'Weligama Bay beginner/intermediate surf session'
        ],
        inclusions: ['4-Star Adventure Lodges & Beach Resorts', 'Private 4x4 Safari Jeeps', 'Whitewater Gear & Certified Guides', 'All Park Entrance Tickets'],
        exclusions: ['International Airfare', 'Gratuities', 'Alcoholic Beverages'],
        dayByDay: [
          {
            day: 1,
            title: 'Arrival & Jungle River Transfer',
            city: 'Colombo',
            description: 'Airport CMB greeting and scenic transit directly into the rainforests of Kitulgala.',
            image: 'https://images.unsplash.com/photo-1530866495561-507c9faab2ed?q=80&w=800&auto=format&fit=crop',
            activities: ['Airport Meet & Greet', 'Kitulgala Rainforest Transit', 'Evening Jungle Bonfire']
          },
          {
            day: 2,
            title: 'Whitewater Rafting & Canyoning Rush',
            city: 'Kitulgala',
            description: 'Tackle the 5 major rapids of Kelani River, cliff jumps, and stream sliding.',
            image: 'https://images.unsplash.com/photo-1530866495561-507c9faab2ed?q=80&w=800&auto=format&fit=crop',
            activities: ['Whitewater Rafting Expedition', 'Waterfall Canyoning', 'Traditional Rice & Curry Lunch']
          },
          {
            day: 3,
            title: 'Drive to the Kingdom of the Leopard',
            city: 'Yala',
            description: 'Transit through the southern wilderness to Yala. Afternoon safari in Block 1 for big cats.',
            image: 'https://images.unsplash.com/photo-1516426122078-c23e76319801?q=80&w=800&auto=format&fit=crop',
            activities: ['Scenic Southern Drive', 'Check-in Jetwing Yala', 'Dusk Leopard Safari']
          },
          {
            day: 4,
            title: 'Dawn Safari & Elephant Corridor',
            city: 'Yala',
            description: '05:30 sunrise safari tracking sloth bears and crocodile lagoons. Afternoon relaxation by the Indian Ocean.',
            image: 'https://images.unsplash.com/photo-1612862862126-865765df2dad?q=80&w=800&auto=format&fit=crop',
            activities: ['Dawn Wildlife Tracking', 'Sand Dune Sunset Walk', 'Beachside BBQ']
          },
          {
            day: 5,
            title: 'Coastal Transfer & Ocean Whales',
            city: 'Mirissa',
            description: 'Transfer along the southern coast to Mirissa. Evening sunset at Coconut Tree Hill.',
            image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=800&auto=format&fit=crop',
            activities: ['Coastal Transit', 'Coconut Tree Hill', 'Mirissa Beach Seafood Night']
          },
          {
            day: 6,
            title: 'Blue Whale Cruise & Weligama Surf',
            city: 'Mirissa',
            description: 'Early morning catamaran into the deep trenches for blue whales. Afternoon surfing in Weligama Bay.',
            image: 'https://images.unsplash.com/photo-1601581875039-e899893d520c?q=80&w=800&auto=format&fit=crop',
            activities: ['Blue Whale Watching Cruise', 'Surfing Lesson in Weligama', 'Sunset Cocktails']
          },
          {
            day: 7,
            title: 'Galle Fort Walk & Airport Departure',
            city: 'Galle',
            description: 'Explore the historic Portuguese and Dutch ramparts in Galle Fort before private highway transit to CMB Airport.',
            image: 'https://images.unsplash.com/photo-1590581390576-66eb1a21cf31?q=80&w=800&auto=format&fit=crop',
            activities: ['Galle Fort Ramparts Exploration', 'Souvenir Shopping', 'Highway Transit to Airport CMB']
          }
        ]
      }
    ]
  },
  {
    id: 'agency-al-musafir',
    slug: 'al-musafir-travels',
    name: 'AL MUSAFIR TRAVELS',
    tagline: 'Tailored Family Holidays, Halal Dining & Serene Highland Escapes',
    sltdaLicenseNumber: 'SLTDA/TA/2026/0833',
    cityDistrict: 'Colombo, Kandy & Nuwara Eliya',
    logo: 'https://images.unsplash.com/photo-1588666970311-8e60e208a765?q=80&w=200&auto=format&fit=crop',
    bannerImage: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?q=80&w=1400&auto=format&fit=crop',
    description: 'Renowned for warm, family-centered hospitality, Al Musafir Travels curates private journeys featuring spacious family villas, 100% Halal-certified dining, kid-friendly activities, and tranquil hill retreats across Kandy, Nuwara Eliya, and Bentota.',
    specialties: ['Family-Friendly Itineraries', '100% Halal-Certified Dining', 'Private Villa Stays', 'Relaxed, Child-Safe Pace'],
    languages: ['English', 'Arabic', 'Urdu', 'Malay'],
    rating: 4.9,
    reviewsCount: 380,
    contactEmail: 'contact@almusafirtravels.lk',
    contactPhone: '+94 11 255 1200',
    features: ['Halal Dining Certified', 'Spacious AC Family Vans', 'Prayer Facility Stops', 'Dedicated Family Coordinator'],
    packages: [
      {
        id: 'al-pkg-1',
        title: 'Ceylon Highland Serenity & Family Coast',
        durationNights: 7,
        destinations: ['Colombo', 'Kandy', 'Nuwara Eliya', 'Galle'],
        priceUsd: 1250,
        coverImage: 'https://images.unsplash.com/photo-1588666970311-8e60e208a765?q=80&w=1000&auto=format&fit=crop',
        highlights: [
          'Stay in private luxury family villas with private pools',
          'Pinnawala Elephant Orphanage & river bathing',
          'Nuwara Eliya strawberry picking & Gregory Lake speedboats',
          '100% verified Halal dining and prayer-friendly transit stops'
        ],
        inclusions: ['Luxury Family Stays (Connecting Rooms/Villas)', 'Dedicated 7-Seater AC Luxury Van & Chauffeur', 'All Halal Breakfasts & Selected Dinners', 'All Entrance & Boating Tickets'],
        exclusions: ['Airfare', 'Personal Expenses'],
        dayByDay: [
          {
            day: 1,
            title: 'Welcome to Colombo',
            city: 'Colombo',
            description: 'Warm airport welcome with cold towels, transfer to Cinnamon Grand, family stroll at Galle Face Green.',
            image: 'https://images.unsplash.com/photo-1588603432300-6d376b1db7e1?q=80&w=800&auto=format&fit=crop',
            activities: ['Airport Meet & Chauffeur Pickup', 'Hotel Check-in', 'Galle Face Green Promenade']
          },
          {
            day: 2,
            title: 'Pinnawala Elephants & Kandy Hills',
            city: 'Kandy',
            description: 'Visit Pinnawala where baby elephants bathe in the Ma Oya river. Check-in to Earl\'s Regency Kandy.',
            image: 'https://images.unsplash.com/photo-1586189834743-81e714c5e89a?q=80&w=800&auto=format&fit=crop',
            activities: ['Elephant River Bathing', 'Spice Garden Tour', 'Kandy Lake Walk']
          },
          {
            day: 3,
            title: 'Botanical Gardens & Cultural Wonders',
            city: 'Kandy',
            description: 'Explore the expansive lawns of Peradeniya Royal Botanic Gardens and the gem museum.',
            image: 'https://images.unsplash.com/photo-1586189834743-81e714c5e89a?q=80&w=800&auto=format&fit=crop',
            activities: ['Royal Botanic Gardens', 'Gem Museum Demonstration', 'Cultural Dance Performance']
          },
          {
            day: 4,
            title: 'Tea Mountains & Nuwara Eliya "Little England"',
            city: 'Nuwara Eliya',
            description: 'Ascend through cascading waterfalls to Nuwara Eliya. Visit Ramboda Falls and Mackwoods tea estate.',
            image: 'https://images.unsplash.com/photo-1588666970311-8e60e208a765?q=80&w=800&auto=format&fit=crop',
            activities: ['Ramboda Waterfalls', 'Tea Factory Tasting', 'Gregory Lake Boat Rides']
          },
          {
            day: 5,
            title: 'Strawberry Farms & Victoria Park',
            city: 'Nuwara Eliya',
            description: 'Fresh strawberry and cream picking at highland farms, followed by leisurely garden walks.',
            image: 'https://images.unsplash.com/photo-1588666970311-8e60e208a765?q=80&w=800&auto=format&fit=crop',
            activities: ['Strawberry Farm Picking', 'Victoria Park Flower Walk', 'High Tea at The Grand Hotel']
          },
          {
            day: 6,
            title: 'Southern Beach Resort Relaxation',
            city: 'Galle',
            description: 'Descend to the sunny southern coast. Relax by the family pool and private beachfront.',
            image: 'https://images.unsplash.com/photo-1590581390576-66eb1a21cf31?q=80&w=800&auto=format&fit=crop',
            activities: ['Southern Scenic Drive', 'Beachside Resort Relaxation', 'Galle Fort Sunset Stroll']
          },
          {
            day: 7,
            title: 'Sea Turtles & Highway Return to CMB',
            city: 'Colombo',
            description: 'Release baby sea turtles at Mahamodara sanctuary and return via Southern Expressway to CMB Airport.',
            image: 'https://images.unsplash.com/photo-1542314831-c6a4d14b83b3?q=80&w=800&auto=format&fit=crop',
            activities: ['Sea Turtle Conservation', 'Last-Minute Halal Dining & Shopping', 'Airport CMB Farewell']
          }
        ]
      }
    ]
  }
];

// --- EXPERT SYSTEM ITINERARY GENERATOR ---

export function generateExpertItinerary(preferences: TourPreferences): ItineraryDayPlan[] {
  const daysCount = preferences.durationDays || 7;
  const startDateObj = preferences.startDate ? new Date(preferences.startDate) : new Date(Date.now() + 14 * 86400000);
  
  // 1. Determine Sequence of Cities
  let selectedCities: CityData[] = [];

  if (preferences.planningType === 'destination' && preferences.selectedDestinations.length > 0) {
    // User picked specific destinations
    const matched = preferences.selectedDestinations
      .map(name => CITIES_DATABASE.find(c => c.name.toLowerCase() === name.toLowerCase()))
      .filter((c): c is CityData => Boolean(c));

    selectedCities = matched;
  } else {
    // Experience Mode: Pick cities matching user's selected interests
    const userInterests = preferences.interests.length > 0 ? preferences.interests : ['Cultural & Heritage', 'Nature & Scenery'];
    
    // Rank cities by how many interests and places match
    const scoredCities = CITIES_DATABASE.map(city => {
      let score = 0;
      for (const interest of userInterests) {
        if (city.primaryInterests.includes(interest)) score += 3;
        score += city.places.filter(p => p.category.toLowerCase().includes(interest.toLowerCase().split(' ')[0])).length;
      }
      return { city, score };
    });

    scoredCities.sort((a, b) => b.score - a.score);
    const topCities = scoredCities.slice(0, Math.min(maxDestinations(daysCount) + 1, Math.ceil(daysCount / 2))).map(s => s.city);
    
    // Ensure Colombo is present as arrival hub if not already
    if (!topCities.some(c => c.name === 'Colombo')) {
      const colombo = CITIES_DATABASE.find(c => c.name === 'Colombo');
      if (colombo) topCities.unshift(colombo);
    }
    selectedCities = topCities;
  }

  if (selectedCities.length === 0) {
    selectedCities = [
      CITIES_DATABASE[0], // Colombo
      CITIES_DATABASE[1], // Kandy
      CITIES_DATABASE[2], // Sigiriya
      CITIES_DATABASE[3], // Ella
      CITIES_DATABASE[4], // Galle
    ];
  }
  const colombo = CITIES_DATABASE.find((city) => city.name === 'Colombo');
  if (colombo) selectedCities = [colombo, ...selectedCities.filter((city) => city.id !== colombo.id)];
  const toRouteCity = (city: CityData) => ({ id: city.id, name: city.name, lat: city.lat, lng: city.lng });
  if (preferences.planningType === 'destination') {
    const assessment = assessRoute(selectedCities.map(toRouteCity), daysCount);
    if (assessment.errors.length) throw new Error(assessment.errors.join(' '));
  } else {
    const practical: CityData[] = colombo ? [colombo] : [];
    for (const city of selectedCities.filter((item) => item.id !== colombo?.id)) {
      if (assessRoute([...practical, city].map(toRouteCity), daysCount).errors.length === 0) practical.push(city);
    }
    selectedCities = practical;
  }
  const orderedRoute = assessRoute(selectedCities.map(toRouteCity), daysCount);
  selectedCities = orderedRoute.ordered.map((stop) => CITIES_DATABASE.find((city) => city.id === stop.id))
    .filter((city): city is CityData => Boolean(city));
  // The route optimizer can reorder the airport hub. Arrival day always starts in Colombo.
  if (colombo) selectedCities = [colombo, ...selectedCities.filter((city) => city.id !== colombo.id)];

  // 2. Distribute Days across Selected Cities
  const result: ItineraryDayPlan[] = [];
  const flightHour = parseInt(preferences.flightArrivalTime?.split(':')[0] || '10', 10);

  for (let i = 0; i < daysCount; i++) {
    const dayNumber = i + 1;
    const currentDate = new Date(startDateObj.getTime() + i * 86400000);
    const dateFormatted = currentDate.toISOString().split('T')[0];

    // Pick city for this day: spread evenly
    const cityAtDay = (index: number) => index === 0 ? 0 : Math.min(
      Math.floor(index * selectedCities.length / Math.max(1, daysCount - 1)), selectedCities.length - 1);
    const cityIndex = cityAtDay(i);
    const city = selectedCities[cityIndex];
    const prevCity = i > 0 ? selectedCities[cityAtDay(i - 1)] : null;
    const isTransferDay = i > 0 && prevCity?.name !== city.name;

    // Day 1 special logic based on flight arrival
    let dayTitle = `Exploring ${city.name}`;
    let dayDesc = `Immerse in the highlights and cultural atmosphere of ${city.name}.`;
    let transparencyReason = `Selected for your interest in ${preferences.interests[0] || 'Ceylon Discovery'}`;

    if (dayNumber === 1) {
      dayTitle = arrivalDayTitle(preferences.arrivalDayPreference);
      dayDesc = arrivalDayNote(preferences);
      transparencyReason = flightHour >= 15 ? 'Arrival in Colombo after 15:00; confirm timing for selected activities.' : 'Arrival day follows your selected preference.';
    } else if (isTransferDay) {
      dayTitle = `Journey from ${prevCity?.name} to ${city.name}`;
      dayDesc = `Scenic transfer across Sri Lanka's picturesque countryside with stops at key viewpoints and local plantations.`;
      transparencyReason = `Smooth connection between ${prevCity?.name} and ${city.name} to minimize travel fatigue.`;
    }

    result.push({
      dayNumber,
      city: city.name,
      date: dateFormatted,
      title: dayTitle,
      description: dayDesc,
      imageUrl: city.imageUrl,
      transparencyReason,
      personalizationNote: `Tailored for ${preferences.pace} pace (${preferences.activityDensity} density)`,
      isTransferDay,
      driveTimeHours: isTransferDay ? 2.5 : 0,
      places: dayNumber === 1 ? (preferences.arrivalDayPreference === 'visit'
        ? city.places.filter((place) => preferences.arrivalColomboActivities.includes(place.name)) : []) : city.places,
      suggestedActivities: dayNumber === 1 ? (preferences.arrivalDayPreference === 'visit'
        ? preferences.arrivalColomboActivities : []) : city.places.map(p => p.name),
    });
  }

  const finalDay = result.at(-1);
  if (finalDay) {
    if (result.length === 1) {
      finalDay.description += ` ${departureDayNote(preferences)}`;
      finalDay.places = [];
      finalDay.suggestedActivities = preferences.departureDayPreference === 'visit' ? preferences.departureActivities : [];
    } else {
      finalDay.title = departureDayTitle(preferences);
      finalDay.description = departureDayNote(preferences);
      finalDay.places = [];
      finalDay.suggestedActivities = preferences.departureDayPreference === 'visit' ? preferences.departureActivities : [];
    }
  }
  return result;
}

// Helper: sorts cities logically starting from Western/Colombo -> Cultural Triangle/Kandy -> Highlands -> Coast
function orderCitiesGeographically(cities: CityData[]): CityData[] {
  const PREFERRED_LOOP = ['Colombo', 'Sigiriya', 'Kandy', 'Nuwara Eliya', 'Ella', 'Kitulgala', 'Yala', 'Mirissa', 'Galle'];
  return [...cities].sort((a, b) => {
    const idxA = PREFERRED_LOOP.indexOf(a.name);
    const idxB = PREFERRED_LOOP.indexOf(b.name);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });
}
