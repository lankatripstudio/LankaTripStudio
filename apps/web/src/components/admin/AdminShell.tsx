"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { BarChart3, BedDouble, Building2, ExternalLink, FileClock, Handshake, Heart, Inbox, KeyRound, LayoutDashboard, Link2, LogOut, MapPinned, Menu, Mountain, Shapes, Store, Ticket, Wallet, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/site/Logo";
import { Spinner } from "@/components/ui/Feedback";
import { cx } from "@/lib/cx";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { group: "Catalog" },
  { href: "/admin/destinations", label: "Destinations", icon: MapPinned },
  { href: "/admin/tours", label: "Activities", icon: Ticket },
  { href: "/admin/hotels", label: "Hotels", icon: BedDouble },
  { href: "/admin/activities", label: "Highlights (places)", icon: Mountain },
  { href: "/admin/affiliate", label: "Affiliate links", icon: Link2 },
  { href: "/admin/interests", label: "Interests", icon: Heart },
  { href: "/admin/partners", label: "Booking partners", icon: Handshake },
  { href: "/admin/listings", label: "Listings & packages", icon: Store },
  { href: "/admin/categories", label: "Categories", icon: Shapes },
  { group: "Partners & trips" },
  { href: "/admin/suppliers", label: "Suppliers", icon: Building2 },
  { href: "/admin/enquiries", label: "Enquiries", icon: Inbox },
  { group: "Money & records" },
  { href: "/admin/finance", label: "Finance", icon: Wallet },
  { href: "/admin/audit", label: "Audit log", icon: FileClock },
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

  if (isLoading || !isAdmin) {
    return <div className="grid min-h-screen place-items-center text-ink-soft"><span className="flex items-center gap-2"><Spinner /> Checking access…</span></div>;
  }

  const nav = (
    <nav aria-label="Admin" className="flex flex-col gap-0.5">
      {NAV.map((item, index) => "group" in item ? (
        <p key={index} className="mb-1 mt-5 px-3 text-[0.7rem] font-bold uppercase tracking-[0.14em] text-white/40">{item.group}</p>
      ) : (
        <Link key={item.href} href={item.href}
          className={cx("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
            (item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href))
              ? "bg-white/12 text-white" : "text-white/65 hover:bg-white/6 hover:text-white")}>
          <item.icon size={18} /> {item.label}
        </Link>
      ))}
    </nav>
  );

  const footer = (
    <div className="mt-auto space-y-1 border-t border-white/10 pt-4">
      <p className="truncate px-3 text-xs text-white/45">Signed in as {user?.username || user?.email}</p>
      <Link href="/admin/account" className={cx("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
        pathname.startsWith("/admin/account") ? "bg-white/12 text-white" : "text-white/65 hover:bg-white/6 hover:text-white")}><KeyRound size={18} /> My account</Link>
      <Link href="/" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/65 hover:bg-white/6 hover:text-white"><ExternalLink size={18} /> View website</Link>
      <button onClick={() => { logout(); router.replace("/admin/login"); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-white/65 hover:bg-white/6 hover:text-white"><LogOut size={18} /> Sign out</button>
    </div>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16.5rem_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-dusk p-4 lg:flex">
        <div className="mb-4 px-2 py-2"><Logo light /></div>
        <p className="mb-2 flex items-center gap-2 px-3 text-xs font-semibold text-[#9cc9c1]"><BarChart3 size={14} /> Admin console</p>
        {nav}
        {footer}
      </aside>

      <header className="sticky top-0 z-40 flex h-16 items-center justify-between bg-dusk px-4 lg:hidden">
        <Logo light />
        <button onClick={() => setOpen((value) => !value)} aria-label="Menu" aria-expanded={open} className="grid size-10 place-items-center text-white">
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>
      {open && <div className="fixed inset-x-0 bottom-0 top-16 z-40 flex flex-col overflow-y-auto bg-dusk p-4 lg:hidden">{nav}{footer}</div>}

      <main className="min-w-0 px-4 py-8 md:px-8 lg:px-10 lg:py-10">{children}</main>
    </div>
  );
}
