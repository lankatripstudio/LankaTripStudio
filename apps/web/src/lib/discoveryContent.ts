// Editorial planning content; these entries do not assert supplier availability.
export const destinations = [
  {
    slug: "colombo",
    name: "Colombo",
    image: "/images/colombo.jpg",
    region: "West",
    sights: [
      "Fort and Pettah markets",
      "Galle Face waterfront",
      "Cinnamon Gardens",
    ],
    overview:
      "Use the city for an unhurried arrival, a food walk and a practical onward connection. Separate sightseeing from your airport transfer so a delayed arrival does not undo the day.",
    transport:
      "Rail or road from your previous base; check the exact station and allow for urban traffic.",
    stay: "One or two nights",
    food: "Hoppers, kottu and rice with vegetable curries",
    tips: "Ask before photographing traders or worshippers. Keep valuables close in busy markets.",
  },
  {
    slug: "kandy",
    name: "Kandy",
    image: "/images/kandy.jpg",
    region: "Central",
    sights: [
      "Temple of the Sacred Tooth Relic",
      "Kandy Lake",
      "Peradeniya gardens",
    ],
    overview:
      "Build your visit around the lake and a cultural stop, leaving time for rest between outings. Hillside accommodation can be peaceful but may involve steep steps and transfers.",
    transport: "Travel by road or rail; check the station on your reservation.",
    stay: "Two nights",
    food: "Rice and curry, local fruit and tea",
    tips: "Dress modestly at religious sites and follow staff instructions about footwear and photography.",
  },
  {
    slug: "sigiriya-and-dambulla",
    name: "Sigiriya and Dambulla",
    image: "/images/sigiriya.jpg",
    region: "Central",
    sights: [
      "Sigiriya rock fortress",
      "Dambulla cave temples",
      "Village landscapes",
    ],
    overview:
      "Combine archaeological landscapes with a quieter countryside stay. Choose one major climb or temple visit per half day rather than treating both as quick stops.",
    transport:
      "Arrange a road transfer from your previous base; confirm pickup and luggage arrangements.",
    stay: "Two or three nights",
    food: "Home-style vegetable curries and fresh fruit",
    tips: "Stairs, exposed sections and heat can be demanding. Carry water and follow the marked visitor route.",
  },
  {
    slug: "nuwara-eliya",
    name: "Nuwara Eliya",
    image: "/images/nuwara_eliya.jpg",
    region: "Highlands",
    sights: ["Tea country", "Town gardens", "Highland scenery"],
    overview:
      "Spend time in the cooler hills and make room for changing weather. Ask tea estates about visitor arrangements before travelling to a working property.",
    transport:
      "Road transfer; for rail journeys confirm the connection between Nanu Oya station and your accommodation.",
    stay: "Two nights",
    food: "Tea and warm Sri Lankan meals",
    tips: "Bring a warm layer and rain protection. Respect working estates and ask before entering planted areas.",
  },
  {
    slug: "ella",
    name: "Ella",
    image: "/images/ella.jpg",
    region: "Highlands",
    sights: [
      "Nine Arch Bridge viewpoints",
      "Little Adam’s Peak",
      "Tea-covered hills",
    ],
    overview:
      "Ella suits travellers who want walking time and a slower morning. Choose a base according to slope and road access, as a short distance on a map can mean a steep walk.",
    transport: "Rail or road; confirm actual service and arrival pickup.",
    stay: "Two or three nights",
    food: "Rice and curry, roti and tea",
    tips: "Stay off railway tracks. Ask locally about trail conditions and avoid exposed walks in storms.",
  },
  {
    slug: "galle-and-unawatuna",
    name: "Galle and Unawatuna",
    image: "/images/galle.jpg",
    region: "South",
    sights: ["Galle Fort streets", "Coastal walks", "Unawatuna beach"],
    overview:
      "Pair a walk through the fort with time by the coast. Keep heritage visits and swimming plans flexible around heat, rain and sea conditions.",
    transport:
      "Coastal road or rail to Galle, followed by local transport where needed.",
    stay: "Two or three nights",
    food: "Fish curry where available, coconut sambol and hoppers",
    tips: "Respect residents inside the fort. Swim only where conditions and local guidance support it.",
  },
  {
    slug: "mirissa",
    name: "Mirissa",
    image: "/images/mirissa.webp",
    region: "South",
    sights: [
      "Beach walks",
      "Coastal viewpoints",
      "Responsible marine excursions",
    ],
    overview:
      "Mirissa can be a relaxed coastal base, with space for a day on land if sea conditions change. Marine wildlife is unpredictable and sightings cannot be promised.",
    transport:
      "Coastal road transfer; confirm a meeting point that is easy to reach with luggage.",
    stay: "Two or three nights",
    food: "Coastal rice and curry and fresh fruit",
    tips: "Choose operators who keep distance from animals. Do not take a boat excursion in unsafe conditions.",
  },
  {
    slug: "yala",
    name: "Yala",
    image: "/images/yala.jpg",
    region: "South",
    sights: ["Guided wildlife drive", "Dry-zone scenery", "Birdwatching"],
    overview:
      "Plan a wildlife visit around a responsible licensed operator and a realistic amount of driving. A safari is time in a living habitat, with no guaranteed animal sightings.",
    transport:
      "Road transfer to the accommodation and the park entrance agreed with your operator.",
    stay: "One or two nights",
    food: "Sri Lankan rice and curry at your accommodation",
    tips: "Keep inside the vehicle where instructed. Never feed wildlife or pressure a guide to crowd animals.",
  },
  {
    slug: "trincomalee",
    name: "Trincomalee",
    image: "/images/trincomalee.jpg",
    region: "East",
    sights: ["Coastal scenery", "Town heritage", "Beach time"],
    overview:
      "Use the east coast for a slower beach stay with time to explore town. Swimming and snorkelling depend on conditions and suitable local advice.",
    transport:
      "Road transfer or a confirmed rail service; plan the final transfer in advance.",
    stay: "Three nights",
    food: "Regional rice dishes, curries and seasonal fruit",
    tips: "Religious places require modest dress. Avoid disturbing marine life or touching coral.",
  },
  {
    slug: "anuradhapura-and-polonnaruwa",
    name: "Anuradhapura and Polonnaruwa",
    image: "/images/sigiriya.jpg",
    region: "North Central",
    sights: [
      "Ancient city landscapes",
      "Sacred sites",
      "Archaeological remains",
    ],
    overview:
      "Give the ancient cities enough space in your itinerary to understand their different settings. Break up outdoor visits with shade and rest rather than rushing between sites.",
    transport:
      "Road transfers between bases and sites; confirm practical distances with your driver.",
    stay: "Two or three nights",
    food: "Local rice and curry and vegetarian meals",
    tips: "These include active sacred places. Cover shoulders and knees, and follow footwear and photography rules.",
  },
  {
    slug: "jaffna",
    name: "Jaffna",
    image: "/images/colombo.jpg",
    region: "North",
    sights: ["Northern food traditions", "Town markets", "Temple architecture"],
    overview:
      "Approach the north with curiosity and time for conversation. Base yourself close to the outings you have actually arranged, and leave room for meals and local walks.",
    transport:
      "Confirm a current rail service or arrange a road transfer with suitable rest stops.",
    stay: "Three nights",
    food: "Ask about regional vegetarian curries and northern specialities",
    tips: "Ask permission at places of worship and before photographing people. Check local access guidance.",
  },
  {
    slug: "arugam-bay",
    name: "Arugam Bay",
    image: "/images/coast.jpg",
    region: "East",
    sights: ["Surfing with instruction", "Beach walks", "Nearby landscapes"],
    overview:
      "Build a beach stay around your experience level rather than a promised surf condition. Lessons, sea state and instructor guidance should determine the day’s plan.",
    transport:
      "Road transfer from the previous base; avoid planning a long transfer and first lesson together.",
    stay: "Three or more nights",
    food: "Coastal curries and simple local breakfasts",
    tips: "Use a qualified instructor, respect other surfers and do not enter water beyond your ability.",
  },
];
export const activities = [
  {
    slug: "yala-safari",
    name: "Yala safari",
    category: "Wildlife",
    region: "South",
    location: "Yala",
    duration: "Half day",
    difficulty: "Low physical effort",
    season: "Confirm park access",
    description:
      "Explore Yala through a yala safari planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "udawalawe-safari",
    name: "Udawalawe safari",
    category: "Wildlife",
    region: "South",
    location: "Udawalawe",
    duration: "Half day",
    difficulty: "Low physical effort",
    season: "Confirm park access",
    description:
      "Explore Udawalawe through a udawalawe safari planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "wilpattu-safari",
    name: "Wilpattu safari",
    category: "Wildlife",
    region: "North",
    location: "Wilpattu",
    duration: "Full day",
    difficulty: "Low physical effort",
    season: "Confirm park access",
    description:
      "Explore Wilpattu through a wilpattu safari planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "minneriya-safari",
    name: "Minneriya safari",
    category: "Wildlife",
    region: "Central",
    location: "Minneriya",
    duration: "Half day",
    difficulty: "Low physical effort",
    season: "Confirm park access",
    description:
      "Explore Minneriya through a minneriya safari planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "marine-wildlife-excursion",
    name: "Marine wildlife excursion",
    category: "Wildlife",
    region: "South",
    location: "Mirissa",
    duration: "Half day",
    difficulty: "Boat travel",
    season: "Sea conditions permitting",
    description:
      "Explore Mirissa through a marine wildlife excursion planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "kitulgala-rafting",
    name: "Kitulgala rafting",
    category: "Adventure",
    region: "Highlands",
    location: "Kitulgala",
    duration: "Half day",
    difficulty: "Active",
    season: "River conditions permitting",
    description:
      "Explore Kitulgala through a rafting session planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "ella-rock-walk",
    name: "Ella Rock walk",
    category: "Adventure",
    region: "Highlands",
    location: "Ella",
    duration: "Half day",
    difficulty: "Demanding",
    season: "Dry conditions preferred",
    description:
      "Explore Ella through an Ella Rock walk planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "surf-lesson",
    name: "Surf lesson",
    category: "Adventure",
    region: "East",
    location: "Arugam Bay",
    duration: "Two hours approximately",
    difficulty: "Ability dependent",
    season: "Sea conditions permitting",
    description:
      "Explore Arugam Bay through a surf lesson planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "introductory-diving",
    name: "Introductory diving",
    category: "Adventure",
    region: "East",
    location: "Trincomalee",
    duration: "Half day",
    difficulty: "Ability dependent",
    season: "Sea conditions permitting",
    description:
      "Explore Trincomalee through an introductory dive planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "sigiriya-heritage-visit",
    name: "Sigiriya heritage visit",
    category: "Culture",
    region: "Central",
    location: "Sigiriya",
    duration: "Half day",
    difficulty: "Many stairs",
    season: "Dry conditions preferred",
    description:
      "Explore Sigiriya through a sigiriya heritage visit planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "dambulla-cave-temples",
    name: "Dambulla cave temples",
    category: "Culture",
    region: "Central",
    location: "Dambulla",
    duration: "Half day",
    difficulty: "Stairs",
    season: "Dry conditions preferred",
    description:
      "Explore Dambulla through a cave temple visit planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "kandy-cultural-walk",
    name: "Kandy cultural walk",
    category: "Culture",
    region: "Central",
    location: "Kandy",
    duration: "Half day",
    difficulty: "Walking",
    season: "Flexible",
    description:
      "Explore Kandy through a kandy cultural walk planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "galle-fort-walk",
    name: "Galle Fort walk",
    category: "Culture",
    region: "South",
    location: "Galle",
    duration: "Half day",
    difficulty: "Walking",
    season: "Flexible",
    description:
      "Explore Galle through a galle fort walk planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "horton-plains-walk",
    name: "Horton Plains walk",
    category: "Nature",
    region: "Highlands",
    location: "Nuwara Eliya",
    duration: "Full day",
    difficulty: "Demanding",
    season: "Dry conditions preferred",
    description:
      "Explore Nuwara Eliya through a horton plains walk planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "rainforest-guided-walk",
    name: "Rainforest guided walk",
    category: "Nature",
    region: "South",
    location: "Sinharaja",
    duration: "Half day",
    difficulty: "Uneven trails",
    season: "Weather dependent",
    description:
      "Explore Sinharaja through a rainforest guided walk planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "sri-lankan-cooking-session",
    name: "Sri Lankan cooking session",
    category: "Food",
    region: "West",
    location: "Colombo",
    duration: "Half day",
    difficulty: "Low physical effort",
    season: "Flexible",
    description:
      "Explore Colombo through a sri lankan cooking session planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "tea-tasting-visit",
    name: "Tea tasting visit",
    category: "Food",
    region: "Highlands",
    location: "Nuwara Eliya",
    duration: "Two hours approximately",
    difficulty: "Low physical effort",
    season: "Flexible",
    description:
      "Explore Nuwara Eliya through a tea tasting visit planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "yoga-session",
    name: "Yoga session",
    category: "Wellness",
    region: "South",
    location: "Galle",
    duration: "One hour approximately",
    difficulty: "Ability dependent",
    season: "Flexible",
    description:
      "Explore Galle through a yoga session planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
  {
    slug: "scenic-rail-journey",
    name: "Scenic rail journey",
    category: "Transport",
    region: "Highlands",
    location: "Ella",
    duration: "Route dependent",
    difficulty: "Low physical effort",
    season: "Service dependent",
    description:
      "Explore Ella through a scenic rail journey planned around your group’s interests and comfort. Ask for current access, an appropriate start time and the exact meeting point before making arrangements.",
    bring:
      "Water, sun protection, comfortable footwear and weather protection. Ask the provider about specialist equipment.",
    safety:
      "Tell the provider about access needs before agreeing to the activity. Follow local guidance, respect wildlife and religious customs, and change plans when conditions are unsuitable. Duration is planning guidance, not a confirmed service.",
  },
];
