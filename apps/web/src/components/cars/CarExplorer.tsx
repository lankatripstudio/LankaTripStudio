"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Briefcase, Bus, CarFront, Check, MapPin, Mountain, Settings2, Sparkles, Users } from "lucide-react";
import { cx } from "@/lib/cx";
import { Photo } from "@/components/travel/Media";
import { carHref, type CarCard } from "@/lib/carsShared";
import { useT, type TKey } from "@/lib/i18n";

/** Vehicle types and gearboxes come from a short fixed list, so they are translated; anything else shows as entered. */
const TYPE_KEYS: Record<string, TKey> = { "Car": "carx.t.car", "SUV / 4x4": "carx.t.suv", "Van": "carx.t.van", "Minibus": "carx.t.minibus", "Bus": "carx.t.bus", "Shuttle": "carx.t.shuttle" };
function useTypeName() {
  const { t } = useT();
  return (category: string) => (TYPE_KEYS[category] ? t(TYPE_KEYS[category]) : category);
}

const LINK = { target: "_blank", rel: "sponsored nofollow noopener" } as const;

/** Look of each vehicle type: icon and the colours behind the car photo. */
const TYPES: Record<string, { icon: typeof CarFront; stage: string; disc: string; pill: string }> = {
  "Car": { icon: CarFront, stage: "from-[#e4f1ef] via-[#f3f8f7] to-white", disc: "bg-lagoon/15", pill: "bg-lagoon text-white" },
  "SUV / 4x4": { icon: Mountain, stage: "from-[#fbecd0] via-[#fdf6ea] to-white", disc: "bg-sun/30", pill: "bg-sun text-ink" },
  "Van": { icon: Bus, stage: "from-[#e3e9f5] via-[#f2f5fb] to-white", disc: "bg-[#3b4f7a]/15", pill: "bg-[#3b4f7a] text-white" },
  "Minibus": { icon: Bus, stage: "from-[#e3e9f5] via-[#f2f5fb] to-white", disc: "bg-[#3b4f7a]/15", pill: "bg-[#3b4f7a] text-white" },
  "Bus": { icon: Bus, stage: "from-[#e3e9f5] via-[#f2f5fb] to-white", disc: "bg-[#3b4f7a]/15", pill: "bg-[#3b4f7a] text-white" },
  "Shuttle": { icon: Bus, stage: "from-[#e3e9f5] via-[#f2f5fb] to-white", disc: "bg-[#3b4f7a]/15", pill: "bg-[#3b4f7a] text-white" },
};
const typeOf = (category: string) => TYPES[category] ?? TYPES.Car;

/**
 * Rental cars by destination. Visitors pick where they'll collect the car, browse by type, and
 * "Check price" opens that car on Booking.com (through our /go/car address), where they set dates.
 */
export function CarExplorer({ cars, destination, lockDestination = false, fromPage = "/car-rental" }: {
  cars: CarCard[]; maxDaysAhead?: number; maxRentalDays?: number; destination?: string; lockDestination?: boolean; fromPage?: string;
}) {
  const { t } = useT();
  const typeName = useTypeName();
  const places = useMemo(() => {
    const map = new Map<string, { slug: string; name: string; region: string; image: string; count: number; types: Set<string> }>();
    for (const car of cars) {
      const entry = map.get(car.destination.slug) ?? { ...car.destination, count: 0, types: new Set<string>() };
      entry.count++; entry.types.add(car.category); map.set(car.destination.slug, entry);
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [cars]);
  const [chosen, setChosen] = useState(destination ?? "");
  const [category, setCategory] = useState("");
  const place = places.find((p) => p.slug === chosen) ?? places.find((p) => p.slug === "colombo") ?? places[0];

  const inPlace = cars.filter((c) => c.destination.slug === place?.slug);
  const categories = [...new Set(inPlace.map((c) => c.category))];
  const shown = inPlace.filter((c) => !category || c.category === category);
  const companies = [...new Set(inPlace.map((c) => c.supplier).filter(Boolean))];
  const maxSeats = Math.max(0, ...inPlace.map((c) => c.seats ?? 0));
  if (!place) return null;

  return (
    <div>
      {!lockDestination && places.length > 1 && (
        <section aria-labelledby="pickup-near">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="script text-2xl leading-none">{t("carx.start")}</p>
              <h2 id="pickup-near" className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{t("carx.where")}</h2>
            </div>
            <p className="text-sm text-ink-faint">{t("carx.summary", { places: places.length, cars: cars.length })}</p>
          </div>
          <ul className="-mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 pt-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 lg:grid-cols-6">
            {places.map((p) => {
              const active = p.slug === place.slug;
              return (
                <li key={p.slug} className="w-[44%] shrink-0 snap-start sm:w-auto">
                  <button type="button" onClick={() => { setChosen(p.slug); setCategory(""); }} aria-pressed={active}
                    className={cx("group relative block aspect-[4/5] w-full overflow-hidden rounded-[1.5rem] text-left transition duration-300 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun/60",
                      active ? "shadow-[var(--shadow-lift)] ring-4 ring-sun" : "ring-1 ring-line hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]")}>
                    <Photo src={p.image} alt={p.name} label="" className="absolute inset-0 size-full" imgClassName="transition duration-500 group-hover:scale-105" sizes="(min-width: 1024px) 16vw, (min-width: 640px) 30vw, 44vw" />
                    <span aria-hidden className={cx("absolute inset-0 bg-gradient-to-t transition", active ? "from-lagoon-deep/95 via-lagoon-deep/40 to-transparent" : "from-ink/85 via-ink/25 to-transparent")} />
                    {active && <span className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-sun text-ink shadow"><Check size={17} strokeWidth={3} /></span>}
                    <span className="absolute inset-x-0 bottom-0 p-4">
                      <span className="block text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-white/70">{p.region}</span>
                      <span className="mt-0.5 block text-xl font-extrabold leading-tight text-white">{p.name}</span>
                      <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                        <CarFront size={13} /> {t("carx.vehicles", { n: p.count })}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* The chosen destination, at a glance */}
      <section className={cx("rounded-[2rem] bg-lagoon-deep text-white", !lockDestination && "mt-10")}>
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div>
            <p className="script text-2xl leading-none text-sun">{t("carx.near")}</p>
            <h3 className="mt-1 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">{place.name}</h3>
            <ul className="mt-4 flex flex-wrap gap-2 text-sm">
              <Stat icon={CarFront}>{t("carx.vehicles", { n: inPlace.length })}</Stat>
              {maxSeats > 0 && <Stat icon={Users}>{t("carx.upTo", { n: maxSeats })}</Stat>}
              {companies.length > 0 && <Stat icon={Sparkles}>{companies.join(" · ")}</Stat>}
            </ul>
          </div>
          <div className="flex flex-col gap-2 lg:items-end">
            <a href={carHref({ destination: place.slug }, null, fromPage)} {...LINK}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-sun px-6 font-bold text-ink transition hover:bg-white">
              {t("carx.every", { place: place.name })} <ArrowUpRight size={17} />
            </a>
            <p className="text-xs text-white/60 lg:text-right">{t("carx.dates")}</p>
          </div>
        </div>
      </section>

      {categories.length > 1 && (
        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label={t("carx.type")}>
          <TypeButton active={!category} onClick={() => setCategory("")} icon={Sparkles} count={inPlace.length}>{t("carx.all")}</TypeButton>
          {categories.map((c) => <TypeButton key={c} active={category === c} onClick={() => setCategory(c)} icon={typeOf(c).icon} count={inPlace.filter((x) => x.category === c).length}>{typeName(c)}</TypeButton>)}
        </div>
      )}

      <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((car, index) => (
          <li key={car.slug} className="doc-rise flex" style={{ ["--d" as string]: `${Math.min(index, 8) * 50}ms` }}>
            <Card car={car} href={carHref({ car: car.slug }, null, fromPage)} />
          </li>
        ))}
      </ul>
      {shown.length === 0 && <p className="mt-8 rounded-2xl bg-white p-6 text-center text-ink-soft ring-1 ring-line">{t("carx.none")}</p>}
      <p className="mt-8 text-xs text-ink-faint">{t("carx.similar")}</p>
    </div>
  );
}

function Stat({ icon: Icon, children }: { icon: typeof CarFront; children: React.ReactNode }) {
  return <li className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-white/90 ring-1 ring-white/15"><Icon size={14} className="text-sun" />{children}</li>;
}

function TypeButton({ active, onClick, icon: Icon, count, children }: { active: boolean; onClick: () => void; icon: typeof CarFront; count: number; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active}
      className={cx("inline-flex items-center gap-2 rounded-full border py-2 pl-2 pr-4 text-sm font-semibold transition",
        active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink-soft hover:border-ink/40 hover:text-ink")}>
      <span className={cx("grid size-7 place-items-center rounded-full", active ? "bg-white/15" : "bg-mist")}><Icon size={15} /></span>
      {children}<span className={cx("text-xs", active ? "text-white/60" : "text-ink-faint")}>{count}</span>
    </button>
  );
}

function Card({ car, href }: { car: CarCard; href: string }) {
  const { t } = useT();
  const typeName = useTypeName();
  const [broken, setBroken] = useState(false);
  const look = typeOf(car.category);
  const specs = [
    car.seats != null && { icon: Users, value: String(car.seats), label: t("carx.seats") },
    car.bags != null && { icon: Briefcase, value: String(car.bags), label: car.bags === 1 ? t("carx.bag") : t("carx.bags") },
    car.transmission && { icon: Settings2, value: car.transmission === "Automatic" ? t("carx.auto") : car.transmission === "Manual" ? t("carx.manual") : car.transmission, label: t("carx.gearbox") },
  ].filter(Boolean) as { icon: typeof Users; value: string; label: string }[];

  return (
    <a href={href} {...LINK} aria-label={t("carx.aria", { car: car.name })}
      className="group flex w-full flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-[var(--shadow-soft)] ring-1 ring-line transition duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]">
      <div className={cx("relative h-48 overflow-hidden bg-gradient-to-br sm:h-52", look.stage)}>
        <span aria-hidden className={cx("absolute -right-10 -top-12 size-48 rounded-full transition duration-500 group-hover:scale-110", look.disc)} />
        <span aria-hidden className="absolute inset-x-6 bottom-6 h-3 rounded-[50%] bg-ink/10 blur-md" />
        <span className={cx("absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold", look.pill)}>
          <look.icon size={13} /> {typeName(car.category)}
        </span>
        {car.supplier && <span className="absolute right-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-ink shadow-sm">{car.supplier}</span>}
        <div className="absolute inset-x-6 bottom-5 top-12 grid place-items-center">
          {car.image && !broken
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={car.image} alt={t("carx.orSimilarAlt", { car: car.name })} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)}
                className="max-h-full w-auto max-w-full object-contain drop-shadow-[0_14px_14px_rgb(22_58_56/0.18)] transition duration-500 group-hover:translate-x-2 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0" />
            : <look.icon size={72} strokeWidth={1.1} className="text-ink/25" aria-hidden />}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="text-xl font-extrabold leading-tight tracking-tight">{car.name}</h3>
        <p className="mt-0.5 text-sm text-ink-faint">{car.carClass ? t("carx.orSimilar", { cls: car.carClass }) : t("carx.byCompany")}</p>

        {specs.length > 0 && (
          <dl className="mt-4 grid grid-cols-3 gap-2">
            {specs.map((s) => (
              <div key={s.label} className="rounded-2xl bg-mist px-2 py-2.5 text-center">
                <dt className="sr-only">{s.label}</dt>
                <dd><s.icon size={16} className="mx-auto text-lagoon" aria-hidden />
                  <span className="mt-1 block text-sm font-bold text-ink">{s.value}</span>
                  <span className="block text-[0.68rem] uppercase tracking-wider text-ink-faint">{s.label}</span></dd>
              </div>
            ))}
          </dl>
        )}

        {car.pickupPoint && (
          <p className="mt-4 flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft"><MapPin size={14} className="mt-px shrink-0 text-sun-deep" />
            <span><span className="font-semibold text-ink">{t("carx.pickup")}</span> {car.pickupPoint}</span></p>
        )}

        <span className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="text-xs text-ink-faint">{t("carx.datesPrice")}<br />{t("carx.onBooking")}</span>
          <span className="inline-flex min-h-11 items-center gap-2 rounded-full bg-sun px-5 font-bold text-ink transition group-hover:bg-sun-deep">
            {t("carx.check")} <ArrowUpRight size={17} className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </span>
      </div>
    </a>
  );
}
