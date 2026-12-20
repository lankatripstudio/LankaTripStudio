"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BedDouble, Building2, CarFront, ExternalLink, FileClock, Handshake, Heart, Inbox, LayoutDashboard, Link2, LogOut, MapPinned, Menu, Mountain, Plane, Store, Ticket, Type, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/site/Logo";
import { Spinner } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { cx } from "@/lib/cx";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { group: "Website" },
  { href: "/admin/destinations", label: "Destinations", icon: MapPinned },
  { href: "/admin/tours", label: "Activities", icon: Ticket },
  { href: "/admin/hotels", label: "Hotels", icon: BedDouble },
  { href: "/admin/flights", label: "Flights", icon: Plane },
  { href: "/admin/cars", label: "Car rental", icon: CarFront },
  { href: "/admin/activities", label: "Places to see", icon: Mountain },
  { href: "/admin/content", label: "Website text", icon: Type },
  { href: "/admin/partners", label: "Partner logos", icon: Handshake },
  { href: "/admin/interests", label: "Interests", icon: Heart },
  { group: "Earnings" },
  { href: "/admin/affiliate", label: "Affiliate links", icon: Link2 },
  { group: "Travellers & suppliers" },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
  { href: "/admin/suppliers", label: "Suppliers", icon: Building2 },
  { href: "/admin/listings", label: "Supplier listings", icon: Store },
  { group: "Records" },
  { href: "/admin/audit", label: "Change history", icon: FileClock },
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (next: (value: boolean) => boolean) => setOpenOn(next(open) ? pathname : null);
  const isAdmin = Boolean(user?.roles.includes("Admin"));

  useEffect(() => { if (!isLoading && !isAdmin) router.replace("/admin/login"); }, [isLoading, isAdmin, router]);
  // Any admin request that comes back "not signed in" opens a pop-up instead of failing quietly.
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    const show = () => setExpired(true);
    window.addEventListener("lts:session-expired", show);
    return () => window.removeEventListener("lts:session-expired", show);
  }, []);
  // While the phone menu is open, the page behind it must not scroll.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  const signInAgain = () => { setExpired(false); logout(); router.replace("/admin/login"); };
  const expiredDialog = (
    <ConfirmDialog open={expired} title="Please sign in again" confirmLabel="Sign in" cancelLabel="Stay on this page"
      onConfirm={signInAgain} onCancel={() => setExpired(false)}>
      For your security, admin sessions end after a while. Anything you typed in an open form stays here — copy it first if you need to, then sign in again.
    </ConfirmDialog>
  );

  if (isLoading || !isAdmin) {
    return <div className="grid min-h-screen place-items-center text-ink-soft"><span className="flex items-center gap-2"><Spinner /> Checking access…</span></div>;
  }

  const isActive = (href: string) => href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
  const linkClass = (active: boolean) => cx("flex items-center gap-3 rounded-xl px-3 py-2 text-[0.9rem] font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-sun",
    active ? "bg-white text-lagoon-deep shadow-sm" : "text-white/75 hover:bg-white/10 hover:text-white");

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-0.5">
      {NAV.map((item, index) => "group" in item ? (
        <p key={index} className="mb-1 mt-5 px-3 text-[0.66rem] font-bold uppercase tracking-[0.16em] text-white/45 first:mt-1">{item.group}</p>
      ) : (
        <Link key={item.href} href={item.href} aria-current={isActive(item.href) ? "page" : undefined} className={linkClass(isActive(item.href))}>
          <item.icon size={17} className="shrink-0" /> <span className="truncate">{item.label}</span>
        </Link>
      ))}
    </nav>
  );

  const name = user?.fullName || user?.username || user?.email || "Admin";
  const iconButton = "grid size-9 place-items-center rounded-lg text-white/70 outline-none transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-sun";
  const footer = (
    <div className="flex items-center gap-2 border-t border-white/10 pt-3">
      <Link href="/admin/account" title="My account" className={cx("flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2 py-1.5 outline-none transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sun",
        isActive("/admin/account") && "bg-white/10")}>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sun text-sm font-bold text-dusk">{name.slice(0, 1).toUpperCase()}</span>
        <span className="min-w-0"><span className="block truncate text-sm font-semibold text-white">{name}</span><span className="block text-[0.7rem] text-white/50">My account</span></span>
      </Link>
      <Link href="/" target="_blank" title="View website" aria-label="View website" className={iconButton}><ExternalLink size={17} /></Link>
      <button type="button" title="Sign out" aria-label="Sign out" onClick={() => { logout(); router.replace("/admin/login"); }} className={iconButton}><LogOut size={17} /></button>
    </div>
  );

  return (
    <div className="min-h-screen bg-mist lg:grid lg:grid-cols-[16rem_1fr]">
      {expiredDialog}
      {/* Desktop sidebar: fixed height, its own scroll, so every item is always reachable. */}
      <aside className="sticky top-0 hidden h-dvh flex-col bg-dusk lg:flex">
        <div className="shrink-0 px-5 pb-3 pt-5"><Logo light href="/admin" label="Admin overview" /></div>
        <div className="admin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4">{nav}</div>
        <div className="shrink-0 px-3 pb-3">{footer}</div>
      </aside>

      <header className="sticky top-0 z-50 flex h-16 items-center justify-between bg-dusk px-4 lg:hidden">
        <Logo light href="/admin" label="Admin overview" />
        <button type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}
          className="grid size-11 place-items-center rounded-xl text-white hover:bg-white/10">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>
      {open && (
        <div className="fixed inset-x-0 bottom-0 top-16 z-50 flex flex-col bg-dusk lg:hidden">
          <div className="admin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain p-3">{nav}</div>
          <div className="shrink-0 p-3">{footer}</div>
        </div>
      )}

      <main className="min-w-0 px-4 py-6 md:px-8 lg:px-10 lg:py-9"><div className="mx-auto max-w-[90rem]">{children}</div></main>
    </div>
  );
}
