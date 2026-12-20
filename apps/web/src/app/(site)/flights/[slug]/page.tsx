import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { ArrowLeft, Check, Info, Plane } from "lucide-react";
import { getFlightRoute, getFlightRoutes, type FlightRoute } from "@/lib/flights";
import { isSlug } from "@/lib/travel";
import { photo, photoCredit } from "@/lib/travelShared";
import { DetailHero } from "@/components/travel/DetailHero";
import { RouteSearch } from "@/components/flights/RouteSearch";
import { RouteCard } from "@/components/flights/RouteCard";
import { T, type TKey } from "@/lib/i18n";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isSlug(slug)) return {};
  const data = await getFlightRoute(slug).catch(() => null);
  if (!data) return { title: "Flight route not found" };
  const { route } = data;
  const description = `${route.summary || route.title}. Search flights from ${route.origin.city} (${route.origin.code}) to ${route.destination.city} (${route.destination.code}) on Booking.com.`.slice(0, 158);
  return { title: `${route.title} flights (${route.origin.code}–${route.destination.code})`, description, alternates: { canonical: `/flights/${route.slug}` },
    openGraph: { title: `${route.title} flights`, description, images: route.image ? [photo(route.image, "lg")] : undefined } };
}

export default function FlightRoutePage({ params }: Props) {
  return <Suspense fallback={<div className="min-h-screen bg-mist" />}><View params={params} /></Suspense>;
}

async function View({ params }: Props) {
  await connection();
  const { slug } = await params;
  if (!isSlug(slug)) notFound();
  const [data, all] = await Promise.all([getFlightRoute(slug), getFlightRoutes()]);
  if (!data) notFound();
  const more = all.routes.filter((r) => r.slug !== slug).slice(0, 3);
  return <RoutePage route={data.route} maxDaysAhead={data.maxDaysAhead} more={more} />;
}

function RoutePage({ route, maxDaysAhead, more }: { route: FlightRoute; maxDaysAhead: number; more: FlightRoute[] }) {
  const credit = photoCredit(route.image);
  return (
    <>
      <DetailHero crumbs={[{ href: "/", label: <T k="nav.home" /> }, { href: "/flights", label: <T k="nav.flights" /> }, { href: `/flights/${route.slug}`, label: route.title }]}
        script={<T k="fl.r.popular" />} title={`${route.title} flights`} titleNode={<T k="fl.r.title" vars={{ route: route.title }} />} intro={route.summary}
        facts={[
          <span key="a" className="font-mono font-bold">{route.origin.code} <Plane size={12} className="inline text-lagoon" /> {route.destination.code}</span>,
          <span key="b"><T k="fl.r.oneway" /></span>, <span key="c"><T k="fl.r.pax" /></span>,
        ]}
        photos={route.image ? [route.image] : []} alt={`${route.destination.city}, ${route.destination.country}`}
        actions={<a href="#search" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-lagoon px-6 font-bold text-white transition hover:bg-lagoon-deep lg:hidden"><T k="fl.r.choose" /></a>}
        credit={credit ? <T k="common.photo" vars={{ credit }} /> : undefined} />

      <section className="container-page grid gap-10 pb-24 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
        <div className="order-last min-w-0 lg:order-first">
          <h2 className="text-2xl font-bold"><T k="fl.r.about" /></h2>
          <dl className="mt-5 grid gap-3 sm:grid-cols-2">
            {[{ label: "fl.r.from", a: route.origin }, { label: "fl.r.to", a: route.destination }].map(({ label, a }) => (
              <div key={label} className="rounded-2xl bg-white p-4 ring-1 ring-line">
                <dt className="text-xs font-bold uppercase tracking-[0.12em] text-ink-faint"><T k={label as TKey} /></dt>
                <dd className="mt-1"><span className="font-mono text-xl font-extrabold">{a.code}</span> <span className="font-semibold">{a.city}</span>
                  <span className="block text-sm text-ink-soft">{a.name}, {a.country}</span></dd>
              </div>
            ))}
          </dl>
          {route.description && <div className="mt-6 space-y-4 text-[1.02rem] leading-relaxed text-ink-soft">{route.description.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div>}
          {route.tips.length > 0 && (
            <div className="mt-8">
              <h3 className="text-lg font-bold"><T k="fl.r.good" /></h3>
              <ul className="mt-3 grid gap-2.5">
                {route.tips.map((tip) => <li key={tip} className="flex gap-3 text-ink-soft"><Check size={18} className="mt-0.5 shrink-0 text-ok" />{tip}</li>)}
              </ul>
            </div>
          )}
          <p className="mt-8 flex items-start gap-2 rounded-2xl bg-white p-4 text-sm text-ink-soft ring-1 ring-line">
            <Info size={17} className="mt-0.5 shrink-0 text-lagoon" />
            <T k="fl.r.note" />
          </p>
          <Link href="/flights" className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-lagoon hover:underline"><ArrowLeft size={15} /> <T k="fl.r.other" /></Link>
        </div>
        <aside className="lg:sticky lg:top-28 lg:self-start" id="search">
          <RouteSearch route={route} maxDaysAhead={maxDaysAhead} />
        </aside>
      </section>

      {more.length > 0 && (
        <section className="container-page pb-24">
          <h2 className="text-2xl font-bold"><T k="fl.r.more" /></h2>
          <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{more.map((r) => <li key={r.slug} className="flex"><RouteCard route={r} /></li>)}</ul>
        </section>
      )}
    </>
  );
}
