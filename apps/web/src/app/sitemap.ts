import type { MetadataRoute } from "next";
import { policiesReviewed, SITE_URL } from "@/lib/publicSite";
import { travelGuides } from "@/lib/travelGuides";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["/", "/explore", "/agencies", "/plan", "/guides"];
  if (policiesReviewed) paths.push("/privacy", "/terms", "/refunds");
  return [
    ...paths.map((path) => ({ url: new URL(path, SITE_URL).href })),
    ...travelGuides.map((guide) => ({ url: `${SITE_URL}/guides/${guide.slug}`, lastModified: guide.updated })),
  ];
}
