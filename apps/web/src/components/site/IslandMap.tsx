"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/Feedback";
import type { MapPoint } from "@/components/site/IslandMapInner";

export type { MapPoint };

/** Leaflet only runs in the browser, so the map is loaded on the client. */
const Inner = dynamic(() => import("@/components/site/IslandMapInner").then((module) => module.IslandMapInner), {
  ssr: false,
  loading: () => <Skeleton className="size-full min-h-80" />,
});

export function IslandMap(props: { points: MapPoint[]; className?: string; focus?: "island" | "points" }) {
  return <Inner {...props} />;
}
