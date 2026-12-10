import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/publicSite";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/partner", "/finance", "/bookings", "/basket", "/history", "/summary"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
