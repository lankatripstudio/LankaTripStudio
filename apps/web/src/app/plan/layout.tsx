import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Plan a Sri Lanka itinerary | Lanka Trip Studio",
  description: "Build a Sri Lanka itinerary from your travel dates, interests and preferred destinations.",
  alternates: { canonical: "/plan" },
};

export default function PlanLayout({ children }: { children: ReactNode }) {
  return children;
}
