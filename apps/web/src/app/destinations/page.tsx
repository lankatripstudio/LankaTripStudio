import { Suspense } from "react";
import { DiscoveryDirectory } from "@/components/DiscoveryDirectory";
export const metadata = {
  title: "Sri Lanka destinations | Lanka Trip Studio",
  description:
    "Compare Sri Lankan cities, ancient sites, hill country and coastal bases to shape a practical route.",
  alternates: { canonical: "/destinations" },
};
export default function Page() {
  return (
    <main className="lts-container">
      <p className="lts-eyebrow">Find your corner of the island</p>
      <h1 className="lts-title">One island. Many ways to explore.</h1>
      <p className="lts-intro">
        Start with the places that interest you, then leave room for the journey
        between them.
      </p>
      <Suspense fallback={<p>Loading options...</p>}>
        <DiscoveryDirectory kind="destinations" />
      </Suspense>
    </main>
  );
}
