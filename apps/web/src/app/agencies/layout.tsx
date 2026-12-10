import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Sri Lanka travel agencies | Lanka Trip Studio",
  description: "Browse published Sri Lanka travel agencies and send an itinerary inquiry.",
  alternates: { canonical: "/agencies" },
};

export default function AgenciesLayout({ children }: { children: ReactNode }) {
  return children;
}
