export type CategoryType = 
  | 'Hotel' 
  | 'Restaurant' 
  | 'NightClub' 
  | 'Pub' 
  | 'Adventure' 
  | 'Show' 
  | 'Transport';

export type PaceType = 'Relaxed' | 'Moderate' | 'Fast';
export type ActivityDensityType = 'light' | 'balanced' | 'packed';
export type PhysicalIntensityType = 'Easy' | 'Moderate' | 'Hard';
export type MealPlanType = 'Room Only' | 'Bed & Breakfast' | 'Half Board' | 'Full Board' | 'All Inclusive';

export interface CityPlace {
  id: string;
  name: string;
  category: string; // e.g., 'Culture', 'Wildlife', 'Adventure', 'Beach', 'Nature', 'Food'
  description: string;
  durationHours: number;
  highlightTag?: string;
  imageUrl?: string;
}

export interface CityData {
  id: string;
  name: string;
  region: string;
  lat: number;
  lng: number;
  description: string;
  imageUrl: string;
  primaryInterests: string[];
  places: CityPlace[];
}

export interface BusinessListing {
  id: string;
  category: CategoryType;
  name: string;
  city: string;
  image: string;
  gallery?: string[];
  rating: number;
  reviewsCount: number;
  basePrice: number;
  pricingUnit: string; // 'night', 'person', 'table', 'vehicle'
  description: string;
  tags: string[];
  googleMapsUrl: string;
  features?: string[];
  // Category specific details
  roomTypes?: { name: string; priceMultiplier: number; beds: string }[];
  timeSlots?: string[];
  ticketTiers?: { name: string; price: number }[];
  vehicleDetails?: { model: string; capacity: number; ac: boolean };
}

export interface CartAddOnItem {
  id: string;
  listingId: string;
  category: CategoryType;
  title: string;
  city: string;
  dayNumber: number;
  date: string;
  timeSlot?: string;
  price: number;
  quantity: number;
  details: Record<string, unknown>;
  image: string;
}

export interface ItineraryDayPlan {
  dayNumber: number;
  city: string;
  date: string;
  title: string;
  description: string;
  imageUrl: string;
  transparencyReason?: string;
  personalizationNote?: string;
  isTransferDay?: boolean;
  driveTimeHours?: number;
  places: CityPlace[];
  suggestedActivities: string[];
}

export interface TourPreferences {
  planningType: 'destination' | 'experience';
  duration: string; // e.g. '7-10 Days' or '14'
  durationDays: number;
  startDate: string;
  adults: number;
  children: number;
  childrenAges: Array<number | null>;
  tier: 'Budget' | 'Medium' | 'Luxury';
  interests: string[];
  selectedDestinations: string[];
  flightArrivalTime: string; // e.g. '10:00'
  arrivalDayPreference: 'visit' | 'rest' | 'decide_later';
  arrivalColomboActivities: string[];
  departureDayPreference: 'visit' | 'airport_direct' | 'decide_later';
  departureTime: string;
  departureActivities: string[];
  pace: PaceType;
  activityDensity: ActivityDensityType;
  physicalIntensity: PhysicalIntensityType;
  mealPlan: MealPlanType;
  specialRequirements: string;
  user: {
    name: string;
    email: string;
    phone: string;
    country?: string;
  };
}

export interface AgencyPackage {
  id: string;
  title: string;
  durationNights: number;
  destinations: string[];
  priceUsd: number;
  coverImage: string;
  highlights: string[];
  dayByDay: {
    day: number;
    title: string;
    city: string;
    description: string;
    image: string;
    activities: string[];
  }[];
  inclusions: string[];
  exclusions: string[];
}

export interface TravelAgency {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  sltdaLicenseNumber: string;
  cityDistrict: string;
  logo: string;
  bannerImage: string;
  description: string;
  specialties: string[];
  languages: string[];
  rating: number;
  reviewsCount: number;
  contactEmail: string;
  contactPhone: string;
  features: string[];
  packages: AgencyPackage[];
}
