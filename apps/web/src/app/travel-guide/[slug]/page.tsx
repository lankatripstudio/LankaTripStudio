import Link from "next/link";
import { notFound } from "next/navigation";
import { editorialArticles } from "@/lib/editorialArticles";
import { PublicArticle, ArticleSection } from "@/components/PublicArticle";
export function generateStaticParams() {
  return editorialArticles.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const row = editorialArticles.find((x) => x.slug === slug);
  return {
    alternates: { canonical: `/travel-guide/${slug}` },
    title: row ? `${row.title} | Lanka Trip Studio` : "Guide not found",
    description: row?.intro,
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const row = editorialArticles.find((x) => x.slug === slug);
  if (!row) notFound();
  return (
    <PublicArticle
      title={row.title}
      back={{ href: "/travel-guide", label: "All travel articles" }}
    >
      <p className="text-sm">
        By Lanka Trip Studio · Updated{" "}
        <time dateTime={row.updated}>17 December 2026</time> · Planning guidance
      </p>
      <p className="leading-8">{row.intro}</p>
      <nav
        aria-label="In this guide"
        className="rounded-2xl bg-[#d8e3e2]/40 p-5"
      >
        <p className="mb-3 text-xs font-bold uppercase tracking-widest">
          In this guide
        </p>
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          {row.sections.map((section, index) => (
            <li key={section.title}>
              <a
                className="underline underline-offset-4 hover:text-[#46636c]"
                href={`#guide-section-${index + 1}`}
              >
                {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      {row.sections.map((section, index) => (
        <div
          id={`guide-section-${index + 1}`}
          className="scroll-mt-36"
          key={section.title}
        >
          <ArticleSection title={section.title}>
            {section.text.split("\n\n").map((paragraph, paragraphIndex) => (
              <p key={paragraphIndex}>{paragraph}</p>
            ))}
          </ArticleSection>
        </div>
      ))}
      <ArticleSection title="Your planning checklist">
        <ul className="list-disc space-y-3 pl-5">
          {row.checklist.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </ArticleSection>
      <ArticleSection title="Check the current official guidance">
        <a
          className="underline"
          href={row.source}
          target="_blank"
          rel="noopener noreferrer"
        >
          Visit the official information source (new tab)
        </a>
        <p>
          Recheck current rules before travel. This article does not establish
          admission prices, opening hours, transport schedules or personal
          eligibility.
        </p>
        {slug === "visa-and-eta" && (
          <p>
            Official ETA notice checked 17 December 2026. Eligibility and terms
            may change; read the full notice for your passport and purpose of
            travel.
          </p>
        )}
      </ArticleSection>
      <div className="flex flex-wrap gap-4">
        <Link className="lts-button" href="/plan">
          Plan my trip
        </Link>
        <Link className="underline" href="/destinations">
          Explore destinations
        </Link>
        <Link className="underline" href="/help">
          Get Help
        </Link>
      </div>
    </PublicArticle>
  );
}
