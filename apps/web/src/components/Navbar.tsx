"use client";

import { publicNavigation } from "@/lib/publicNavigation";
import type { MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { handleImageError } from "@/lib/imageFallback";

export function Navbar() {
  const pathname = usePathname();
  const planningHref = pathname === "/" ? "#planning-models" : "/#planning-models";
  const { user, logout } = useAuth();
  const scrollToHomeSection = (event: MouseEvent<HTMLAnchorElement>, id: "about-us" | "contact-us") => {
    if (pathname !== "/") return;
    const section = document.getElementById(id);
    if (!section) return;
    event.preventDefault();
    window.history.pushState(null, "", `/#${id}`);
    section.scrollIntoView({ behavior: "smooth" });
  };

  // Hide top traveler bar on dark-rail workspace routes
  const isWorkspaceRoute =
    pathname?.startsWith("/partner") ||
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/finance");

  if (isWorkspaceRoute) return null;

  const navLinkClass = (href: string) =>
    `text-xs font-semibold transition ${
      pathname === href
        ? "text-[#f6ff52]"
        : "text-[#d8e3e2]/85 hover:text-[#b6fce1]"
    }`;

  // Resolve a single primary workspace link per role (no multi-pill clutter for Admin)
  const primaryWorkspace = user?.roles.includes("Admin")
    ? { href: "/admin", label: "Admin Console", accent: true }
    : user?.roles.includes("Finance")
      ? { href: "/finance", label: "Finance Console", accent: false }
      : user?.roles.includes("Planner")
        ? { href: "/partner/planner", label: "Planner Desk", accent: false }
        : user?.roles.includes("Agency")
          ? { href: "/partner/agency", label: "Agency Portal", accent: false }
          : user?.roles.includes("Supplier")
            ? { href: "/partner/supplier", label: "Supplier Portal", accent: false }
            : null;

  const mobileNavigation = [
    { href: "/explore", label: "Explore" },
    { href: "/#planning-models", label: "Plan" },
    { href: "/bookings", label: "Bookings" },
    { href: "/#how-it-works", label: "Help" },
    { href: "/#about-us", label: "About Us" },
    { href: "/#contact-us", label: "Contact Us" },
    { href: "/history", label: "History and Graph" },
    ...publicNavigation,
    { href: "/help", label: "Get Help" },
    ...(!user ? [{ href: "/register", label: "Join" }] : []),
    ...(primaryWorkspace ? [{ href: primaryWorkspace.href, label: primaryWorkspace.label }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0c0f12] text-[#d8e3e2]">
      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Mark */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <img
            src="/images/logo.jpeg"
            alt="Lanka Trip Studio"
            onError={handleImageError}
            className="h-9 w-9 rounded-lg object-contain"
          />
          <div className="leading-none">
            <span className="block text-xs font-extrabold tracking-widest text-white uppercase">
              Lanka Trip
            </span>
            <span className="block text-[10px] font-semibold tracking-widest text-[#b6fce1] uppercase">
              Studio
            </span>
          </div>
        </Link>

        {/* Primary Traveler Navigation */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-2 md:flex xl:gap-5">
          <Link href="/explore" className={navLinkClass("/explore")}>
            Explore
          </Link>
          <Link href={planningHref} className={navLinkClass("/plan")}>
            Plan
          </Link>
          <Link href="/bookings" className={navLinkClass("/bookings")}>
            Bookings
          </Link>
          <Link href="/#how-it-works" className={navLinkClass("/#how-it-works")}>
            Help
          </Link>
          <Link href="/#about-us" onClick={(event) => scrollToHomeSection(event, "about-us")} className={navLinkClass("/#about-us")}>
            About Us
          </Link>
          <Link href="/#contact-us" onClick={(event) => scrollToHomeSection(event, "contact-us")} className={navLinkClass("/#contact-us")}>
            Contact Us
          </Link>

          <details className="relative">
            <summary className="cursor-pointer text-xs font-semibold text-[#b6fce1] hover:text-[#f6ff52]">Discover more</summary>
            <nav aria-label="More travel pages" className="absolute right-0 top-8 grid w-56 gap-1 rounded-2xl border border-white/15 bg-[#0c0f12] p-3 shadow-2xl">
              {publicNavigation.map((link) => <Link key={link.href} href={link.href} onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")} className="rounded-lg px-3 py-2.5 text-xs font-semibold text-[#d8e3e2] transition hover:bg-[#b6fce1]/10 hover:text-[#b6fce1]">{link.label}</Link>)}
              <Link href="/history" className="rounded-lg px-3 py-2.5 text-xs font-semibold text-[#d8e3e2] transition hover:bg-[#b6fce1]/10 hover:text-[#b6fce1] xl:hidden">History and Graph</Link>
              {primaryWorkspace && <Link href={primaryWorkspace.href} className="rounded-lg px-3 py-2.5 text-xs font-semibold text-[#d8e3e2] transition hover:bg-[#b6fce1]/10 hover:text-[#b6fce1] xl:hidden">{primaryWorkspace.label}</Link>}
            </nav>
          </details>
          {primaryWorkspace && (
            <Link
              href={primaryWorkspace.href}
              className={`hidden rounded-full bg-[#1c242b] px-3.5 py-1.5 text-[11px] font-bold transition xl:inline-flex ${
                primaryWorkspace.accent
                  ? "text-[#f6ff52] hover:bg-[#2c3843]"
                  : "text-[#b6fce1] hover:text-[#f6ff52]"
              }`}
            >
              {primaryWorkspace.label}
            </Link>
          )}
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-2 xl:gap-3">
          <Link
            href="/history"
            className="hidden rounded-full bg-[#f6ff52] px-4 py-1.5 text-xs font-extrabold text-[#0c0f12] transition hover:brightness-95 xl:inline-flex"
          >
            History and Graph
          </Link>

          {user ? (
            <div className="flex items-center gap-2.5">
              <span className="hidden rounded-full bg-[#b6fce1]/15 px-2.5 py-1 text-[11px] font-bold text-[#b6fce1] sm:inline-block">
                {user.roles[0]}
              </span>
              <button
                type="button"
                onClick={logout}
                className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-[#d8e3e2] hover:bg-white/10"
              >
                Sign out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-2.5 py-1.5 text-xs font-semibold text-[#d8e3e2] hover:text-white"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="hidden rounded-lg border border-[#b6fce1]/40 px-3 py-1.5 text-xs font-bold text-[#b6fce1] hover:bg-[#b6fce1]/10 sm:inline-flex"
              >
                Join
              </Link>
            </div>
          )}
        </div>
        <details className="md:hidden">
          <summary className="cursor-pointer rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-[#b6fce1]">Menu</summary>
          <nav aria-label="Mobile navigation" className="absolute right-0 top-full z-50 mt-2 grid max-h-[calc(100vh-5rem)] w-72 max-w-[calc(100vw-2rem)] grid-cols-2 gap-2 overflow-y-auto rounded-2xl border border-white/15 bg-[#0c0f12] p-3 shadow-2xl">
            {mobileNavigation.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-xl px-3 py-2 text-xs font-semibold transition hover:bg-white/10 hover:text-[#b6fce1]"
                onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </details>
      </div>
    </header>
  );
}
