import { PublicArticle, ArticleSection } from "@/components/PublicArticle";
import Link from "next/link";
export const metadata = {
  alternates: { canonical: "/mission-vision" },
  title: "Mission and vision | Lanka Trip Studio",
  description:
    "Simple, honest and personal Sri Lanka travel planning, with respect for communities and nature.",
};
export default function Page() {
  return (
    <PublicArticle title="Travel with purpose.">
      <ArticleSection title="Our mission">
        <p>
          To make planning a Sri Lankan journey simple, honest and personal,
          while connecting travellers with the people and places that make the
          island special.
        </p>
        <p>
          We want to reduce the gap between finding an inspiring place and
          understanding how to visit it. Useful planning combines discovery with
          the details that influence a real day: where the journey begins, how
          the group will get there, what the experience asks of them and how
          much time should remain for meals, rest and the next connection.
        </p>
        <p>
          Our mission is to make those decisions easier to understand. That
          means giving travellers practical context, a choice of planning routes
          and a clear way to ask questions. It also means explaining when an
          idea is illustrative, when a provider needs to confirm a detail and
          when a written booking agreement is required.
        </p>
      </ArticleSection>
      <ArticleSection title="Our vision">
        <p>
          To be a trusted first choice for discovering and planning travel in
          Sri Lanka, where tourism benefits visitors, local communities and
          nature.
        </p>
        <p>
          Our ambition is for travellers to associate a well-planned Sri Lankan
          journey with clarity, thoughtful pacing and respect for the island.
          Success would mean people arriving with realistic expectations,
          understanding the arrangements they have accepted and having time to
          appreciate a place beyond a quick photograph.
        </p>
        <p>
          We want discovery to include different interests and ways of
          travelling: cultural visits, food, coast, wildlife, the hills and
          quieter time in a single base. The vision is a planning experience
          where an independent traveller, a family and someone seeking more
          assistance can each find a sensible starting point without being
          pushed into the same itinerary.
        </p>
      </ArticleSection>
      <ArticleSection title="What simple, honest and personal means">
        <p>
          <strong>Simple:</strong> bring related decisions together. A
          destination guide should connect naturally to activities, useful
          reading and a next step in the planner. A traveller should understand
          what information to provide and what happens after an enquiry.
        </p>
        <p>
          <strong>Honest:</strong> distinguish an idea from an available
          service, a request from a confirmed booking and a general guide from
          current official requirements. Do not replace uncertain details with
          invented prices, flight schedules, promises of sightings or
          unsupported claims.
        </p>
        <p>
          <strong>Personal:</strong> start with the people travelling. Their
          interests, time, budget, mobility, comfort and appetite for changing
          bases should shape the route. More destinations are not automatically
          a better holiday, and a slower version can be the right version.
        </p>
      </ArticleSection>
      <ArticleSection title="Values in practice">
        <ul className="list-disc space-y-3 pl-5">
          <li>
            Honesty in prices and recommendations: confirm the details in
            writing.
            <p className="mt-2">
              A useful quotation identifies the responsible provider, the
              included services, the currency, the payment conditions and the
              terms for changes or cancellation. Travellers should be able to
              compare the whole arrangement rather than a headline figure with
              important costs left unclear.
            </p>
          </li>
          <li>
            Respect for culture and wildlife: follow local rules and give
            animals space.
            <p className="mt-2">
              Treat sacred places as living places of worship, ask permission
              when photographing people and support an operator&apos;s decision to
              change an activity for safety or animal welfare. A memorable
              encounter should not depend on disturbing the people or habitat
              that make it possible.
            </p>
          </li>
          <li>
            Support for local businesses: consider the people providing your
            experience.
            <p className="mt-2">
              Look beyond the attraction itself and understand who hosts the
              stay, guides the visit, prepares the meal or provides the
              transport. Agree services and prices clearly, respect people&apos;s
              time and approach everyday places with curiosity rather than
              treating them as a backdrop.
            </p>
          </li>
          <li>
            Care for every traveller: plan for pace, access needs and time to
            rest.
            <p className="mt-2">
              Ask practical questions about steps, room layout, vehicle space
              and the amount of walking involved. Leave room for a shorter
              outing or a changed day. Necessary personal or sensitive
              information should be discussed through an appropriate private
              channel, with the traveller&apos;s permission.
            </p>
          </li>
        </ul>
      </ArticleSection>
      <ArticleSection title="How these principles shape the platform">
        <p>
          The destination guides explain possible bases and useful questions.
          Travel articles turn broad topics into steps, examples and checklists.
          The planner helps arrange the days, while the agency and catalog
          journeys provide different ways to explore services. Enquiries create
          a place for the details that need a conversation and written
          confirmation.
        </p>
        <p>
          These are the standards we want the experience to work towards. We
          welcome specific feedback about unclear information, an unrealistic
          route or an access detail that needs more attention. Improving the
          usefulness of a journey starts with understanding what a traveller
          actually needs to decide.
        </p>
      </ArticleSection>
      <div className="flex flex-wrap gap-4">
        <Link className="lts-button" href="/plan">
          Start your plan
        </Link>
        <Link className="underline" href="/about">
          About Lanka Trip Studio
        </Link>
        <Link className="underline" href="/contact">
          Share a question or feedback
        </Link>
      </div>
    </PublicArticle>
  );
}
