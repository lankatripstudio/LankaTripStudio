"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, BedDouble, CarFront, Compass, Plane } from "lucide-react";
import { useT, type TKey } from "@/lib/i18n";
import { cx } from "@/lib/cx";
import { Photo } from "@/components/travel/Media";
import { Reveal } from "@/components/site/Reveal";

interface HubItem { href: string; title: string; sub: string; image: string; cutout?: boolean }
export interface HubData { stays: { count: number; items: HubItem[] }; things: { count: number; items: HubItem[] }; flights: { count: number; items: HubItem[] }; cars: { count: number; items: HubItem[] } }
type Id = keyof HubData;

const TABS: { id: Id; icon: typeof Plane; label: TKey; text: TKey; count: TKey; cta: TKey; href: string; partner: string }[] = [
  { id: "stays", icon: BedDouble, label: "nav.hotels", text: "hub.stays.text", count: "hub.count.stays", cta: "hub.cta.stays", href: "/hotels", partner: "Booking.com · Agoda" },
  { id: "things", icon: Compass, label: "nav.activities", text: "hub.things.text", count: "hub.count.things", cta: "hub.cta.things", href: "/activities", partner: "GetYourGuide" },
  { id: "flights", icon: Plane, label: "nav.flights", text: "hub.flights.text", count: "hub.count.flights", cta: "hub.cta.flights", href: "/flights", partner: "Booking.com" },
  { id: "cars", icon: CarFront, label: "nav.cars", text: "hub.cars.text", count: "hub.count.cars", cta: "hub.cta.cars", href: "/car-rental", partner: "Booking.com" },
];
const ROTATE_MS = 7000;

/** Tabs for stays, things to do, flights and car rental, each with real items. Rotates until someone picks a tab. */
export function TravelHubTabs({ data }: { data: HubData }) {
  const { t } = useT();
  const tabs = TABS.filter((tab) => data[tab.id].count > 0);
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const [paused, setPaused] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!auto || paused || tabs.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % tabs.length), ROTATE_MS);
    return () => clearTimeout(timer);
  }, [auto, paused, index, tabs.length]);

  // Phones: keep the active chip in view (horizontal scroll only, the page never jumps).
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = list.current; const chip = row?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (row && chip && row.scrollWidth > row.clientWidth) row.scrollTo({ left: chip.offsetLeft - 16, behavior: "smooth" });
  }, [index]);

  if (!tabs.length) return null;
  const tab = tabs[Math.min(index, tabs.length - 1)];
  const panel = data[tab.id];
  const pick = (i: number) => { setIndex(i); setAuto(false); };

  return (
    <section className="bg-mist py-20 md:py-28" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)}>
      <div className="container-page">
        <Reveal className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl md:text-[2.5rem]"><span className="script text-[1.15em]">{t("hub.script")}</span> {t("hub.title")}</h2>
          <p className="mt-3 text-ink-soft">{t("hub.sub")}</p>
        </Reveal>

        <div ref={box} className="mt-12 grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-8">
          {/* Tabs: a row of chips on phones, a list on computers */}
          <div ref={list} role="tablist" aria-label={t("hub.title")} className="relative -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {tabs.map((item, i) => {
              const active = item.id === tab.id;
              return (
                <button key={item.id} type="button" role="tab" id={`hub-tab-${item.id}`} aria-selected={active} aria-controls="hub-panel"
                  onClick={() => pick(i)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); pick((i + 1) % tabs.length); }
                    if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); pick((i - 1 + tabs.length) % tabs.length); }
                  }}
                  className={cx("relative flex shrink-0 items-center gap-3 overflow-hidden rounded-2xl px-4 py-3 text-left transition lg:py-4",
                    active ? "bg-lagoon text-white shadow-[0_16px_30px_-18px_rgb(19_89_85/0.9)]" : "bg-white text-ink ring-1 ring-line hover:ring-lagoon/40")}>
                  <span className={cx("grid size-10 shrink-0 place-items-center rounded-xl", active ? "bg-white/15 text-sun" : "bg-mist text-lagoon")}><item.icon size={19} /></span>
                  <span className="min-w-0">
                    <span className="block whitespace-nowrap font-bold">{t(item.label)}</span>
                    <span className={cx("block whitespace-nowrap text-xs", active ? "text-white/70" : "text-ink-faint")}>{t(item.count, { n: data[item.id].count })}</span>
                  </span>
                  {active && auto && !paused && tabs.length > 1 && (
                    <span aria-hidden key={`${item.id}-${index}`} className="hub-progress absolute inset-x-0 bottom-0 h-1 origin-left bg-sun" style={{ animationDuration: `${ROTATE_MS}ms` }} />
                  )}
                </button>
              );
            })}
          </div>

          <div id="hub-panel" role="tabpanel" aria-labelledby={`hub-tab-${tab.id}`} className="rounded-[2rem] bg-white p-5 ring-1 ring-line sm:p-7">
            <div key={tab.id} className="doc-rise">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="max-w-xl">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-sun-deep">{tab.partner}</p>
                  <p className="mt-2 text-lg font-semibold leading-snug text-ink">{t(tab.text)}</p>
                </div>
                <Link href={tab.href} className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-sun px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-sun-deep hover:text-white sm:self-auto">
                  {t(tab.cta)} <ArrowRight size={16} />
                </Link>
              </div>
              <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {panel.items.map((item, i) => (
                  <li key={item.href + item.title} className="doc-rise" style={{ ["--d" as string]: `${80 + i * 70}ms` }}>
                    <Link href={item.href} className="group block">
                      <div className={cx("relative overflow-hidden rounded-[1.25rem]", item.cutout && "grid aspect-[4/3] place-items-center bg-gradient-to-br from-[#e4f1ef] to-white p-3")}>
                        {item.cutout
                          // eslint-disable-next-line @next/next/no-img-element
                          ? <img src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="max-h-full w-auto object-contain transition duration-500 group-hover:translate-x-1.5" />
                          : <Photo src={item.image} alt={item.title} label="" className="aspect-[4/3] w-full" imgClassName="transition duration-500 group-hover:scale-105" sizes="(min-width: 1024px) 14vw, 45vw" />}
                      </div>
                      <p className="mt-2.5 line-clamp-1 text-sm font-bold text-ink group-hover:text-lagoon">{item.title}</p>
                      <p className="line-clamp-1 text-xs text-ink-faint">{item.sub}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
