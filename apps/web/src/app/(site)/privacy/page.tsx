import type { Metadata } from "next";
import { Cookie, Database, Handshake, Hourglass, MousePointerClick, ShieldCheck, UserCheck } from "lucide-react";
import { PageIntro } from "@/components/site/PageIntro";
import { LegalPage, type LegalSection } from "@/components/site/LegalPage";
import { ContactEmail } from "@/components/site/ContactEmail";
import { T, TRich } from "@/lib/i18n";

export const metadata: Metadata = { title: "Privacy" };

// Draft wording — to be reviewed by the owner (and a legal adviser) before launch.
const SECTIONS: LegalSection[] = [
  { id: "collect", icon: <Database />, title: "priv.collect.t", short: "priv.collect.s",
    body: <><p><TRich k="priv.collect.1" /></p><p><TRich k="priv.collect.2" /></p></> },
  { id: "use", icon: <UserCheck />, title: "priv.use.t", short: "priv.use.s",
    body: <ul><li><TRich k="priv.use.1" /></li><li><TRich k="priv.use.2" /></li><li><TRich k="priv.use.3" /></li></ul> },
  { id: "partners", icon: <Handshake />, title: "priv.partners.t", short: "priv.partners.s",
    body: <><p><TRich k="priv.partners.1" /></p><p><TRich k="priv.partners.2" /></p></> },
  { id: "clicks", icon: <MousePointerClick />, title: "priv.clicks.t", short: "priv.clicks.s",
    body: <p><TRich k="priv.clicks.1" /></p> },
  { id: "storage", icon: <Cookie />, title: "priv.storage.t", short: "priv.storage.s",
    body: <ul><li><TRich k="priv.storage.1" /></li><li><TRich k="priv.storage.2" /></li><li><TRich k="priv.storage.3" /></li></ul> },
  { id: "keep", icon: <Hourglass />, title: "priv.keep.t", short: "priv.keep.s",
    body: <p><TRich k="priv.keep.1" /></p> },
  { id: "rights", icon: <ShieldCheck />, title: "priv.rights.t", short: "priv.rights.s",
    body: <p><TRich k="priv.rights.1" nodes={{ email: <ContactEmail /> }} /></p> },
];

export default function PrivacyPage() {
  return (
    <>
      <PageIntro compact eyebrow={<T k="priv.eyebrow" />} title={<T k="priv.title" />}>
        <T k="priv.intro" />
      </PageIntro>
      <LegalPage sections={SECTIONS} updated="legal.date" />
    </>
  );
}
