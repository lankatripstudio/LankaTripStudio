"use client";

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

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0c0f12] text-[#d8e3e2]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Mark */}
        <Link href="/" className="flex items-center gap-2.5">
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
        <nav className="hidden items-center gap-7 md:flex">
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

          {primaryWorkspace && (
            <Link
              href={primaryWorkspace.href}
              className={`rounded-full bg-[#1c242b] px-3.5 py-1.5 text-[11px] font-bold transition ${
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
        <div className="flex items-center gap-3">
          <Link
            href="/history"
            className="rounded-full bg-[#f6ff52] px-4 py-1.5 text-xs font-extrabold text-[#0c0f12] transition hover:brightness-95"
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
                className="rounded-lg border border-[#b6fce1]/40 px-3 py-1.5 text-xs font-bold text-[#b6fce1] hover:bg-[#b6fce1]/10"
              >
                Join
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
