import { TravelGallery } from "@/components/TravelGallery";
import { destinations } from "@/lib/discoveryContent";
import Link from "next/link";
import { notFound } from "next/navigation";
import { activities } from "@/lib/discoveryContent";
import { PublicArticle, ArticleSection } from "@/components/PublicArticle";
export function generateStaticParams() {
  return activities.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const row = activities.find((item) => item.slug === slug);
  return {
    alternates: { canonical: `/activities/${slug}` },
    title: row ? `${row.name} | Lanka Trip Studio` : "Activity not found",
    description: row?.description,
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const row = activities.find((item) => item.slug === slug);
  if (!row) notFound();
  return (
    <PublicArticle
      title={row.name}
      back={{ href: "/activities", label: "All activities" }}
    >
      <p>{row.description}</p>
      <TravelGallery
        images={destinations
          .filter((place) => place.region === row.region)
          .slice(0, 3)
          .map((place) => ({
            src: place.image,
            label: "Illustrative " + place.region + " scenery",
          }))}
      />
      <dl className="grid gap-4 rounded-2xl bg-[#d8e3e2]/50 p-5 sm:grid-cols-2">
        {[
          ["Location", row.location],
          ["Duration", row.duration],
          ["Best conditions", row.season],
          ["Difficulty", row.difficulty],
        ].map(([key, value]) => (
          <div key={key}>
            <dt className="text-xs font-bold uppercase">{key}</dt>
            <dd className="mt-1">{value}</dd>
          </div>
        ))}
      </dl>
      <ArticleSection title="What to bring">
        <p>{row.bring}</p>
      </ArticleSection>
      <ArticleSection title="Safety, access and ethics">
        <p>{row.safety}</p>
      </ArticleSection>
      <ArticleSection title="Before you go">
        <p>
          Ask for the current route, group size, guide arrangements, insurance
          requirements, inclusions and cancellation terms. Let the provider know
          your experience level and any mobility requirements. No booking is
          made by browsing this guide.
        </p>
      </ArticleSection>
      <Link
        className="lts-button"
        href={`/help?activity=${encodeURIComponent(row.name)}`}
      >
        Get Help with this activity
      </Link>
      <ArticleSection title="Keep exploring">
        <Link
          className="underline"
          href={`/activities?region=${encodeURIComponent(row.region)}`}
        >
          Browse more activities
        </Link>
        <p className="mt-3">
          <Link href="/destinations" className="underline">
            Choose a base for your trip
          </Link>{" "}
          ·{" "}
          <Link href="/packages" className="underline">
            Explore journey ideas
          </Link>
        </p>
      </ArticleSection>
    </PublicArticle>
  );
}
