"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { publicNavigation } from "@/lib/publicNavigation";
import { useLocalToday } from "@/lib/useLocalToday";
const subscribe = () => () => {};
const serverPath = () => "";

export function PublicChrome({ email }: { email: string }) {
  const pathname = usePathname();
  const breadcrumbPath = useSyncExternalStore(
    subscribe,
    () => pathname,
    serverPath,
  );
  const today = useLocalToday();
  if (pathname === "/") return null;
  if (
    ["/partner", "/admin", "/finance"].some((path) => pathname.startsWith(path))
  )
    return null;
  const crumbs = breadcrumbPath.split("/").filter(Boolean);
  return (
    <>
      {crumbs.length > 0 && (
        <nav
          aria-label="Breadcrumb"
          className="mx-auto flex max-w-7xl flex-wrap gap-2 px-4 pt-5 text-sm"
        >
          <Link href="/" className="underline">
            Home
          </Link>
          {crumbs.map((crumb, index) => (
            <span key={index}>
              {" "}
              /{" "}
              {index === crumbs.length - 1 ? (
                <span aria-current="page">
                  {decodeURIComponent(crumb).replaceAll("-", " ")}
                </span>
              ) : (
                <Link
                  className="underline"
                  href={`/${crumbs.slice(0, index + 1).join("/")}`}
                >
                  {crumb.replaceAll("-", " ")}
                </Link>
              )}
            </span>
          ))}
        </nav>
      )}
      <footer className="mt-12 bg-[#0c0f12] px-5 py-12 text-[#d8e3e2]">
        <div className="mx-auto grid max-w-7xl gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-editorial text-2xl text-[#b6fce1]">
              Lanka Trip Studio
            </p>
            <p className="mt-4 text-sm leading-7">
              Discover the island, shape your route and ask for help with the
              details. Your journey starts with a conversation.
            </p>
          </div>
          <nav aria-label="Explore">
            <p className="mb-4 font-bold">Explore Sri Lanka</p>
            {publicNavigation.map((link) => (
              <Link
                className="mb-3 block text-sm underline-offset-4 hover:underline"
                key={link.href}
                href={link.href}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <nav aria-label="Planning and policies">
            <p className="mb-4 font-bold">Plan with confidence</p>
            {[
              ["/plan", "Trip planner"],
              ["/explore", "Browse live catalog"],
              ["/bookings", "My bookings"],
              ["/basket", "Trip basket"],
              ["/refunds", "Cancellations and refunds"],
              ["/help", "Get Help"],
              ["/mission-vision", "Mission and vision"],
              ["/privacy-policy", "Privacy Policy"],
              ["/terms", "Terms"],
              ["/cookie-policy", "Cookie Policy"],
              ["/affiliate-disclosure", "Affiliate Disclosure"],
            ].map(([href, label]) => (
              <Link
                className="mb-3 block text-sm hover:underline"
                key={href}
                href={href}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div>
            <p className="mb-4 font-bold">Keep in touch</p>
            <a className="break-all text-sm underline" href={`mailto:${email}`}>
              {email}
            </a>
            <p className="mt-4 text-sm">Sri Lanka time · UTC+5:30</p>
            <p className="mt-3 text-sm">
              For an existing booking, keep your reference and contact the
              provider named on your confirmation.
            </p>
          </div>
        </div>
        <div className="mx-auto mt-10 flex max-w-7xl flex-wrap justify-between gap-4 border-t border-white/15 pt-6 text-xs">
          <p>© {today.slice(0, 4)} Lanka Trip Studio</p>
          <a href="#page-top" className="underline">
            Back to top ↑
          </a>
        </div>
      </footer>
      <Link
        href="/help"
        className="fixed right-4 bottom-4 z-30 rounded-full bg-[#f6ff52] px-5 py-3 text-sm font-bold text-[#0c0f12] shadow-lg"
      >
        Get Help
      </Link>
    </>
  );
}
