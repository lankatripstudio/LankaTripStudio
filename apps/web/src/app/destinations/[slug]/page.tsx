import { TravelGallery } from "@/components/TravelGallery";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { destinations } from "@/lib/discoveryContent";
import { PublicArticle, ArticleSection } from "@/components/PublicArticle";
export function generateStaticParams() {
  return destinations.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const row = destinations.find((item) => item.slug === slug);
  return {
    alternates: { canonical: `/destinations/${slug}` },
    title: row
      ? `${row.name} travel guide | Lanka Trip Studio`
      : "Destination not found",
    description: row?.overview,
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const row = destinations.find((item) => item.slug === slug);
  if (!row) notFound();
  return (
    <PublicArticle
      title={row.name}
      back={{ href: "/destinations", label: "All destinations" }}
    >
      <p className="text-sm">
        Planning notes updated 17 December 2026 · {row.region}
      </p>
      <div className="relative h-64 overflow-hidden rounded-2xl">
        <Image
          src={row.image}
          alt="Sri Lankan travel scenery"
          fill
          sizes="(max-width: 768px) 100vw, 800px"
          className="object-cover"
        />
      </div>
      <p className="leading-8">{row.overview}</p>
      <TravelGallery
        images={[
          { src: row.image, label: "Illustrative Sri Lankan travel scenery" },
          ...destinations
            .filter(
              (place) => place.region === row.region && place.slug !== row.slug,
            )
            .slice(0, 2)
            .map((place) => ({
              src: place.image,
              label: "Illustrative " + place.region + " scenery",
            })),
        ]}
      />
      <ArticleSection title="What to explore">
        <ul className="list-disc space-y-2 pl-5">
          {row.sights.map((sight) => (
            <li key={sight}>{sight}</li>
          ))}
        </ul>
        <p>
          Pick the stop you most want to see first. Add a second outing only
          when the transfer and time outdoors fit your group. A flexible
          afternoon is often more useful than another fixed appointment.
        </p>
      </ArticleSection>
      <ArticleSection title="When to visit">
        <p>
          Plan for your exact region and activity rather than one island-wide
          season. Rain can change a walking route or sea excursion, while inland
          sightseeing may still be possible. Before fixing dates, ask your
          accommodation about current local conditions and keep an indoor or
          rest-day alternative.
        </p>
      </ArticleSection>
      <ArticleSection title="Getting there and choosing a base">
        <p>{row.transport}</p>
        <p>
          A useful starting point is {row.stay.toLowerCase()}. This is a
          suggested pace, not a minimum stay or a promise of what fits into
          every trip. Confirm the approach to your accommodation, stairs,
          luggage access and onward pickup before booking.
        </p>
      </ArticleSection>
      <ArticleSection title="Food and everyday discoveries">
        <p>
          {row.food}. Tell your host about allergies before ordering and ask
          what is in sauces and sambols. Build some unplanned meal time into the
          day rather than relying on a fixed restaurant stop after a long
          transfer.
        </p>
      </ArticleSection>
      <ArticleSection title="Local etiquette and practical tips">
        <p>{row.tips}</p>
        <p>
          Carry drinking water and keep a weather layer accessible. Ask
          permission before photographing people, pay agreed prices for local
          services and take litter away. If a route feels unsuitable for someone
          in your group, choose a shorter alternative rather than continuing to
          meet a schedule.
        </p>
      </ArticleSection>
      <ArticleSection title="A day that fits your group">
        <p>
          Start with breakfast and one main outing. Agree the pickup point
          before leaving your accommodation and keep a note of the address for
          the return. If the first visit takes longer than expected, shorten the
          afternoon rather than sacrificing meals or rest. Travellers with
          children, limited mobility or a low tolerance for heat may prefer a
          shorter route with a comfortable place to pause.
        </p>
        <p>
          Before booking a guide, ask what the visit covers, how much walking is
          involved and which parts can be adapted. A description such as ?easy?
          is not enough: ask about steps, surfaces, shade, toilets and vehicle
          access. Make sure everyone understands what is included and who to
          contact if plans change.
        </p>
      </ArticleSection>
      <ArticleSection title="Before you leave your base">
        <p>
          Save the map and provider contact offline, charge your phone and carry
          enough water for the outing. Check the next day?s transfer before the
          evening ends, including the agreed luggage allowance and departure
          point. Keep important travel documents securely stored, and carry only
          what the day requires. Allow a margin for the unexpected so a delayed
          outing does not become a missed onward journey. Agree a backup plan
          with your travelling companions, including where to meet if you become
          separated. Keep the day manageable and tell your host if a later
          return changes a prearranged meal or pickup.
        </p>
      </ArticleSection>
      <ArticleSection title="Find your bearings">
        <a
          className="underline"
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(row.name + ", Sri Lanka")}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open {row.name} in maps (new tab)
        </a>
        <p>
          A map is a starting point: check the actual entrance, pickup location
          and travel time with your host.
        </p>
      </ArticleSection>
      <ArticleSection title="Common questions">
        <details>
          <summary className="cursor-pointer font-bold">
            Can I combine this with another destination?
          </summary>
          <p>
            Yes, but first compare transfer time with the days available. Use
            the trip planner to pace your route, then confirm local transport
            before paying for fixed arrangements.
          </p>
        </details>
        <details className="mt-4">
          <summary className="cursor-pointer font-bold">
            Are opening times and tickets included here?
          </summary>
          <p>
            No. Confirm current admission, closures and visitor rules directly
            with the attraction or your provider.
          </p>
        </details>
      </ArticleSection>
      <ArticleSection title="Plan the next step">
        <div className="flex flex-wrap gap-4">
          <Link className="underline" href="/activities">
            Related activity ideas
          </Link>
          <Link className="underline" href="/packages">
            Journey ideas
          </Link>
          <Link className="underline" href="/plan">
            Build your route
          </Link>
          <Link
            className="underline"
            href={`/help?topic=${encodeURIComponent(row.name)}`}
          >
            Ask for help
          </Link>
        </div>
      </ArticleSection>
    </PublicArticle>
  );
}
