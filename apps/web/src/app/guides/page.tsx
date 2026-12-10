import type { Metadata } from "next";
import Link from "next/link";
import { PublicArticle } from "@/components/PublicArticle";
import { travelGuides } from "@/lib/travelGuides";

export const metadata: Metadata = {
  title: "Sri Lanka accommodation guides | Lanka Trip Studio",
  description: "Choose where to stay in Colombo, Kandy and Ella with practical comparisons of neighbourhoods and transport.",
  alternates: { canonical: "/guides" },
};

export default function GuidesPage() {
  return (
    <PublicArticle title="Sri Lanka accommodation guides">
      <ul className="divide-y divide-border">
        {travelGuides.map((guide) => (
          <li key={guide.slug} className="py-4">
            <Link href={`/guides/${guide.slug}`} className="font-editorial text-xl font-bold underline">{guide.title}</Link>
            <p className="mt-1 text-sm">{guide.description}</p>
          </li>
        ))}
      </ul>
    </PublicArticle>
  );
}
