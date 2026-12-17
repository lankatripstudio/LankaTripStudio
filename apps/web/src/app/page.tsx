import Link from "next/link";
import { LandingJourneys, LandingStories } from "@/components/LandingContent";
import type { Metadata } from "next";
import { HeroSlideshow } from "@/components/HeroSlideshow";
import { FreeCallBookingModal } from "@/components/FreeCallBookingModal";
import { FallbackImage } from "@/components/FallbackImage";
import { SRI_LANKA_PLACES } from "@/lib/sriLankaLocations";
import { OPERATOR_NAME, SITE_URL, SUPPORT_EMAIL } from "@/lib/publicSite";

const HOME_DESCRIPTION =
  "Plan your Sri Lanka trip with personalized itineraries based on your interests. Explore destinations, cultural experiences, wildlife and beautiful beaches.";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  title: "Sri Lanka Travel Planner & Custom Itineraries | Lanka Trip Studio",
  description: HOME_DESCRIPTION,
  keywords: [
    "Sri Lanka travel planner",
    "tailor-made Sri Lanka tours",
    "custom Sri Lanka itineraries",
    "personalized Sri Lanka trip",
    "7-day Sri Lanka itinerary",
    "10-day Sri Lanka itinerary",
    "2-week Sri Lanka route",
    "Colombo to Ella train",
    "private driver Sri Lanka",
    "Sri Lanka wildlife safari tours",
    "Cultural Triangle heritage",
    "Sri Lanka surf trips",
    "luxury Sri Lanka resorts",
    "Sigiriya Lion Rock",
    "Ella Nine Arch Bridge",
    "Nuwara Eliya tea plantations",
    "Mirissa beaches",
    "Yala National Park safari",
    "Galle Fort",
    "Kandy Temple of the Tooth",
  ],
  openGraph: {
    title: "Plan a Sri Lanka Trip That Feels Like Yours | Lanka Trip Studio",
    description: HOME_DESCRIPTION,
    type: "website",
    locale: "en_LK",
    siteName: "Lanka Trip Studio",
  },
};

const CATEGORIES = ["Stays", "Food", "Adventures", "Shows", "Transport"];
const DESTINATIONS = Object.values(SRI_LANKA_PLACES);

const PLANNING_FEATURES = [
  {
    title: "Start with your interests",
    description:
      "Choose wildlife safaris, Cultural Triangle heritage, surf trips, Colombo to Ella rail journeys, South Coast beaches or luxury resorts. We match the destinations that fit.",
  },
  {
    title: "Travel at a human pace",
    description:
      "Shape a 7-day, 10-day or 2-week Sri Lanka route with minimum stay pacing, the shortest practical driving routes, and private driver or guide options.",
  },
  {
    title: "Bring in local expertise",
    description:
      "Send your itinerary to a Sri Lankan travel agency to discuss tour packages, hotel checks and trip arrangements.",
  },
];

const POPULAR_ROUTES = [
  { title: "7-day Sri Lanka route", detail: "A first taste of the island", href: "/plan" },
  { title: "10-day Sri Lanka itinerary", detail: "Culture, hills and coast", href: "/plan" },
  { title: "Colombo to Ella rail journey", detail: "Tea country and Nine Arch Bridge", href: "/explore?destination=Ella" },
  { title: "Sigiriya from Kandy", detail: "Cultural Triangle heritage", href: "/explore?destination=Sigiriya" },
  { title: "Yala National Park safari", detail: "Wildlife and the deep south", href: "/explore?destination=Yala" },
  { title: "Galle Fort & South Sri Lanka beaches", detail: "Heritage streets and sandy bays", href: "/explore?destination=Galle" },
];

const HOW_IT_WORKS = [
  { title: "Discover", desc: "Places, search, filters" },
  { title: "Build", desc: "Stays, meals, activities" },
  { title: "Choose", desc: "Agency, planner, self" },
  { title: "Confirm", desc: "Price, payment, vouchers" },
  { title: "Travel", desc: "My trips, support, reviews" },
];

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      name: "Lanka Trip Studio",
      description: HOME_DESCRIPTION,
      areaServed: { "@type": "Country", name: "Sri Lanka" },
      "@id": `${SITE_URL}/#organization`,
      url: SITE_URL,
    },
    {
      "@type": "WebSite",
      name: "Lanka Trip Studio",
      description: HOME_DESCRIPTION,
      inLanguage: "en",
      about: { "@type": "Place", name: "Sri Lanka" },
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#d8e3e2] text-[#0c0f12]">
      {/* Sri Lanka's signature experiences, one scene at a time. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />

      <HeroSlideshow>
        <div className="max-w-xl">
          <div className="max-w-xl">
            <span className="inline-block rounded-full bg-[#f6ff52] px-3.5 py-1 text-[10px] font-extrabold tracking-widest text-[#0c0f12] uppercase">
              New • Registered in Sri Lanka
            </span>

            <h1 className="font-editorial mt-5 text-5xl leading-[1.03] font-bold tracking-tight text-white sm:text-6xl">
              Bring the island
              <br />
              into your trip.
            </h1>

            <p className="mt-4 max-w-md text-sm leading-relaxed font-medium text-[#e7f4ef] sm:text-base">
              Stays, food, adventures, shows and transport in one plan.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="#planning-models"
                className="rounded-full bg-[#f6ff52] px-7 py-3.5 text-xs font-extrabold text-[#0c0f12] shadow-sm transition hover:brightness-95"
              >
                Plan my trip →
              </Link>
              <FreeCallBookingModal
                label="Book a free planning call"
                className="rounded-full bg-white px-6 py-3.5 text-xs font-bold text-[#0c0f12] shadow-sm transition hover:bg-[#f7f9f9]"
              />
            </div>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs font-bold text-[#b6fce1]">
              <Link href="/explore" className="underline-offset-4 hover:underline">Explore destinations →</Link>
              <Link href="/agencies" className="underline-offset-4 hover:underline">Find a travel agency →</Link>
            </div>

            <div className="mt-7 inline-flex flex-wrap items-center gap-4 border-l-2 border-[#b6fce1] pl-3 text-[11px] font-bold text-white/90">
              <span>Online payments are currently unavailable. Confirm booking and cancellation terms with your provider.</span>
            </div>
          </div>
        </div>
      </HeroSlideshow>

      <section className="bg-[#0d2b2a] px-4 py-12 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <p className="text-[11px] font-extrabold tracking-[0.18em] text-[#b6fce1] uppercase">Built around your interests</p>
          <div className="mt-3 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-12">
            <div>
              <h2 className="font-editorial max-w-xl text-3xl font-bold leading-tight sm:text-4xl">
                A Sri Lanka trip that fits the way you travel.
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#d8e3e2]">
                Lanka Trip Studio is a bespoke Sri Lanka travel planner for tailor-made tours and custom itineraries, from your first idea to a ready-to-book route.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {PLANNING_FEATURES.map((feature) => (
                <div key={feature.title} className="rounded-2xl border border-[#b6fce1]/20 bg-white/5 p-4">
                  <h3 className="font-editorial text-lg font-semibold text-[#b6fce1]">{feature.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#e2eeeb]">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-6">
            <FreeCallBookingModal
              label="Book a free consultation"
              className="rounded-full border border-[#b6fce1] px-5 py-2.5 text-xs font-bold text-[#b6fce1] transition hover:bg-[#b6fce1] hover:text-[#0d2b2a]"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold tracking-[0.16em] text-[#46636c] uppercase">Start somewhere inspiring</p>
            <h2 className="font-editorial mt-2 text-3xl font-bold text-[#0d2b2a]">Popular Sri Lanka Routes & Experiences</h2>
          </div>
          <Link href="#planning-models" className="text-xs font-bold text-[#0d2b2a] underline decoration-[#0d2b2a]/40 underline-offset-4 hover:decoration-[#0d2b2a]">
            Build your own route →
          </Link>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {POPULAR_ROUTES.map((item) => (
            <Link key={item.title} href={item.href} className="group flex items-center justify-between gap-4 rounded-2xl border border-[#0d2b2a]/15 bg-white px-5 py-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#0d2b2a]/40 hover:shadow-md">
              <span>
                <span className="block text-sm font-extrabold text-[#0d2b2a]">{item.title}</span>
                <span className="mt-1 block text-xs text-[#46636c]">{item.detail}</span>
              </span>
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#b6fce1] text-[#0d2b2a] transition group-hover:translate-x-0.5">→</span>
            </Link>
          ))}
        </div>
      </section>

      <section id="planning-models" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-6 lg:px-8">
        <p className="text-xs font-extrabold tracking-widest text-[#123a4a] uppercase">Your journey, your choice</p>
        <h2 className="font-editorial mt-2 text-3xl font-bold text-[#0c0f12]">Choose how you wish to travel</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {[
            { title: "Model A — Travel Agency", description: "Browse Sri Lankan travel agencies, then ask your chosen agency to design a route around your interests.", href: "/agencies", action: "Find an agency" },
            { title: "Model B — Plan with Lanka Trip Studio", description: "Build your own complete day-by-day Sri Lankan itinerary under the guidance of Lanka Trip Studio and book every stop.", href: "/plan?model=B", action: "Build my itinerary" },
            { title: "Model C — Choose Specific Locations", description: "Browse hotels, dining, adventures, and transport to add to your trip basket.", href: "/explore?model=C", action: "Browse locations" },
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

      <LandingJourneys />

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
                <FallbackImage
                  src={dest.imageUrl}
                  alt={`${dest.name}, Sri Lanka`}
                  fill
                  sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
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

      <div className="mx-auto max-w-7xl px-4 pb-8 sm:px-6 lg:px-8"><Link href="/destinations" className="inline-flex rounded-full border border-[#123a4a]/20 bg-white px-5 py-2.5 text-xs font-bold transition hover:bg-[#0d2b2a] hover:text-[#b6fce1]">Read our destination guides &rarr;</Link></div>
      <LandingStories />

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

          <div className="mt-10 grid gap-5 border-t border-white/10 pt-8 md:grid-cols-2">
            <section id="about-us" aria-labelledby="about-us-title" className="scroll-mt-24 rounded-2xl border border-white/10 bg-[#14191f] p-6">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#b6fce1]">The team behind your trip</p>
              <h2 id="about-us-title" className="font-editorial mt-2 text-2xl font-bold text-white">About Us</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#d8e3e2]">
                Lanka Trip Studio helps travellers plan Sri Lanka itineraries, explore bookable experiences and request agency proposals. Check your quote or confirmation to see who is responsible for the booking and support.
              </p>
              {OPERATOR_NAME && <p className="mt-3 text-sm text-[#d8e3e2]">Website operator: {OPERATOR_NAME}</p>}
            </section>
            <section id="contact-us" aria-labelledby="contact-us-title" className="scroll-mt-24 rounded-2xl border border-white/10 bg-[#14191f] p-6">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#b6fce1]">Here when you need us</p>
              <h2 id="contact-us-title" className="font-editorial mt-2 text-2xl font-bold text-white">Contact Us</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#d8e3e2]">Email us for help using the planner or with a Lanka Trip Studio booking. For an agency or external booking, use the contact on the provider’s confirmation.</p>
              <div className="mt-4 flex flex-col gap-2 text-sm">
                <a href={`mailto:${SUPPORT_EMAIL}?subject=Lanka%20Trip%20Studio%20Inquiry`} className="w-fit font-semibold text-[#b6fce1] underline decoration-[#b6fce1]/50 underline-offset-4 hover:text-white">{SUPPORT_EMAIL}</a>
              </div>
            </section>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-[11px] text-[#d8e3e2]/60">
            <span>Lanka Trip Studio • Your island, your way</span>
            <div className="flex flex-wrap gap-4">
              <Link href="/packages" className="hover:text-[#b6fce1]">Packages</Link>
              <Link href="/activities" className="hover:text-[#b6fce1]">Activities</Link>
              <Link href="/flights" className="hover:text-[#b6fce1]">Flights</Link>
              <Link href="/about" className="hover:text-[#b6fce1]">About Us</Link>
              <Link href="/contact" className="hover:text-[#b6fce1]">Contact</Link>
              <Link href="/affiliate-disclosure" className="hover:text-[#b6fce1]">Affiliate Disclosure</Link>
              <Link href="/guides" className="hover:text-[#b6fce1]">Travel guides</Link>
              <Link href="/privacy" className="hover:text-[#b6fce1]">Privacy</Link>
              <Link href="/terms" className="hover:text-[#b6fce1]">Terms</Link>
              <Link href="/refunds" className="hover:text-[#b6fce1]">Cancellations &amp; refunds</Link>
            </div>
            <div className="flex flex-wrap gap-4">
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
