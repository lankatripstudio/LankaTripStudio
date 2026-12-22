"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { BedDouble, CarFront, ChevronRight, Compass, Home, LayoutDashboard, LayoutGrid, LogIn, LogOut, Map, MapPinned, Plane, Sparkles, Ticket, UserPlus, UserRound, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useT, type TKey } from "@/lib/i18n";
import { cx } from "@/lib/cx";
import { Logo } from "@/components/site/Logo";
import { SearchButton } from "@/components/travel/SearchPalette";
import { LanguageSwitcher } from "@/components/site/LanguageSwitcher";

const LINKS: { href: string; key: TKey; icon: typeof Home }[] = [
  { href: "/", key: "nav.home", icon: Home },
  { href: "/destinations", key: "nav.destinations", icon: MapPinned },
  { href: "/activities", key: "nav.activities", icon: Compass },
  { href: "/hotels", key: "nav.hotels", icon: BedDouble },
  { href: "/flights", key: "nav.flights", icon: Plane },
  { href: "/car-rental", key: "nav.cars", icon: CarFront },
];

const subscribeToHydration = () => () => {};
const clientHydrated = () => true;
const serverHydrated = () => false;

/**
 * Site navigation.
 * Desktop: one floating bar — logo, the sections and "Plan my trip" (with a twinkling star) in a single pill,
 * then search, language and account.
 * Phones: a slim top bar (logo, search, account) and an app-style tab bar at the bottom with "Plan" in the middle.
 */
export function SiteHeader() {
  const routePathname = usePathname();
  // Shared layouts may be prefetched on a different route. Keep initial HTML stable.
  const hydrated = useSyncExternalStore(subscribeToHydration, clientHydrated, serverHydrated);
  const pathname = hydrated ? routePathname : "";
  const { user } = useAuth();
  const { t } = useT();
  const [scrolled, setScrolled] = useState(false);
  // Panels remember the page they were opened on, so they close by themselves after navigation.
  const [panelOn, setPanelOn] = useState<string | null>(null);
  const [moreOn, setMoreOn] = useState<string | null>(null);
  const panelOpen = panelOn === pathname;
  const overHero = pathname === "/" && !scrolled;

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { setScrolled(window.scrollY > 40); ticking = false; });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const active = (href: string) => href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  const initial = user ? (user.fullName || user.email).charAt(0).toUpperCase() : null;

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-4">
        <div className={cx("pointer-events-auto mx-auto flex h-14 max-w-[78rem] items-center gap-2 rounded-2xl pl-3 pr-2 transition-[background-color,box-shadow,border-color] duration-300 sm:h-16 sm:pl-4",
          overHero ? "bg-white/10 backdrop-blur-md" : "bg-white/95 shadow-[0_12px_32px_-18px_rgb(22_58_56/0.35)] backdrop-blur-md")}>
          <Logo light={overHero} className="mr-auto shrink-0 lg:mr-0" />

          {/* Desktop: the sections in one pill, centred */}
          <nav aria-label="Main" className="hidden flex-1 justify-center lg:flex">
            <ul className={cx("flex items-center gap-px rounded-full p-1", overHero ? "bg-white/10" : "bg-mist")}>
              {LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} aria-current={active(link.href) ? "page" : undefined}
                    className={cx("flex h-8 items-center whitespace-nowrap rounded-full px-2.5 text-[0.78rem] font-medium tracking-[0.01em] transition xl:px-3.5",
                      active(link.href)
                        ? "bg-white font-semibold text-lagoon-deep shadow-[0_1px_4px_-1px_rgb(22_58_56/0.25)]"
                        : overHero ? "text-white/80 hover:bg-white/10 hover:text-white" : "text-ink-soft hover:bg-white/70 hover:text-ink")}>
                    {link.href === "/flights" ? <><span className="hidden 2xl:inline">{t("nav.bookFlight")}</span><span className="2xl:hidden">{t(link.key)}</span></> : t(link.key)}
                  </Link>
                </li>
              ))}
              <li className="ml-1">
                <Link href="/plan" aria-current={active("/plan") ? "page" : undefined}
                  className={cx("group flex h-8 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[0.78rem] font-bold transition xl:px-3.5",
                    active("/plan") ? "bg-lagoon text-white shadow-[0_6px_16px_-6px_rgb(19_89_85/0.7)]" : "bg-sun text-ink shadow-[0_6px_16px_-8px_rgb(217_139_6/0.8)] hover:bg-sun-deep hover:text-white")}>
                  <Sparkles size={14} className="lts-twinkle" aria-hidden /> {t("nav.planMyTrip")}
                </Link>
              </li>
            </ul>
          </nav>

          <div className="flex items-center gap-1">
            <SearchButton light={overHero} />
            <LanguageSwitcher light={overHero} />
            <div className="relative">
              <button type="button" onClick={() => setPanelOn(panelOpen ? null : pathname)} aria-expanded={panelOpen} aria-haspopup="dialog"
                aria-label={user ? t("nav.account") : t("nav.signIn")}
                className={cx("grid size-10 place-items-center rounded-full transition", overHero ? "text-white hover:bg-white/15" : "text-ink hover:bg-lagoon-soft hover:text-lagoon")}>
                {initial ? <span className="grid size-8 place-items-center rounded-full bg-sun text-xs font-bold text-ink">{initial}</span> : <UserRound size={19} strokeWidth={2.2} />}
              </button>
              {panelOpen && <AccountPanel onClose={() => setPanelOn(null)} />}
            </div>

          </div>
        </div>
      </header>

      {/* Phones: tab bar at the bottom, easy to reach with a thumb */}
      <nav aria-label="Main" className="lts-tabbar fixed inset-x-0 bottom-0 z-50 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_30px_-20px_rgb(22_58_56/0.45)] backdrop-blur-md lg:hidden">
        <ul className="mx-auto grid h-16 max-w-lg grid-cols-[repeat(6,minmax(0,1fr))] items-center px-0.5">
          <TabLink href="/" icon={Home} label={t("nav.home")} active={active("/")} />
          <TabLink href="/destinations" icon={MapPinned} label={t("nav.destinations")} active={active("/destinations")} />
          <li className="flex min-w-0 justify-center">
            <Link href="/plan" aria-current={active("/plan") ? "page" : undefined}
              className="-mt-7 flex w-full min-w-0 flex-col items-center gap-1 text-[0.68rem] font-semibold text-lagoon-deep">
              <span className={cx("grid size-14 place-items-center rounded-full shadow-[0_10px_24px_-8px_rgb(19_89_85/0.6)] ring-4 ring-white transition",
                active("/plan") ? "bg-sun text-ink" : "bg-lagoon text-white")}><Sparkles size={22} className="lts-twinkle" /></span>
              <span className="max-w-full truncate px-0.5">{t("nav.plan")}</span>
            </Link>
          </li>
          <TabLink href="/activities" icon={Compass} label={t("nav.activities")} active={active("/activities")} />
          <TabLink href="/hotels" icon={BedDouble} label={t("nav.hotels")} active={active("/hotels")} />
          <li>
            <button type="button" onClick={() => setMoreOn(moreOn === pathname ? null : pathname)} aria-haspopup="dialog" aria-expanded={moreOn === pathname}
              className={cx("flex w-full flex-col items-center gap-1 py-1 text-[0.68rem] font-semibold transition", active("/flights") || active("/car-rental") || moreOn === pathname ? "text-lagoon-deep" : "text-ink-faint")}>
              <span className={cx("grid h-7 w-11 place-items-center rounded-full transition", (active("/flights") || active("/car-rental")) && "bg-lagoon-soft")}><LayoutGrid size={19} /></span>
              <span className="max-w-full truncate px-0.5">{t("nav.more")}</span>
            </button>
          </li>
        </ul>
      </nav>
      {moreOn === pathname && <MoreSheet onClose={() => setMoreOn(null)} />}
    </>
  );
}

function TabLink({ href, icon: Icon, label, active }: { href: string; icon: typeof Home; label: string; active: boolean }) {
  return (
    <li>
      <Link href={href} aria-current={active ? "page" : undefined}
        className={cx("flex flex-col items-center gap-1 py-1 text-[0.68rem] font-semibold transition", active ? "text-lagoon-deep" : "text-ink-faint")}>
        <span className={cx("grid h-7 w-11 place-items-center rounded-full transition", active && "bg-lagoon-soft")}><Icon size={19} strokeWidth={active ? 2.4 : 2} /></span>
        <span className="max-w-full truncate px-0.5">{label}</span>
      </Link>
    </li>
  );
}

/** Phones: the travel extras (flights, car rental) in a sheet from the bottom. */
function MoreSheet({ onClose }: { onClose: () => void }) {
  const { t } = useT();
  useEffect(() => {
    const esc = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onClose]);
  const items = [
    { href: "/flights", icon: Plane, title: t("nav.bookFlight"), text: t("nav.flightsHint") },
    { href: "/car-rental", icon: CarFront, title: t("nav.cars"), text: t("nav.carsHint") },
  ];
  return createPortal(
    <div className="lg:hidden">
      <div aria-hidden className="fixed inset-0 z-[70] bg-ink/30 backdrop-blur-[2px]" onClick={onClose} />
      <div role="dialog" aria-label={t("nav.more")}
        className="fixed inset-x-0 bottom-0 z-[71] rounded-t-[1.75rem] bg-white p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-20px_50px_-20px_rgb(0_0_0/0.4)]">
        <div className="relative mb-3 flex justify-center pt-1">
          <span className="h-1.5 w-10 rounded-full bg-line" aria-hidden />
          <button type="button" onClick={onClose} aria-label={t("nav.closeMenu")} className="absolute -top-1 right-0 grid size-9 place-items-center rounded-full bg-mist"><X size={18} /></button>
        </div>
        <ul className="grid gap-2">
          {items.map((item) => (
            <li key={item.href}>
              <Link href={item.href} onClick={onClose} className="flex items-center gap-4 rounded-2xl bg-mist p-4 transition hover:bg-lagoon-soft">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lagoon text-white"><item.icon size={21} /></span>
                <span className="min-w-0 flex-1"><span className="block font-bold text-ink">{item.title}</span><span className="block text-sm text-ink-soft">{item.text}</span></span>
                <ChevronRight size={18} className="text-ink-faint" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>, document.body);
}

/** Account and language in one small panel: a dropdown on computers, a sheet from the bottom on phones. */
function AccountPanel({ onClose }: { onClose: () => void }) {
  const { user, logout } = useAuth();
  const { t } = useT();
  const router = useRouter();
  const box = useRef<HTMLDivElement>(null);
  const isAdmin = Boolean(user?.roles.includes("Admin"));

  useEffect(() => {
    const away = (event: MouseEvent) => {
      const target = event.target as Node;
      const element = target as HTMLElement;
      if (box.current && !box.current.contains(target) && !element.closest?.("[aria-haspopup=dialog]") && !element.closest?.("[data-sheet=account]")) onClose();
    };
    const esc = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [onClose]);

  const content = (
    <>
        <div className="mb-2 flex items-center justify-between px-2 pt-1 sm:hidden">
          <span className="mx-auto h-1.5 w-10 rounded-full bg-line" aria-hidden />
          <button type="button" onClick={onClose} aria-label={t("nav.closeMenu")} className="absolute right-4 top-4 grid size-9 place-items-center rounded-full bg-mist"><X size={18} /></button>
        </div>

        {user ? (
          <>
            <div className="flex items-center gap-3 rounded-xl px-3 py-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sun font-bold text-ink">{(user.fullName || user.email).charAt(0).toUpperCase()}</span>
              <span className="min-w-0"><span className="block truncate font-semibold">{user.fullName || t("nav.account")}</span><span className="block truncate text-xs text-ink-faint">{user.email}</span></span>
            </div>
            <div className="my-1 h-px bg-line" />
            {isAdmin && <PanelLink href="/admin" icon={<LayoutDashboard size={17} />}>{t("nav.admin")}</PanelLink>}
            <PanelLink href="/my-trips" icon={<Map size={17} />}>{t("nav.myTrips")}</PanelLink>
            <PanelLink href="/bookings" icon={<Ticket size={17} />}>{t("nav.bookings")}</PanelLink>
          </>
        ) : (
          <div className="grid grid-cols-2 gap-2 p-1">
            <Link href="/login" className="flex h-11 items-center justify-center gap-2 rounded-xl bg-lagoon text-sm font-semibold text-white hover:bg-lagoon-deep"><LogIn size={16} /> {t("nav.signIn")}</Link>
            <Link href="/register" className="flex h-11 items-center justify-center gap-2 rounded-xl bg-mist text-sm font-semibold text-ink hover:bg-lagoon-soft"><UserPlus size={16} /> {t("nav.signUp")}</Link>
            <Link href="/my-trips" className="col-span-2 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink-soft hover:bg-mist"><Map size={17} className="text-lagoon" /> {t("nav.myTrips")}</Link>
          </div>
        )}

        {user && (
          <>
            <div className="my-1 h-px bg-line" />
            <button type="button" onClick={() => { logout(); onClose(); router.push("/"); }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-soft hover:bg-bad-soft hover:text-bad">
              <LogOut size={17} /> {t("nav.signOut")}
            </button>
          </>
        )}
    </>
  );

  return (
    <>
      <div ref={box} role="dialog" aria-label={user ? t("nav.account") : t("nav.signIn")}
        className="absolute right-0 top-full z-50 mt-3 hidden w-72 rounded-2xl bg-white p-2 shadow-[var(--shadow-lift)] ring-1 ring-line sm:block">{content}</div>
      {/* Phones: a sheet from the bottom, in a portal so the bar's blur can't trap it */}
      {createPortal(
        <div className="sm:hidden">
          <div aria-hidden className="fixed inset-0 z-[70] bg-ink/30 backdrop-blur-[2px]" onClick={onClose} />
          <div data-sheet="account" role="dialog" aria-label={user ? t("nav.account") : t("nav.signIn")}
            className="fixed inset-x-0 bottom-0 z-[71] max-h-[85dvh] overflow-y-auto rounded-t-[1.75rem] bg-white p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-20px_50px_-20px_rgb(0_0_0/0.4)]">{content}</div>
        </div>, document.body)}
    </>
  );
}

function PanelLink({ href, icon, children }: { href: string; icon: ReactNode; children: ReactNode }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold text-ink hover:bg-mist hover:text-lagoon-deep">
      <span className="text-lagoon">{icon}</span>{children}
    </Link>
  );
}
