import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Explore Sri Lanka stays and experiences | Lanka Trip Studio",
  description: "Find accommodation and experiences in Sri Lanka by destination and category.",
  alternates: { canonical: "/explore" },
};

export default function ExploreLayout({ children }: { children: ReactNode }) {
  return children;
}
