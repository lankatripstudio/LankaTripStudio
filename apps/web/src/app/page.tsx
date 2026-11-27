import Link from "next/link";
import { SRI_LANKA_PLACES } from "@/lib/sriLankaLocations";

const CATEGORIES = ["Stays", "Food", "Adventures", "Shows", "Transport"];
const DESTINATIONS = Object.values(SRI_LANKA_PLACES);

const HOW_IT_WORKS = [
  { title: "Discover", desc: "Places, search, filters" },
  { title: "Build", desc: "Stays, meals, activities" },
  { title: "Choose", desc: "Agency, planner, self" },
  { title: "Confirm", desc: "Price, payment, vouchers" },
  { title: "Travel", desc: "My trips, support, reviews" },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#d8e3e2] text-[#0c0f12]">
      {/* HERO SECTION (Screen 01 — Sigiriya Full-Bleed with Left Mist Gradient) */}
      <section className="relative overflow-hidden bg-[#cfdcd9]">
        <img
          src="/images/sigiriya.jpg"
          alt="Sigiriya Lion Rock, Sri Lanka"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(216,227,226,0.96) 0%, rgba(216,227,226,0.82) 34%, rgba(216,227,226,0.22) 65%, rgba(12,15,18,0.10) 100%)",
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-xl">
            <span className="inline-block rounded-full bg-[#f6ff52] px-3.5 py-1 text-[10px] font-extrabold tracking-widest text-[#0c0f12] uppercase">
              New • Registered in Sri Lanka
            </span>

            <h1 className="font-editorial mt-5 text-5xl leading-[1.03] font-bold tracking-tight text-[#0c0f12] sm:text-6xl">
              Bring the island
              <br />
              into your trip.
            </h1>

            <p className="mt-4 max-w-md text-sm leading-relaxed font-medium text-[#123a4a] sm:text-base">
              Stays, food, adventures, shows and transport in one plan.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/plan"
                className="rounded-full bg-[#f6ff52] px-7 py-3.5 text-xs font-extrabold text-[#0c0f12] shadow-sm transition hover:brightness-95"
              >
                Plan my trip →
              </Link>
              <Link
                href="/plan?mode=planner"
                className="rounded-full bg-white px-6 py-3.5 text-xs font-bold text-[#0c0f12] shadow-sm transition hover:bg-[#f7f9f9]"
              >
                Book a free planning call
              </Link>
            </div>

            <div className="mt-7 inline-flex flex-wrap items-center gap-4 border-l-2 border-[#0c0f12] pl-3 text-[11px] font-bold text-[#0c0f12]">
              <span>Pay securely</span>
              <span>•</span>
              <span>Clear refund rules</span>
              <span>•</span>
              <span>Voucher after confirmation</span>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <p className="text-xs font-extrabold tracking-widest text-[#123a4a] uppercase">Your journey, your choice</p>
        <h2 className="font-editorial mt-2 text-3xl font-bold text-[#0c0f12]">Choose how you wish to travel</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {[
            { title: "Model A — Travel Agency", description: "Plan your trip through a verified Sri Lankan travel agency (ready-made packages or custom interest-based plans).", href: "/agencies", action: "Explore agencies" },
            { title: "Model B — Plan with Lanka Trip Studio", description: "Build your own complete day-by-day Sri Lankan itinerary under the guidance of Lanka Trip Studio and book every stop.", href: "/plan?model=B", action: "Build my itinerary" },
            { title: "Model C — Book Specific Locations Only", description: "Browse and book individual places directly—hotels, restaurants, night clubs, pubs, adventures, and transport.", href: "/explore?model=C", action: "Browse locations" },
          ].map((model) => (
            <Link key={model.href} href={model.href} className="flex flex-col rounded-3xl border border-[#123a4a]/15 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
              <h3 className="font-editorial text-xl font-bold text-[#0c0f12]">{model.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-[#123a4a]">{model.description}</p>
              <span className="mt-6 self-start rounded-full bg-[#f6ff52] px-5 py-2 text-xs font-extrabold text-[#0c0f12]">{model.action} →</span>
            </Link>
          ))}
        </div>
      </section>

      {/* MINT EXPLORE STRIP */}
      <div className="border-y border-[#123a4a]/10 bg-[#b6fce1]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2.5 px-4 py-3.5 sm:px-6 lg:px-8">
          <span className="mr-1 text-xs font-extrabold text-[#0c0f12]">
            Explore:
          </span>
          {CATEGORIES.map((cat) => (
            <Link
              key={cat}
              href={`/explore?category=${encodeURIComponent(cat)}`}
              className="rounded-full border border-[#0c0f12]/25 bg-white/80 px-4 py-1.5 text-xs font-bold text-[#0c0f12] transition hover:bg-[#0c0f12] hover:text-[#f6ff52]"
            >
              {cat}
            </Link>
          ))}
        </div>
      </div>

      {/* POPULAR DESTINATIONS */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-3xl font-bold text-[#0c0f12]">
              Popular destinations
            </h2>
            <p className="mt-1 text-xs text-[#46636c]">
              Pick a place, then add stays, meals and activities to your trip.
            </p>
          </div>
          <Link
            href="/explore"
            className="rounded-full border border-[#123a4a]/20 bg-white px-5 py-2 text-xs font-bold text-[#0c0f12] hover:border-[#0c0f12]"
          >
            View all destinations →
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {DESTINATIONS.map((dest) => (
            <Link
              key={dest.name}
              href={`/explore?destination=${encodeURIComponent(dest.name)}`}
              className="group overflow-hidden rounded-3xl border border-[#123a4a]/10 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="relative h-40 w-full overflow-hidden bg-[#123a4a]">
                <img
                  src={dest.imageUrl}
                  alt={dest.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  loading="lazy"
                />
              </div>
              <div className="flex items-center justify-between p-4">
                <div>
                  <h3 className="text-base font-extrabold text-[#0c0f12]">
                    {dest.name}
                  </h3>
                  <p className="text-[11px] font-medium text-[#46636c]">
                    {dest.region}
                  </p>
                </div>
                <span className="rounded-full bg-[#f6ff52] px-3 py-1 text-[11px] font-extrabold text-[#0c0f12]">
                  Explore
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS DARK FOOTER BAND */}
      <footer
        id="how-it-works"
        className="border-t border-white/10 bg-[#0c0f12] text-white"
      >
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <h2 className="font-editorial text-2xl font-bold text-white">
                How it works
              </h2>
              <p className="mt-1 text-xs text-[#d8e3e2]/70">
                From first idea to voucher in five steps
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 lg:col-span-9">
              {HOW_IT_WORKS.map((step) => (
                <div
                  key={step.title}
                  className="rounded-2xl border border-white/10 bg-[#14191f] p-4"
                >
                  <p className="text-xs font-extrabold text-[#f6ff52]">
                    {step.title}
                  </p>
                  <p className="mt-1 text-[11px] text-[#d8e3e2]/75">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-[11px] text-[#d8e3e2]/60">
            <span>Lanka Trip Studio • Your island, your way</span>
            <div className="flex gap-4">
              {CATEGORIES.map((c) => (
                <Link
                  key={c}
                  href={`/explore?category=${encodeURIComponent(c)}`}
                  className="hover:text-[#b6fce1]"
                >
                  {c}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
