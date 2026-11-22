import Link from "next/link";

const REGIONS = [
  {
    name: "Sigiriya & Cultural Triangle",
    tag: "Heritage & UNESCO",
    description:
      "Sunrise ascents of Lion Rock, ancient Polonnaruwa ruins, and private archaeological guides.",
  },
  {
    name: "Ella & Hill Country",
    tag: "Misty Tea Estates",
    description:
      "Scenic Pekoe Trail treks, Nine Arches Bridge walks, and highland boutique estates.",
  },
  {
    name: "Galle & South Coast",
    tag: "Colonial & Ocean",
    description:
      "Restored Dutch-colonial villas inside Galle Fort, surf bays, and sunset rampart walks.",
  },
  {
    name: "Yala & Wildlife",
    tag: "Leopard Safaris",
    description:
      "Dawn 4x4 safaris with seasoned wildlife trackers and eco-safari camps.",
  },
];

export default function HomePage() {
  return (
    <main>
      {/* Hero Section */}
      <section className="bg-[#0c0f12] text-[#d8e3e2]">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#123a4a] px-3.5 py-1 text-xs font-semibold text-[#b6fce1]">
            <span className="h-2 w-2 rounded-full bg-[#f6ff52]" />
            SLTDA-Verified Local Partners & Transparent USD Pricing
          </span>

          <h1 className="mt-6 max-w-3xl text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Design your custom Sri Lanka journey,{" "}
            <span className="text-[#b6fce1]">day by day.</span>
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#d8e3e2]/80 sm:text-lg">
            Build a personalized itinerary with verified boutique stays,
            chauffeur-guides, and wildlife safaris—start planning as a guest
            before you even create an account.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/plan"
              className="rounded-xl bg-[#f6ff52] px-6 py-3.5 text-sm font-bold text-[#0c0f12] transition hover:brightness-95"
            >
              Start 3-Step Trip Planner
            </Link>
            <Link
              href="/explore"
              className="rounded-xl border border-[#d8e3e2]/25 px-6 py-3.5 text-sm font-semibold text-white transition hover:border-[#b6fce1] hover:text-[#b6fce1]"
            >
              Explore Experiences
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 border-t border-[#d8e3e2]/15 pt-8 sm:grid-cols-3">
            <div>
              <p className="text-lg font-bold text-[#b6fce1]">Guest-First Drafting</p>
              <p className="mt-1 text-xs text-[#d8e3e2]/70">
                Build your multi-day route first and claim it to your account anytime.
              </p>
            </div>
            <div>
              <p className="text-lg font-bold text-[#b6fce1]">4-Hour SLA Quotes</p>
              <p className="mt-1 text-xs text-[#d8e3e2]/70">
                Direct supplier availability checks with locked-in itemized pricing.
              </p>
            </div>
            <div>
              <p className="text-lg font-bold text-[#b6fce1]">Instant Digital Vouchers</p>
              <p className="mt-1 text-xs text-[#d8e3e2]/70">
                Pay deposit or full balance securely via PayHere or Stripe.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Regions */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-[#0c0f12]">
              Iconic Sri Lankan Regions
            </h2>
            <p className="mt-1 text-sm text-[#46636c]">
              Filter verified stays, experiences, and chauffeur transport by destination.
            </p>
          </div>
          <Link
            href="/explore"
            className="text-sm font-semibold text-[#0c0f12] underline decoration-[#b6fce1] decoration-2 underline-offset-4"
          >
            View full catalog →
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {REGIONS.map((region) => (
            <div
              key={region.name}
              className="flex flex-col justify-between rounded-2xl border border-[#123a4a]/10 bg-white p-6 shadow-sm"
            >
              <div>
                <span className="inline-block rounded-full bg-[#b6fce1] px-3 py-1 text-xs font-semibold text-[#0c0f12]">
                  {region.tag}
                </span>
                <h3 className="mt-3 text-lg font-bold text-[#0c0f12]">
                  {region.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#46636c]">
                  {region.description}
                </p>
              </div>
              <Link
                href={`/explore?destination=${encodeURIComponent(
                  region.name.split(" ")[0]
                )}`}
                className="mt-6 inline-flex items-center text-xs font-bold text-[#123a4a] hover:text-[#0c0f12]"
              >
                Browse {region.name.split(" ")[0]} →
              </Link>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}