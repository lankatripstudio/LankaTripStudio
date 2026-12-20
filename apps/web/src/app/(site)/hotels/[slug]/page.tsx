import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { getHotel, isSlug } from "@/lib/travel";
import { photo, pickedBecause } from "@/lib/travelShared";
import { HotelDetailView } from "@/components/travel/views/HotelDetailView";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) return {};
  const hotel = await getHotel(slug).catch(() => null);
  if (!hotel) return { title: "Stay not found" };
  const where = hotel.destinations.map((d) => d.name).join(", ");
  const description = (pickedBecause(hotel.whySelected) || hotel.description[0] || `${hotel.name} in ${where}, Sri Lanka.`).slice(0, 158);
  return { title: `${hotel.name}, ${where} — compare prices`, description, alternates: { canonical: `/hotels/${hotel.slug}` },
    openGraph: { title: hotel.name, description, images: hotel.images[0] ? [photo(hotel.images[0], "lg")] : undefined } };
}

export default function HotelPage({ params }: Props) {
  return <Suspense fallback={<div className="min-h-screen bg-mist" />}><HotelView params={params} /></Suspense>;
}

async function HotelView({ params }: Props) {
  // Always rendered at request time (data comes from the API), then cached for a minute.
  await connection();
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  const hotel = await getHotel(slug);
  if (!hotel) notFound();
  return <HotelDetailView hotel={hotel} />;
}
