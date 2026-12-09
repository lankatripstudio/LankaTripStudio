import Link from "next/link";
import { ArrowUpRight, Sparkles, ShieldCheck } from "lucide-react";
import { cx } from "@/lib/cx";
import { PARTNER_LABEL, PARTNER_LINK_PROPS, goHref, type PartnerKey } from "@/lib/travelShared";

/**
 * "Plan with us" first (our own service), then each partner. Partner buttons go to /go/..., where the
 * server adds the commission link at click time — the page itself never contains tracking values.
 */
export function BookingPanel({ type, slug, partners, planHref, title, priceLine, className, from }: {
  type: "hotel" | "activity"; slug: string; partners: PartnerKey[]; planHref: string; title: string;
  priceLine?: React.ReactNode; className?: string; from: string;
}) {
  const hasPartner = partners.some((p) => p !== "website");
  return (
    <aside aria-label="Book or plan" className={cx("overflow-hidden rounded-[1.5rem] border border-line bg-white shadow-[var(--shadow-soft)]", className)}>
      <div className="relative overflow-hidden bg-lagoon px-6 py-5 text-white">
        <span aria-hidden className="absolute -right-8 -top-8 size-24 rounded-full bg-sun/90" />
        <p className="script relative text-xl leading-none">Ready when you are</p>
        <p className="relative mt-2 font-bold leading-snug text-white">{title}</p>
        {priceLine && <div className="relative mt-1 text-sm text-white/80 [&_b]:text-white">{priceLine}</div>}
      </div>
      <div className="flex flex-col gap-3 p-6">
        <Link href={planHref}
          className="group flex h-13 items-center justify-between gap-3 rounded-full bg-sun px-5 font-semibold text-ink shadow-[0_8px_20px_-10px_rgb(217_139_6/0.9)] transition hover:bg-[#ffbd3a]">
          <span className="flex items-center gap-2.5"><Sparkles size={17} aria-hidden /> Plan with us</span>
          <span className="text-xs font-medium text-ink/65">Free trip plan</span>
        </Link>
        {partners.map((partner) => (
          <a key={partner} href={goHref(type, slug, partner, from)} {...PARTNER_LINK_PROPS}
            className="group flex h-13 items-center justify-between gap-3 rounded-full border border-line px-5 font-semibold text-ink transition hover:border-lagoon hover:bg-lagoon hover:text-white">
            <span>{partner === "website" ? "Visit official website" : `Book on ${PARTNER_LABEL[partner]}`}</span>
            <ArrowUpRight size={18} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
          </a>
        ))}
        {!partners.length && <p className="bg-sand-soft px-3 py-2 text-sm text-ink-soft">Online booking is not open for this one yet — plan with us and we will arrange it.</p>}
        <p className="mt-2 flex gap-2 text-xs leading-relaxed text-ink-faint">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-palm" aria-hidden />
          <span>
            {hasPartner
              ? <>Partner buttons open the partner’s site in a new tab, where prices and availability are set. <Link href="/affiliate-disclosure" className="underline underline-offset-2 hover:text-lagoon">How this works</Link>.</>
              : <>Planning with us is free and there is no obligation to book.</>}
          </span>
        </p>
      </div>
    </aside>
  );
}
