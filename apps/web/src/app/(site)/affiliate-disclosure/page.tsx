import type { Metadata } from "next";
import { PageIntro } from "@/components/site/PageIntro";
import { Prose } from "@/components/site/Prose";

export const metadata: Metadata = { title: "Affiliate disclosure" };

export default function AffiliatePage() {
  return (
    <>
      <PageIntro eyebrow="Legal" title="Affiliate disclosure" />
      <Prose updated="December 2026">
        <h2>How we earn</h2>
        <p>Some &quot;Check price&quot; buttons are partner links. If you follow one and book, the partner may pay us a commission. It never changes the price you pay.</p>
        <h2>Who handles your booking</h2>
        <p>Bookings made on a partner site are between you and that partner. The partner takes the payment, issues the confirmation and applies its own terms.</p>
        <h2>How we choose places</h2>
        <p>We pick places for how well they fit your trip — location, reviews, scenery and consistency. A commission is never the only reason something is shown.</p>
      </Prose>
    </>
  );
}
