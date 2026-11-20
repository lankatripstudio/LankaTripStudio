import Image from "next/image";
import Link from "next/link";

export function Navbar() {
  return (
    <header className="w-full bg-[#0c0f12] text-white border-b border-[#1c242b]">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/images/logo.jpeg"
            alt="Lanka Trip Studio"
            width={40}
            height={40}
            className="rounded-md object-contain"
            priority
          />
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-wider text-white">
              LANKA TRIP
            </span>
            <span className="block text-[10px] tracking-[0.25em] text-[#b6fce1]">
              STUDIO
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#d8e3e2]">
          <Link href="/explore" className="hover:text-white transition-colors">
            Explore
          </Link>
          <Link href="/plan" className="hover:text-white transition-colors">
            Plan
          </Link>
          <Link href="/my-trips" className="hover:text-white transition-colors">
            My trips
          </Link>
          <Link href="/help" className="hover:text-white transition-colors">
            Help
          </Link>
        </nav>

        <Link
          href="/basket"
          className="rounded-full bg-[#f6ff52] px-4 py-2 text-xs font-semibold text-[#0c0f12] hover:opacity-90 transition-opacity"
        >
          Trip basket
        </Link>
      </div>
    </header>
  );
}