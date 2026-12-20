"use client";

import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { useT, type TKey } from "@/lib/i18n";
import { Logo } from "@/components/site/Logo";
import { useYear } from "@/components/site/FooterYear";
import { TornEdge } from "@/components/site/Patterns";
import { ButtonLink } from "@/components/ui/Button";

const COLUMNS: { title: TKey; links: { href: string; key: TKey }[] }[] = [
  { title: "footer.plan", links: [
    { href: "/plan", key: "nav.plan" }, { href: "/destinations", key: "nav.destinations" }, { href: "/activities", key: "nav.activities" },
    { href: "/hotels", key: "nav.hotels" }, { href: "/flights", key: "nav.flights" }, { href: "/car-rental", key: "nav.cars" } ] },
  { title: "footer.trip", links: [
    { href: "/my-trips", key: "footer.saved" }, { href: "/bookings", key: "footer.findBooking" },
    { href: "/login", key: "nav.signIn" }, { href: "/register", key: "footer.create" } ] },
  { title: "footer.company", links: [
    { href: "/about", key: "footer.aboutLink" }, { href: "/contact", key: "footer.contact" },
    { href: "/privacy", key: "footer.privacy" }, { href: "/terms", key: "footer.terms" } ] },
];

export function SiteFooter() {
  const { t } = useT();
  const year = useYear();
  return (
    <footer className="mt-0">
      {/* Golden closing band */}
      <div className="relative bg-sun">
        <TornEdge position="top" className="text-mist" />
        <div className="container-page flex flex-col items-center justify-between gap-5 py-12 text-center md:flex-row md:text-left">
          <div>
            <p className="script text-3xl text-ink md:text-4xl">{t("close.title")}</p>
            <p className="mt-1 text-ink/75">{t("close.text")}</p>
          </div>
          <ButtonLink href="/plan" size="lg" className="shrink-0">{t("close.cta")}</ButtonLink>
        </div>
      </div>

      <div className="relative bg-dusk text-white/75">
        <TornEdge position="top" className="text-sun" />
        <div className="container-page grid gap-12 pb-12 pt-16 md:grid-cols-2 lg:grid-cols-[1.6fr_repeat(3,1fr)]">
          <div className="max-w-sm">
            <Logo light size="lg" />
            <p className="mt-5 text-[0.9rem] leading-relaxed">{t("footer.about")}</p>
            <ul className="mt-6 space-y-2.5 text-sm">
              {t("contact.email") && <li className="flex items-center gap-2.5"><Mail size={16} className="text-sun" /><a href={`mailto:${t("contact.email")}`} className="hover:text-white">{t("contact.email")}</a></li>}
              {t("contact.phone") && <li className="flex items-center gap-2.5"><Phone size={16} className="text-sun" /><a href={`tel:${t("contact.phone").replace(/[^+\d]/g, "")}`} className="hover:text-white">{t("contact.phone")}</a></li>}
              {t("contact.address") && <li className="flex items-center gap-2.5"><MapPin size={16} className="text-sun" />{t("contact.address")}</li>}
            </ul>
          </div>
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-sun">{t(column.title)}</h3>
              <ul className="mt-4 space-y-2.5 text-[0.9rem]">
                {column.links.map((link) => <li key={link.href}><Link href={link.href} className="transition-colors hover:text-white">{t(link.key)}</Link></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/10">
          {/* Extra room on phones so the bottom tab bar never covers the last line */}
          <div className="container-page flex flex-col gap-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-6 text-[0.8rem] text-white/55 md:flex-row md:items-center md:justify-between lg:pb-6">
            <p>{t("footer.rights", { year })}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
