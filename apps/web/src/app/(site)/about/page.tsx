import type { Metadata } from "next";
import { Compass, HeartHandshake, Leaf, Scale } from "lucide-react";
import { PageIntro } from "@/components/site/PageIntro";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/Feedback";

export const metadata: Metadata = { title: "About us" };

const VALUES = [
  { icon: Leaf, title: "Room to breathe", text: "We would rather you see fewer places properly than rush past many. Pace is built into every plan." },
  { icon: Compass, title: "Routes that make sense", text: "Places are chosen and ordered using real distances, so drives stay reasonable and days stay full." },
  { icon: HeartHandshake, title: "Local people, real help", text: "When you want a human, we connect you with Sri Lankan agencies who know the island closely." },
  { icon: Scale, title: "Honest by default", text: "We never invent reviews or prices. If something is a partner link, we say so." },
];

export default function AboutPage() {
  return (
    <>
      <PageIntro eyebrow="About Lanka Trip Studio" title="A calmer way to plan Sri Lanka">
        We started Lanka Trip Studio because planning a trip here should feel like the island itself: warm, unhurried and full of good surprises.
      </PageIntro>
      <section className="container-page grid gap-12 py-16 md:grid-cols-2 md:py-24">
        <SectionHeading eyebrow="What we do" title="Plan around what you love, not a fixed tour" />
        <div className="space-y-4 text-lg text-ink-soft">
          <p>Tell us what draws you — temples, tea hills, leopards, quiet beaches — and how fast you like to travel. Our planner builds a day-by-day route, choosing which places to visit, in what order and for how many days.</p>
          <p>From there you can book stays and experiences yourself, or hand the plan to a local agency to finish the details.</p>
        </div>
      </section>
      <section className="bg-sand-soft py-16 md:py-24">
        <div className="container-page">
          <SectionHeading eyebrow="What we care about" title="Four promises" />
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {VALUES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card p-6">
                <span className="grid size-11 place-items-center rounded-xl bg-lagoon-soft text-lagoon"><Icon size={20} /></span>
                <h3 className="mt-4 text-xl">{title}</h3>
                <p className="mt-2 text-ink-soft">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="container-page py-16 text-center">
        <h2 className="text-3xl">Ready when you are</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/plan" size="lg">Plan my trip</ButtonLink>
          <ButtonLink href="/contact" size="lg" variant="secondary">Contact us</ButtonLink>
        </div>
      </section>
    </>
  );
}
