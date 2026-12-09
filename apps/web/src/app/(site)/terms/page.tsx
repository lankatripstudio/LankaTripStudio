import type { Metadata } from "next";
import { PageIntro } from "@/components/site/PageIntro";
import { Prose } from "@/components/site/Prose";

export const metadata: Metadata = { title: "Terms" };

// Draft wording — to be reviewed by the owner (and a legal adviser) before launch.
export default function TermsPage() {
  return (
    <>
      <PageIntro eyebrow="Legal" title="Terms of use" />
      <Prose updated="December 2026">
        <h2>Planning, not a guarantee</h2>
        <p>Routes, drive times and suggestions are planning guidance. Opening times, prices and availability can change, so please confirm them before you travel.</p>
        <h2>Bookings with partners</h2>
        <p>When you book through a partner site or with a travel agency, the booking, payment, cancellation and refund rules are those of that partner or agency.</p>
        <h2>Your account</h2>
        <p>Keep your sign-in details private. You are responsible for activity on your account.</p>
        <h2>Content</h2>
        <p>Text, photos and plans on this site belong to Lanka Trip Studio or are used with permission. Please do not copy them for commercial use.</p>
      </Prose>
    </>
  );
}
