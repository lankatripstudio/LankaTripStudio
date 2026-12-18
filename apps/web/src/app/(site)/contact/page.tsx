import type { Metadata } from "next";
import { Suspense } from "react";
import { Clock, Mail, MapPin } from "lucide-react";
import { PageIntro } from "@/components/site/PageIntro";
import { ContactForm } from "@/components/pages/ContactForm";
import { Skeleton } from "@/components/ui/Feedback";
import { T } from "@/lib/i18n";
import { ContactEmail, ContactPhoneRow } from "@/components/site/ContactEmail";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <>
      <PageIntro eyebrow="Contact" title="Tell us about your trip">
        Questions, ideas or a half-formed plan — send it over and a real person will reply.
      </PageIntro>
      <div className="container-page grid gap-10 py-12 md:py-16 lg:grid-cols-[1fr_2fr]">
        <aside className="space-y-6">
          {[
            { icon: Mail, title: "Email", body: <ContactEmail className="text-lagoon" /> },
            { icon: Clock, title: "Reply time", body: <T k="contact.reply" /> },
            { icon: MapPin, title: "Based in", body: <T k="contact.address" /> },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-lagoon-soft text-lagoon"><Icon size={19} /></span>
              <div><h2 className="font-sans text-base font-bold">{title}</h2><div className="text-ink-soft">{body}</div></div>
            </div>
          ))}
          <ContactPhoneRow />
        </aside>
        <section className="card p-6 md:p-8">
          <Suspense fallback={<Skeleton className="h-96" />}><ContactForm /></Suspense>
        </section>
      </div>
    </>
  );
}
