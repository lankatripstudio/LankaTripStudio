import { NextResponse, type NextRequest } from "next/server";
import { travelGuides } from "@/lib/travelGuides";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname.replace(/\/$/, "");
  // Resolve unknown slugs before the guide route starts streaming.
  if (!travelGuides.some((guide) => pathname === `/guides/${guide.slug}`)) {
    return NextResponse.rewrite(new URL("/404", request.url), { status: 404 });
  }
}

export const config = { matcher: "/guides/:slug" };
