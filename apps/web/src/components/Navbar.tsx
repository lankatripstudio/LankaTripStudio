"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function Navbar() {
  const [copied, setCopied] = useState<"email" | "phone" | null>(null);
  const [copyError, setCopyError] = useState(false);
  const copySupport = async (value: string, kind: "email" | "phone") => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
      else {
        const input = document.createElement("textarea");
        input.value = value;
        input.style.position = "fixed";
        input.style.opacity = "0";
        document.body.appendChild(input);
        input.select();
        const success = document.execCommand("copy");
        input.remove();
        if (!success) throw new Error("Copy unavailable");
      }
      setCopied(kind); setCopyError(false);
    } catch { setCopied(null); setCopyError(true); }
  };
  const pathname = usePathname();
  const planningHref = pathname === "/" ? "#planning-models" : "/#planning-models";
  const { user, logout } = useAuth();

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
          <Dialog onOpenChange={(open) => { if (!open) { setCopied(null); setCopyError(false); } }}>
            <DialogTrigger className="rounded-lg border border-[#b6fce1]/50 px-3 py-1.5 text-xs font-bold text-[#b6fce1] hover:bg-[#b6fce1]/10">Contact Us</DialogTrigger>
            <DialogContent className="max-w-md border border-[#0d2b2a]/15 bg-[#f7fbf9] p-0 text-[#0d2b2a]">
              <DialogHeader className="rounded-t-xl bg-[#0d2b2a] px-6 py-5 text-white">
                <DialogTitle className="text-xl font-bold">Contact Lanka Trip Studio</DialogTitle>
                <DialogDescription className="text-sm text-[#d8e3e2]">Need help with an itinerary or booking? Reach our support team directly.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 px-6 pb-6">
                <div className="rounded-xl border border-[#0d2b2a]/15 bg-white p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#46636c]">Support email</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <a className="text-sm font-semibold underline underline-offset-2" href="mailto:support@lankatripstudio.com">support@lankatripstudio.com</a>
                    <button type="button" aria-label="Copy support email" onClick={() => void copySupport("support@lankatripstudio.com", "email")} className="rounded-full bg-[#b6fce1] px-3 py-1.5 text-xs font-bold">{copied === "email" ? "Copied" : "Copy"}</button>
                  </div>
                </div>
                <div className="rounded-xl border border-[#0d2b2a]/15 bg-white p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-[#46636c]">Phone and WhatsApp</p>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <a className="text-sm font-semibold underline underline-offset-2" href="tel:+94112345678">+94 11 234 5678</a>
                    <button type="button" aria-label="Copy support phone number" onClick={() => void copySupport("+94 11 234 5678", "phone")} className="rounded-full bg-[#b6fce1] px-3 py-1.5 text-xs font-bold">{copied === "phone" ? "Copied" : "Copy"}</button>
                  </div>
                </div>
                {copyError && <p role="alert" className="text-xs text-red-700">Copy is unavailable in this browser. Select the contact detail above to copy it.</p>}
                <DialogClose className="w-full rounded-full bg-[#0d2b2a] px-4 py-2.5 text-sm font-bold text-white">Close</DialogClose>
              </div>
            </DialogContent>
          </Dialog>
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
