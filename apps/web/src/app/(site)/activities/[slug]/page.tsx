import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { getActivity, isSlug } from "@/lib/travel";
import { photo } from "@/lib/travelShared";
import { ActivityDetailView } from "@/components/travel/views/ActivityDetailView";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) return {};
  const item = await getActivity(slug).catch(() => null);
  if (!item) return { title: "Activity not found" };
  const description = (item.description[0] ?? item.summary).slice(0, 158);
  return { title: `${item.title} — ${item.destinations.map((d) => d.name).join(", ")}`, description,
    alternates: { canonical: `/activities/${item.slug}` },
    openGraph: { title: item.title, description, images: item.images[0] ? [photo(item.images[0], "lg")] : undefined } };
}

export default function ActivityPage({ params }: Props) {
  return <Suspense fallback={<div className="min-h-screen bg-mist" />}><ActivityView params={params} /></Suspense>;
}

async function ActivityView({ params }: Props) {
  // Always rendered at request time (data comes from the API), then cached for a minute.
  await connection();
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  const item = await getActivity(slug);
  if (!item) notFound();
  return <ActivityDetailView item={item} />;
}
