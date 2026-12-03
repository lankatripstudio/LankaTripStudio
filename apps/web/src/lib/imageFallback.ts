import type { SyntheticEvent } from "react";

const FALLBACK_IMAGE = "/images/venue-fallback-nature.jpg";

export function businessImageCategory(category: string, tags: readonly string[]): string {
  return category === "Adventure" && tags.length ? tags[0] : category;
}

export function categoryFallbackImage(category?: string): string {
  switch (category) {
    case "Hotel": case "Stay": return "/images/venue-fallback-hotel.jpg";
    case "Restaurant": case "Food and dining": return "/images/venue-fallback-restaurant.jpg";
    case "NightClub": case "Night Club": return "/images/venue-fallback-nightclub.jpg";
    case "Pub": return "/images/venue-fallback-pub.jpg";
    case "Show": case "ShowOrEvent": return "/images/venue-fallback-show.jpg";
    case "Adventure": case "Activity": return "/images/venue-fallback-adventure.jpg";
    case "Beach and water": return "/images/venue-fallback-beach.jpg";
    case "Nature": return "/images/venue-fallback-nature.jpg";
    case "Culture and heritage": return "/images/venue-fallback-heritage.jpg";
    case "Gem and Jewelleries": return "/images/venue-fallback-gem.jpg";
    case "Transport": case "CarRental": case "LocalTransport": return "/images/venue-fallback-transport.jpg";
    default: return FALLBACK_IMAGE;
  }
}

export function handleImageError(event: SyntheticEvent<HTMLImageElement>, category?: string) {
  const image = event.currentTarget;
  const fallback = categoryFallbackImage(category);
  if (image.src === new URL(fallback, image.baseURI).href) {
    image.style.visibility = "hidden";
    return;
  }

  image.src = fallback;
}
