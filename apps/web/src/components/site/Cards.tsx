import Link from "next/link";
import { ArrowUpRight, Clock, MapPin, Star } from "lucide-react";
import { SafeImage } from "@/components/ui/SafeImage";
import { Badge } from "@/components/ui/Feedback";
import { money } from "@/lib/site";
import { cx } from "@/lib/cx";

export function CityCard({ href, name, region, image, line, count, className }: {
  href: string; name: string; region?: string; image: string; line?: string; count?: number; className?: string;
}) {
  return (
    <Link href={href} className={cx("group relative block overflow-hidden rounded-[var(--radius-card)] bg-dusk shadow-[var(--shadow-soft)]", className)}>
      <SafeImage src={image} alt={name} className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-[1.04]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1d3836]/90 via-[#1d3836]/20 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5 text-white">
        {region && <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">{region}</p>}
        <h3 className="mt-1 flex items-center justify-between gap-2 text-2xl text-white">
          {name}
          <ArrowUpRight size={20} className="shrink-0 opacity-0 transition group-hover:opacity-100" />
        </h3>
        {line && <p className="mt-1.5 line-clamp-2 text-sm text-white/80">{line}</p>}
        {count != null && count > 0 && <p className="mt-2 text-xs font-semibold text-[#bfe3dc]">{count} {count === 1 ? "thing" : "things"} to do</p>}
      </div>
    </Link>
  );
}

export function PlaceCard({ title, city, category, description, image, price, unit, hours, rating, href, cta }: {
  title: string; city: string; category: string; description?: string; image: string; price?: number | null;
  unit?: string; hours?: number; rating?: number; href?: string; cta?: string;
}) {
  const body = (
    <>
      <div className="relative overflow-hidden">
        <SafeImage src={image} alt={title} className="aspect-[3/2] w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
        <Badge tone="lagoon" className="absolute left-3 top-3 bg-white/90 backdrop-blur">{category}</Badge>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-ink-faint">
          <MapPin size={13} /> {city}
        </p>
        <h3 className="mt-1.5 text-xl leading-snug">{title}</h3>
        {description && <p className="mt-2 line-clamp-3 text-sm text-ink-soft">{description}</p>}
        <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-sm">
          <span className="flex items-center gap-3 text-ink-soft">
            {hours ? <span className="flex items-center gap-1"><Clock size={14} /> {hours} h</span> : null}
            {rating ? <span className="flex items-center gap-1"><Star size={14} className="fill-clay text-clay" /> {rating}</span> : null}
          </span>
          {money(price) ? (
            <span className="font-semibold text-ink">from {money(price)}<span className="font-normal text-ink-faint">{unit ? ` / ${unit}` : ""}</span></span>
          ) : <span className="font-semibold text-lagoon">{cta ?? "Check price"}</span>}
        </div>
      </div>
    </>
  );
  const shell = "card group flex h-full flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]";
  return href ? <Link href={href} className={shell}>{body}</Link> : <article className={shell}>{body}</article>;
}
