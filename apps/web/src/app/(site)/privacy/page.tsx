import type { Metadata } from "next";
import { PageIntro } from "@/components/site/PageIntro";
import { Prose } from "@/components/site/Prose";
import { CONTACT } from "@/lib/site";

export const metadata: Metadata = { title: "Privacy" };

// Draft wording — to be reviewed by the owner (and a legal adviser) before launch.
export default function PrivacyPage() {
  return (
    <>
      <PageIntro eyebrow="Legal" title="Privacy" />
      <Prose updated="December 2026">
        <h2>What we collect</h2>
        <p>When you plan or enquire, we keep the details you give us: your name, contact details, travel dates, interests and the itinerary you build. If you create an account we also keep your email and a securely hashed password.</p>
        <h2>How we use it</h2>
        <ul>
          <li>To build and save your trip plans.</li>
          <li>To reply to your enquiries, or pass them to the agency you chose.</li>
          <li>To understand which pages and partner links are useful, using anonymous click records with no personal data.</li>
        </ul>
        <h2>Partners</h2>
        <p>If you follow a link to a partner such as a hotel booking site, that partner handles your booking and payment under its own privacy policy.</p>
        <h2>Your choices</h2>
        <p>You can ask us to show, correct or delete your data at any time by writing to <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.</p>
      </Prose>
    </>
  );
}
