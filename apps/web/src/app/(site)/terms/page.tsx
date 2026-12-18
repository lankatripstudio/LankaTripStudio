import type { Metadata } from "next";
import { BadgeDollarSign, Copyright, Handshake, Map, RefreshCw, Scale, UserRound } from "lucide-react";
import { PageIntro } from "@/components/site/PageIntro";
import { LegalPage, type LegalSection } from "@/components/site/LegalPage";
import { ContactEmail } from "@/components/site/ContactEmail";

export const metadata: Metadata = { title: "Terms" };

// Draft wording — to be reviewed by the owner (and a legal adviser) before launch.
const SECTIONS: LegalSection[] = [
  { id: "service", icon: <Map />, title: "What we offer", short: "A free planner and hand-picked places to visit, stay and do.",
    body: <p>Lanka Trip Studio helps you plan a trip to Sri Lanka: it suggests places, the order to visit them and how long to stay, and shows hotels and experiences you can book with our partners. Using the planner is free.</p> },
  { id: "guidance", icon: <Scale />, title: "Planning, not a guarantee", short: "Routes and drive times are guidance — please check before you travel.",
    body: <p>Routes, drive times and suggestions are planning guidance based on real distances. Opening times, road conditions, prices and availability can change, so please confirm the details that matter to you before you travel.</p> },
  { id: "bookings", icon: <Handshake />, title: "Bookings with partners", short: "Your booking is with the partner, under their rules.",
    body: <>
      <p>When you click a booking button you go to the partner&apos;s own website (for example Booking.com, Agoda or GetYourGuide). Your booking, payment, changes, cancellation and refunds are between you and that partner, under their terms.</p>
      <p>We may earn a small commission from the partner when you book. This never changes the price you pay.</p>
    </> },
  { id: "prices", icon: <BadgeDollarSign />, title: "Prices & scores", short: "The partner's page always has the final price.",
    body: <p>Prices, guest scores and review counts shown on our pages are taken from partner pages at the time we checked them and may have changed since. The price on the partner&apos;s page at the moment you book is the one that counts.</p> },
  { id: "account", icon: <UserRound />, title: "Your account", short: "Keep your sign-in details private.",
    body: <p>You are responsible for activity on your account. Please keep your password private and tell us straight away if you think someone else has used it.</p> },
  { id: "content", icon: <Copyright />, title: "Our content", short: "Please don't copy our text, photos or plans for commercial use.",
    body: <p>Text, photos, illustrations and plans on this site belong to Lanka Trip Studio or are used with permission and credited. You may share your own trip plans freely.</p> },
  { id: "changes", icon: <RefreshCw />, title: "Changes & contact", short: "If these terms change, we update the date at the top.",
    body: <p>We may update these terms as the service grows; the date at the top shows the latest version. Questions? Write to <ContactEmail />.</p> },
];

export default function TermsPage() {
  return (
    <>
      <PageIntro compact eyebrow="The small print" title="Terms of use, made simple">
        How the planner and our booking partners work, in clear language — each section starts with a one-line summary.
      </PageIntro>
      <LegalPage sections={SECTIONS} updated="December 2026" />
    </>
  );
}
