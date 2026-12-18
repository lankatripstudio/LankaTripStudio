import type { Metadata } from "next";
import { Cookie, Database, Handshake, Hourglass, MousePointerClick, ShieldCheck, UserCheck } from "lucide-react";
import { PageIntro } from "@/components/site/PageIntro";
import { LegalPage, type LegalSection } from "@/components/site/LegalPage";
import { ContactEmail } from "@/components/site/ContactEmail";

export const metadata: Metadata = { title: "Privacy" };

// Draft wording — to be reviewed by the owner (and a legal adviser) before launch.
const SECTIONS: LegalSection[] = [
  { id: "collect", icon: <Database />, title: "What we collect", short: "Only what you give us to plan, save or ask about a trip.",
    body: <>
      <p>When you use the planner, save a trip or send us a message, we keep the details you enter: your name, email, country, travel dates, the number of travellers, your interests and the route you build.</p>
      <p>If you create an account we also keep your email and a securely hashed password. We never see or store your password itself.</p>
    </> },
  { id: "use", icon: <UserCheck />, title: "How we use it", short: "To build your route, keep it safe for you and answer your questions.",
    body: <ul>
      <li>To build, save and show your trip plans.</li>
      <li>To reply to messages you send us.</li>
      <li>To keep the website secure and working well.</li>
    </ul> },
  { id: "partners", icon: <Handshake />, title: "Booking partners", short: "When you book, you book directly with the partner under their privacy policy.",
    body: <>
      <p>Hotels and activities are booked on our partners&apos; own websites, such as Booking.com, Agoda and GetYourGuide. They handle your booking and payment, and their own privacy policies apply.</p>
      <p>We never send your name, email or trip details to a partner when you click a booking button.</p>
    </> },
  { id: "clicks", icon: <MousePointerClick />, title: "Booking-button clicks", short: "We count clicks to see which places are useful — with no personal data.",
    body: <p>When you click a booking button we record which item was clicked, which partner it went to and when. This record contains <strong>no name, email or IP address</strong>. Our partner network (CJ) may set its own cookie on the partner&apos;s site so the partner knows the visit came from us.</p> },
  { id: "storage", icon: <Cookie />, title: "Cookies & storage", short: "Your browser remembers a few small things so the site works smoothly.",
    body: <ul>
      <li><strong>Your plan in progress</strong>, so you don&apos;t lose answers if you refresh.</li>
      <li><strong>Your language</strong> choice.</li>
      <li><strong>Your sign-in</strong>, if you have an account.</li>
    </ul> },
  { id: "keep", icon: <Hourglass />, title: "How long we keep it", short: "Saved trips stay until you ask us to delete them.",
    body: <p>Saved trips and messages are kept until you ask us to delete them, or for up to two years after your last visit. Anonymous click records are kept for reporting.</p> },
  { id: "rights", icon: <ShieldCheck />, title: "Your choices", short: "See, correct or delete your data at any time — just email us.",
    body: <p>You can ask us to show, correct or delete your data at any time by writing to <ContactEmail />. We do not sell your data, ever.</p> },
];

export default function PrivacyPage() {
  return (
    <>
      <PageIntro compact eyebrow="Your data" title="Privacy, in plain words">
        What we keep, why we keep it, and how you stay in control — each section starts with a one-line summary.
      </PageIntro>
      <LegalPage sections={SECTIONS} updated="December 2026" />
    </>
  );
}
