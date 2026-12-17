import { Suspense } from "react";
import { DiscoveryDirectory } from "@/components/DiscoveryDirectory";
export const metadata = {
  title: "Things to do in Sri Lanka | Lanka Trip Studio",
  description:
    "Find wildlife, culture, outdoor, food and wellness experiences with practical planning notes.",
  alternates: { canonical: "/activities" },
};
export default function Page() {
  return (
    <main className="lts-container">
      <p className="lts-eyebrow">Make room for a little discovery</p>
      <h1 className="lts-title">Days worth planning around.</h1>
      <p className="lts-intro">
        Ideas for your itinerary, with the practical details to ask about before
        arranging an experience. Availability and providers are confirmed
        separately.
      </p>
      <Suspense fallback={<p>Loading options...</p>}>
        <DiscoveryDirectory kind="activities" />
      </Suspense>
    </main>
  );
}
