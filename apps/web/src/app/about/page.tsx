import Link from "next/link";
import { PublicArticle, ArticleSection } from "@/components/PublicArticle";
export const metadata = {
  title: "About Lanka Trip Studio",
  description:
    "How Lanka Trip Studio brings Sri Lankan destinations, activities and trip planning together.",
  alternates: { canonical: "/about" },
};
export default function Page() {
  return (
    <PublicArticle title="Your island, your way.">
      <ArticleSection title="Our story">
        <p>
          Lanka Trip Studio helps travellers plan Sri Lanka their way. We bring
          destinations, activities, packages and travel advice together, so you
          spend less time piecing a trip together and more time enjoying the
          island.
        </p>
        <p>
          A holiday often starts with a long collection of separate ideas: a
          train journey, a place by the sea, a heritage visit, a hotel
          recommendation and a few saved photographs. The difficult part is
          turning those ideas into days that work together. Lanka Trip Studio
          brings discovery and planning into one place so you can see the
          relationship between where you stay, how you travel and what you want
          to experience.
        </p>
        <p>
          Our focus is the journey you can comfortably enjoy. A trip should make
          sense for the time available, the people travelling and the practical
          details that affect each day. That might mean a cultural route with
          fewer bases, a hill-country stay with time for walking, or several
          days on one coast rather than a new accommodation every night.
        </p>
      </ArticleSection>
      <ArticleSection title="What we do">
        <p>
          Discover places to stay, compare experiences and build a route around
          your interests. Use the existing trip planner for a structured
          itinerary, or ask for help with details that need a conversation.
        </p>
        <p>
          Destination guides help you compare possible bases, transport
          connections, food, local etiquette and the questions to ask before
          choosing a stay. Activity pages add context about the experience,
          approximate duration, effort and conditions to consider. The travel
          journal explains topics such as entry checks, train journeys,
          budgeting, family travel and responsible wildlife viewing in more
          detail.
        </p>
        <p>
          Sample journey ideas provide a starting shape for a conversation. They
          are useful for exploring a route and a preferred pace; the final
          inclusions, accommodation, availability and price belong in a separate
          written quotation. The flight enquiry page similarly lets you describe
          a route and preferences without presenting invented schedules or
          fares.
        </p>
      </ArticleSection>
      <ArticleSection title="Three ways to shape your journey">
        <ul className="list-disc space-y-4 pl-5">
          <li>
            <strong>Travel with an agency:</strong> explore the agency journey
            and discuss a route with the provider you select. Ask who will
            deliver each service and keep the agreed itinerary and terms
            together.
          </li>
          <li>
            <strong>Plan with Lanka Trip Studio:</strong> use the trip planner
            to organise destinations and days around your interests. Review
            transfers, arrival and departure needs before adding more outings.
          </li>
          <li>
            <strong>Choose specific locations:</strong> browse the catalog for
            stays, meals, experiences and transport, then organise your selected
            items through the existing trip-basket journey.
          </li>
        </ul>
        <p>
          You do not need the same level of assistance for every decision. Begin
          with the route that suits you and ask for help when a choice needs
          local clarification, a provider response or a discussion about
          feasibility.
        </p>
      </ArticleSection>
      <ArticleSection title="How we plan">
        <p>
          Start with the time you have and what matters to your group. Choose a
          realistic number of bases, allow for transfers and check the practical
          details before committing. Requests are followed by a discussion; they
          do not reserve services.
        </p>
        <p>
          First, identify the important constraints: arrival and departure,
          available nights, the group and the experiences you most want to keep.
          Next, connect a manageable number of bases and place the main outing
          in each stay. Finally, review the parts between the highlights:
          station transfers, meals, luggage, check-in, rest and the final
          airport journey.
        </p>
        <p>
          For example, a train ride should include the journey to the station
          and the pickup after arrival. A family outing should allow for breaks
          and a shorter alternative. A wildlife experience should be chosen for
          its habitat and responsible conduct, with no promise of a particular
          sighting. These practical details help turn an attractive outline into
          a considered request.
        </p>
      </ArticleSection>
      <ArticleSection title="What matters to us">
        <p>
          Clear information, respect for local culture and wildlife, thoughtful
          pacing and room for different needs. We distinguish planning ideas
          from confirmed arrangements so you can make an informed decision.
        </p>
        <p>
          We want clear information to be more useful than a long list of
          claims. Where prices, service availability or entry conditions need
          confirming, we make that distinction part of the planning
          conversation. We also encourage travellers to consider the people who
          live and work in the places they visit: ask before photographing
          someone, follow the rules at sacred sites and choose experiences that
          give wildlife space.
        </p>
      </ArticleSection>
      <ArticleSection title="From an idea to a confirmed arrangement">
        <p>
          Browsing a guide, building a route or completing an enquiry is not the
          same as holding a confirmed booking. Read the written quotation and
          check the named provider, exact services, currency, payment
          conditions, changes and cancellation terms before accepting an
          arrangement. Keep the confirmation and the appropriate support contact
          available during the trip.
        </p>
        <p>
          If you already have a booking, include the reference when requesting
          help. For an agency or external-provider booking, use the contact and
          instructions on that provider&apos;s confirmation. For a new idea, tell us
          your dates, group, preferred pace and the questions you are trying to
          resolve. A clear starting point makes the next conversation more
          useful.
        </p>
      </ArticleSection>
      <div className="flex flex-wrap gap-4">
        <Link className="lts-button" href="/plan">
          Plan my trip
        </Link>
        <Link className="underline" href="/mission-vision">
          Our mission and vision
        </Link>
        <Link className="underline" href="/contact">
          Contact us
        </Link>
      </div>
    </PublicArticle>
  );
}
