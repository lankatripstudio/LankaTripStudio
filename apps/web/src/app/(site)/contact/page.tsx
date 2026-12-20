import type { Metadata } from "next";
import { Suspense } from "react";
import { Clock, Mail, MapPin } from "lucide-react";
import { PageIntro } from "@/components/site/PageIntro";
import { ContactForm } from "@/components/pages/ContactForm";
import { Skeleton } from "@/components/ui/Feedback";
import { T, type TKey } from "@/lib/i18n";
import { ContactEmail, ContactPhoneRow } from "@/components/site/ContactEmail";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <>
      <PageIntro eyebrow={<T k="contact.eyebrow" />} title={<T k="contact.title" />}>
        <T k="contact.intro" />
      </PageIntro>
      <div className="container-page grid gap-10 py-12 md:py-16 lg:grid-cols-[1fr_2fr]">
        <aside className="space-y-6">
          {[
            { icon: Mail, title: "contact.h.email", body: <ContactEmail className="text-lagoon" /> },
            { icon: Clock, title: "contact.h.reply", body: <T k="contact.reply" /> },
            { icon: MapPin, title: "contact.h.based", body: <T k="contact.address" /> },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-lagoon-soft text-lagoon"><Icon size={19} /></span>
              <div><h2 className="font-sans text-base font-bold"><T k={title as TKey} /></h2><div className="text-ink-soft">{body}</div></div>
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
