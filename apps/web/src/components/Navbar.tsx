"use client";

import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/context/AuthContext";

export function Navbar() {
  const { user, isLoading, logout } = useAuth();
  const primaryRole = user?.roles?.[0] ?? "Traveler";

  return (
    <header className="sticky top-0 z-50 border-b border-[#d8e3e2]/15 bg-[#0c0f12] text-[#d8e3e2]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo & Wordmark */}
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/images/logo.jpeg"
            alt="Lanka Trip Studio"
            width={36}
            height={36}
            className="rounded-lg object-cover"
          />
          <span className="text-base font-bold tracking-tight text-white">
            Lanka Trip <span className="text-[#b6fce1]">Studio</span>
          </span>
        </Link>

        {/* Primary Navigation Links */}
        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          <Link
            href="/explore"
            className="text-[#d8e3e2]/80 transition hover:text-[#b6fce1]"
          >
            Explore Sri Lanka
          </Link>
          <Link
            href="/plan"
            className="text-[#d8e3e2]/80 transition hover:text-[#b6fce1]"
          >
            Trip Planner
          </Link>
          <Link className="text-[#d8e3e2]/80 transition hover:text-[#b6fce1]" 
            href="/bookings"
            > 
            My Bookings
          </Link>

          {user?.roles.some((r) => r === "Supplier" || r === "Admin") && (
          <Link
            href="/partner/supplier"
            className="text-[#b6fce1] transition hover:text-[#f6ff52]"
          >
            Supplier Portal
          </Link>
          )}

          {user?.roles.some((r) => r === "Planner" || r === "Agency" || r === "Admin") && (
          <Link
            href="/partner/planner"
            className="text-[#b6fce1] transition hover:text-[#f6ff52]"
          >
          Planner Workbench
          </Link>
          )}

          {user?.roles.includes("Admin") && (
  <Link
    href="/admin"
    className="text-[#b6fce1] transition hover:text-[#f6ff52]"
  >
    Admin Ops
  </Link>
)}
{user?.roles.some((r) => r === "Finance" || r === "Admin") && (
  <Link
    href="/finance"
    className="text-[#b6fce1] transition hover:text-[#f6ff52]"
  >
    Finance
  </Link>
)}  
        </nav>

        {/* Right Controls: Trip Basket + Auth State */}
        <div className="flex items-center gap-3">
          <Link
            href="/basket"
            className="rounded-lg bg-[#f6ff52] px-3.5 py-2 text-xs font-bold text-[#0c0f12] transition hover:brightness-95"
          >
            Trip basket
          </Link>

          {!isLoading && (
            <>
              {user ? (
                <div className="flex items-center gap-2.5 border-l border-[#d8e3e2]/15 pl-3">
                  <span className="rounded-full bg-[#b6fce1] px-2.5 py-0.5 text-xs font-bold text-[#0c0f12]">
                    {primaryRole}
                  </span>
                  <span className="hidden max-w-[160px] truncate text-xs text-[#d8e3e2]/90 sm:inline">
                    {user.email}
                  </span>
                  <button
                    type="button"
                    onClick={logout}
                    className="rounded-lg border border-[#d8e3e2]/25 px-3 py-1.5 text-xs font-medium text-[#d8e3e2] transition hover:border-[#b6fce1] hover:text-[#b6fce1]"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 border-l border-[#d8e3e2]/15 pl-3">
                  <Link
                    href="/login"
                    className="rounded-lg px-3 py-1.5 text-xs font-medium text-[#d8e3e2] transition hover:text-[#b6fce1]"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-lg bg-[#b6fce1] px-3 py-1.5 text-xs font-bold text-[#0c0f12] transition hover:brightness-95"
                  >
                    Get started
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;