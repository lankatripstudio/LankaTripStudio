import { NextResponse, type NextRequest } from "next/server";
import { travelGuides } from "@/lib/travelGuides";
import { destinations, activities } from "@/lib/discoveryContent";
import { packageIdeas } from "@/lib/packageIdeas";
import { editorialArticles } from "@/lib/editorialArticles";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname.replace(/\/$/, "");
  // Resolve unknown slugs before the guide route starts streaming.
  const knownPaths = [
    ...travelGuides.map((guide) => `/guides/${guide.slug}`),
    ...destinations.map((guide) => `/destinations/${guide.slug}`),
    ...activities.map((guide) => `/activities/${guide.slug}`),
    ...packageIdeas.map((guide) => `/packages/${guide.slug}`),
    ...editorialArticles.map((guide) => `/travel-guide/${guide.slug}`),
  ];
  if (!knownPaths.includes(pathname)) {
    return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
  }
}

export const config = { matcher: ["/guides/:slug", "/destinations/:slug", "/activities/:slug", "/packages/:slug", "/travel-guide/:slug"] };
