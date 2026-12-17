import Link from "next/link";
import { editorialArticles } from "@/lib/editorialArticles";
export const metadata = {
  alternates: { canonical: "/travel-guide" },
  title: "Sri Lanka travel guides | Lanka Trip Studio",
  description:
    "Practical Sri Lanka planning articles: entry checks, trains, itineraries, food, family travel and responsible wildlife viewing.",
};
export default function Page() {
  return (
    <main className="lts-container">
      <p className="lts-eyebrow">Good journeys start with good questions</p>
      <h1 className="lts-title">A little local context.</h1>
      <p className="lts-intro">
        Practical reading to help you choose a pace, prepare for the details and
        travel thoughtfully.
      </p>
      <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {editorialArticles.map((row) => (
          <Link
            key={row.slug}
            href={`/travel-guide/${row.slug}`}
            className="rounded-3xl bg-white p-7 shadow-sm"
          >
            <h2 className="font-editorial text-2xl">{row.title}</h2>
            <p className="my-4 text-sm leading-7">{row.intro}</p>
            <span className="text-sm font-bold underline">Read guide →</span>
          </Link>
        ))}
      </div>
      <p className="mt-8">
        <Link className="underline" href="/guides">
          Read our existing location and accommodation guides
        </Link>
      </p>
    </main>
  );
}
