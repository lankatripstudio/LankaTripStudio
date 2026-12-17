import type { MetadataRoute } from "next";
import { policiesReviewed, SITE_URL } from "@/lib/publicSite";
import { travelGuides } from "@/lib/travelGuides";
import { destinations, activities } from "@/lib/discoveryContent";
import { editorialArticles } from "@/lib/editorialArticles";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/explore", "/agencies", "/plan", "/guides", "/destinations", "/activities", "/packages", "/flights", "/travel-guide", "/about", "/mission-vision", "/contact", "/help"];
  if (policiesReviewed) paths.push("/privacy", "/refunds");
  return [
    ...paths.map((path) => ({ url: new URL(path, SITE_URL).href })),
    ...travelGuides.map((guide) => ({ url: `${SITE_URL}/guides/${guide.slug}`, lastModified: guide.updated })),
    ...destinations.map((guide) => ({ url: `${SITE_URL}/destinations/${guide.slug}` })),
    ...activities.map((guide) => ({ url: `${SITE_URL}/activities/${guide.slug}` })),
    ...editorialArticles.map((guide) => ({ url: `${SITE_URL}/travel-guide/${guide.slug}` })),
  ];
}
