"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, UserRound, LogOut, LayoutDashboard, Map, Ticket } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useT, type TKey } from "@/lib/i18n";
import { cx } from "@/lib/cx";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/site/Logo";
import { LanguageSwitcher } from "@/components/site/LanguageSwitcher";
import { SearchButton } from "@/components/travel/SearchPalette";

const LINKS: { href: string; key: TKey }[] = [
  { href: "/plan", key: "nav.plan" },
  { href: "/destinations", key: "nav.destinations" },
  { href: "/activities", key: "nav.activities" },
  { href: "/hotels", key: "nav.hotels" },
];


export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const { t } = useT();
  // Menus remember the page they were opened on, so they close by themselves after navigation.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const [accountOn, setAccountOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const accountOpen = accountOn === pathname;
  const [scrolled, setScrolled] = useState(false);
  const overHero = pathname === "/" && !scrolled && !open;
  const isAdmin = Boolean(user?.roles.includes("Admin"));

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { setScrolled(window.scrollY > 30); ticking = false; });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const signOut = () => { logout(); router.push("/"); };
  const active = (href: string) => href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className={cx("fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300",
      overHero ? "bg-transparent" : "bg-white/95 shadow-[0_1px_0_rgb(22_58_56/0.06),0_8px_24px_-18px_rgb(22_58_56/0.35)]")}>
      <div className="container-page flex h-[4.5rem] items-center justify-between gap-3 lg:grid lg:grid-cols-[auto_1fr_auto] lg:gap-4">
        <Logo light={overHero} className="justify-self-start" />

        {/* Centre column: the main links, evenly spaced */}
        <nav aria-label="Main" className="hidden items-center justify-center gap-0.5 lg:flex xl:gap-2">
          {LINKS.map((link) => (
            <Link key={link.href} href={link.href} aria-current={active(link.href) ? "page" : undefined}
              className={cx("relative flex h-10 items-center whitespace-nowrap px-2 text-[0.84rem] font-medium transition-colors xl:px-3",
                overHero ? (active(link.href) ? "text-white" : "text-white/75 hover:text-white")
                  : active(link.href) ? "text-lagoon" : "text-ink-soft hover:text-lagoon")}>
              {t(link.key)}
              <span className={cx("absolute inset-x-3 bottom-1 h-0.5 xl:inset-x-4 origin-left rounded-full bg-sun transition-transform duration-300",
                active(link.href) ? "scale-x-100" : "scale-x-0")} />
            </Link>
          ))}
        </nav>

        {/* Right column: language · account · main action, all the same height */}
        <div className="hidden items-center justify-self-end lg:flex">
          <SearchButton light={overHero} />
          <LanguageSwitcher light={overHero} />
          <span aria-hidden className={cx("mx-2 h-5 w-px", overHero ? "bg-white/25" : "bg-line")} />
          {user ? (
            <div className="relative">
              <button onClick={() => setAccountOn(accountOpen ? null : pathname)} aria-expanded={accountOpen}
                className={cx("flex h-10 items-center gap-2 rounded-full pl-1 pr-3 text-[0.84rem] font-semibold transition",
                  overHero ? "text-white hover:bg-white/10" : "text-ink hover:bg-lagoon-soft")}>
                <span className="grid size-8 place-items-center rounded-full bg-sun text-xs font-bold text-ink">{(user.fullName || user.email).charAt(0).toUpperCase()}</span>
                {user.fullName?.split(" ")[0] || t("nav.account")}
              </button>
              {accountOpen && (
                <div className="card absolute right-0 mt-2 w-60 overflow-hidden p-1.5 shadow-[var(--shadow-lift)]">
                  <p className="truncate px-3 pb-2 pt-1.5 text-xs text-ink-faint">{user.email}</p>
                  {isAdmin && <MenuLink href="/admin" icon={<LayoutDashboard size={16} />}>{t("nav.admin")}</MenuLink>}
                  <MenuLink href="/my-trips" icon={<Map size={16} />}>{t("nav.myTrips")}</MenuLink>
                  <MenuLink href="/bookings" icon={<Ticket size={16} />}>{t("nav.bookings")}</MenuLink>
                  <button onClick={signOut} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-soft hover:bg-bad-soft hover:text-bad">
                    <LogOut size={16} /> {t("nav.signOut")}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" aria-label={t("nav.signIn")} className={cx("flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[0.84rem] font-semibold transition",
              overHero ? "text-white hover:bg-white/10" : "text-ink-soft hover:bg-lagoon-soft hover:text-lagoon")}>
              <UserRound size={16} /> <span className="hidden xl:inline">{t("nav.signIn")}</span>
            </Link>
          )}
          <ButtonLink href="/plan" variant={overHero ? "sun" : "primary"} size="sm" className="ml-2 h-10 whitespace-nowrap px-5 text-[0.84rem]">{t("nav.planMyTrip")}</ButtonLink>
        </div>

        <div className="ml-auto lg:hidden"><SearchButton light={overHero} /></div>
        <button onClick={() => setOpenOn(open ? null : pathname)} aria-expanded={open} aria-label={open ? t("nav.closeMenu") : t("nav.openMenu")}
          className={cx("grid size-11 place-items-center rounded-full lg:hidden", overHero ? "text-white" : "text-ink")}>
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {open && (
        <div className="fixed inset-x-0 bottom-0 top-[4.5rem] overflow-y-auto bg-white px-5 pb-10 pt-2 lg:hidden">
          <nav aria-label="Mobile" className="flex flex-col">
            {LINKS.map((link) => (
              <Link key={link.href} href={link.href}
                className={cx("flex items-center justify-between border-b border-line py-3.5 text-lg font-semibold", active(link.href) ? "text-lagoon" : "text-ink")}>
                {t(link.key)}
                {active(link.href) && <span className="size-2 rounded-full bg-sun" />}
              </Link>
            ))}
          </nav>
          <div className="mt-5"><LanguageSwitcher block /></div>
          <div className="mt-5 flex flex-col gap-1">
            {user ? (
              <>
                <p className="mb-2 text-sm text-ink-faint">{t("nav.signedInAs", { email: user.email })}</p>
                {isAdmin && <MenuLink href="/admin" icon={<LayoutDashboard size={18} />}>{t("nav.admin")}</MenuLink>}
                <MenuLink href="/my-trips" icon={<Map size={18} />}>{t("nav.myTrips")}</MenuLink>
                <MenuLink href="/bookings" icon={<Ticket size={18} />}>{t("nav.bookings")}</MenuLink>
                <button onClick={signOut} className="flex items-center gap-2.5 rounded-xl px-3 py-3 text-left font-semibold text-bad"><LogOut size={18} /> {t("nav.signOut")}</button>
              </>
            ) : <MenuLink href="/login" icon={<UserRound size={18} />}>{t("nav.signInOrCreate")}</MenuLink>}
          </div>
          <ButtonLink href="/plan" size="lg" className="mt-8 w-full">{t("nav.planMyTrip")}</ButtonLink>
        </div>
      )}
    </header>
  );
}

function MenuLink({ href, icon, children }: { href: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-lagoon-soft hover:text-lagoon-deep">
      <span className="text-lagoon">{icon}</span>{children}
    </Link>
  );
}
