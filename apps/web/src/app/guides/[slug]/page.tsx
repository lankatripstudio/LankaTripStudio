import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleSection, PublicArticle } from "@/components/PublicArticle";
import { travelGuides } from "@/lib/travelGuides";

type GuideProps = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return travelGuides.map(({ slug }) => ({ slug }));
}

async function getGuide(params: GuideProps["params"]) {
  const { slug } = await params;
  const guide = travelGuides.find((item) => item.slug === slug);
  if (!guide) notFound();
  return guide;
}

export async function generateMetadata({ params }: GuideProps): Promise<Metadata> {
  const guide = await getGuide(params);
  return {
    title: `${guide.title} | Lanka Trip Studio`,
    description: guide.description,
    alternates: { canonical: `/guides/${guide.slug}` },
  };
}

export default async function GuidePage({ params }: GuideProps) {
  const guide = await getGuide(params);
  return (
    <PublicArticle title={guide.title} back={{ href: "/guides", label: "All travel guides" }}>
      <p className="text-sm">By Lanka Trip Studio · Updated <time dateTime={guide.updated}>{guide.updated}</time></p>
      {guide.sections.map((section) => (
        <ArticleSection key={section.title} title={section.title}><p>{section.text}</p></ArticleSection>
      ))}
      <ArticleSection title="Sources">
        <ul className="list-disc pl-5">
          {guide.sources.map((source) => <li key={source.href}><a className="underline" href={source.href}>{source.label}</a></li>)}
        </ul>
      </ArticleSection>
      <p className="text-sm"><Link href="/plan" className="font-semibold underline">Build your route in the planner</Link></p>
    </PublicArticle>
  );
}
