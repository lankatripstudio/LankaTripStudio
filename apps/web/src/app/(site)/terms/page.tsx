import type { Metadata } from "next";
import { BadgeDollarSign, Copyright, Handshake, Map, RefreshCw, Scale, UserRound } from "lucide-react";
import { PageIntro } from "@/components/site/PageIntro";
import { LegalPage, type LegalSection } from "@/components/site/LegalPage";
import { ContactEmail } from "@/components/site/ContactEmail";
import { T, TRich } from "@/lib/i18n";

export const metadata: Metadata = { title: "Terms" };

// Draft wording — to be reviewed by the owner (and a legal adviser) before launch.
const SECTIONS: LegalSection[] = [
  { id: "service", icon: <Map />, title: "terms.service.t", short: "terms.service.s",
    body: <p><TRich k="terms.service.1" /></p> },
  { id: "guidance", icon: <Scale />, title: "terms.guidance.t", short: "terms.guidance.s",
    body: <p><TRich k="terms.guidance.1" /></p> },
  { id: "bookings", icon: <Handshake />, title: "terms.bookings.t", short: "terms.bookings.s",
    body: <><p><TRich k="terms.bookings.1" /></p><p><TRich k="terms.bookings.2" /></p></> },
  { id: "prices", icon: <BadgeDollarSign />, title: "terms.prices.t", short: "terms.prices.s",
    body: <p><TRich k="terms.prices.1" /></p> },
  { id: "account", icon: <UserRound />, title: "terms.account.t", short: "terms.account.s",
    body: <p><TRich k="terms.account.1" /></p> },
  { id: "content", icon: <Copyright />, title: "terms.content.t", short: "terms.content.s",
    body: <p><TRich k="terms.content.1" /></p> },
  { id: "changes", icon: <RefreshCw />, title: "terms.changes.t", short: "terms.changes.s",
    body: <p><TRich k="terms.changes.1" nodes={{ email: <ContactEmail /> }} /></p> },
];

export default function TermsPage() {
  return (
    <>
      <PageIntro compact eyebrow={<T k="terms.eyebrow" />} title={<T k="terms.title" />}>
        <T k="terms.intro" />
      </PageIntro>
      <LegalPage sections={SECTIONS} updated="legal.date" />
    </>
  );
}
