"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldCheck, Star, Users, MapPin, Award, CheckCircle2,
  ArrowRight, Compass, Sparkles, Phone, Mail, Globe2, Car
} from "lucide-react";
import { CITIES_DATABASE, TRAVEL_AGENCIES_DATABASE } from "@/lib/knowledgeBase";
import { fetchCatalog } from "@/lib/catalogApi";
import { usePublicCatalog } from "@/lib/usePublicCatalog";

interface CatalogAgency { id: string; businessName: string; cityDistrict: string;
  summary: string; packages: { packageId: string; title: string }[] }
import { handleImageError } from "@/lib/imageFallback";

export default function AgenciesDirectoryPage() {
  const { cities, domains, loading: catalogLoading } = usePublicCatalog();
  const knownCities = new Set(CITIES_DATABASE.map((city) => city.name.toLowerCase()));
  const visibleCities = new Set(cities.map((city) => city.name.toLowerCase()));
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>("All");
  const specialtyTabs = ["All", ...(domains.includes("culture_heritage") ? ["Heritage"] : []),
    ...(domains.includes("adventure_wildlife") ? ["Adventure"] : []), "Family", "Halal"];
  const effectiveSpecialty = specialtyTabs.includes(selectedSpecialty) ? selectedSpecialty : "All";
  const [catalogAgencies, setCatalogAgencies] = useState<CatalogAgency[]>([]);
  const [agencyStatus, setAgencyStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]);
    void fetchCatalog<CatalogAgency[]>("agencies", signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        setCatalogAgencies(items);
        setAgencyStatus("ready");
      })
      .catch(() => { if (!controller.signal.aborted) setAgencyStatus("error"); });
    return () => controller.abort();
  }, [attempt]);

  const filteredAgencies = (effectiveSpecialty === "All"
    ? TRAVEL_AGENCIES_DATABASE
    : TRAVEL_AGENCIES_DATABASE.filter(a => a.specialties.some(s => s.toLowerCase().includes(effectiveSpecialty.toLowerCase()))))
    .map((agency) => ({ ...agency, packages: catalogLoading ? [] : agency.packages.filter((pkg) => {
      const text = `${pkg.title} ${pkg.highlights.join(" ")}`.toLowerCase();
      const associated = [
        /gem|jewel|sapphire/.test(text) && "gem_jewelleries",
        /beach|water|surf|coast/.test(text) && "beaches_water",
        /heritage|culture|temple|history/.test(text) && "culture_heritage",
        /wildlife|adventure|safari|nature|hiking/.test(text) && "adventure_wildlife",
        /food|dining|culinary/.test(text) && "food_dining",
      ].filter((key): key is string => typeof key === "string");
      if (associated.length === 0) associated.push("stay");
      return associated.every((key) => domains.includes(key)) && pkg.destinations.every((name) =>
        !knownCities.has(name.toLowerCase()) || visibleCities.has(name.toLowerCase()));
    }) }));

  return (
    <div className="min-h-screen bg-[#d8e3e2] text-[#0c0f12] font-sans pb-24">

      {/* HERO SECTION */}
      <section className="bg-[#0c0f12] text-white py-16 sm:py-20 px-4 sm:px-8 border-b border-white/10">
        <div className="max-w-7xl mx-auto text-center">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#f6ff52] bg-white/10 px-3.5 py-1.5 rounded-full inline-block mb-4">
            Model A • Agency Planning
          </span>
          <h1 className="font-serif text-4xl sm:text-6xl font-bold tracking-tight text-white mb-4">
            Plan with Sri Lankan Travel Agencies
          </h1>
          <p className="text-sm sm:text-base text-white/70 max-w-2xl mx-auto leading-relaxed">
            Browse published agency packages or send an itinerary inquiry. Confirm availability, pricing and booking terms with the agency.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-6 text-xs text-white/80">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#f6ff52]" /> Agency profiles
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#f6ff52]" /> Trip inquiries
            </span>
            <span className="flex items-center gap-1.5">
              <Car className="w-4 h-4 text-[#f6ff52]" /> Transport planning
            </span>
          </div>
        </div>
      </section>

      {/* FILTER STRIP */}
      <div className="bg-white border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
            Explore agencies
          </span>
          <div className="flex flex-wrap gap-2">
            {specialtyTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setSelectedSpecialty(tab)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                  effectiveSpecialty === tab
                    ? "bg-[#0c0f12] text-[#f6ff52]"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* AGENCIES SHOWCASE CARDS */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="space-y-8">
          {filteredAgencies.map((agency) => (
            <div
              key={agency.id}
              className="bg-white rounded-3xl overflow-hidden border border-[#123a4a]/15 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col lg:flex-row group"
            >
              {/* Agency Banner & Thumbnail */}
              <div className="lg:w-2/5 relative h-72 lg:h-auto overflow-hidden">
                <img
                  src={agency.bannerImage}
                  alt={agency.name}
                  onError={handleImageError}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider text-[#0c0f12] flex items-center gap-1.5 shadow-sm">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Travel agency</span>
                </div>

                <div className="absolute bottom-4 left-4 right-4 text-white">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-[#f6ff52] font-semibold">{agency.sltdaLicenseNumber}</span>
                    <span>•</span>
                    <span className="text-xs text-white/80">{agency.cityDistrict}</span>
                  </div>
                  <h3 className="font-serif text-2xl font-bold">{agency.name}</h3>
                </div>
              </div>

              {/* Agency Narrative & Two Primary Buttons */}
              <div className="lg:w-3/5 p-6 sm:p-10 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                      {agency.tagline}
                    </span>
                    <div className="flex items-center gap-1 bg-amber-50 px-2.5 py-1 rounded-full text-xs font-bold text-amber-800 border border-amber-200">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span>{agency.rating}</span>
                      <span className="text-muted-foreground font-normal">({agency.reviewsCount} reviews)</span>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-6">
                    {agency.description}
                  </p>

                  {/* Specialties Pills */}
                  <div className="mb-6">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                      Core Agency Specialties:
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {agency.specialties.map((spec) => (
                        <span
                          key={spec}
                          className="text-[11px] font-medium bg-muted px-3 py-1 rounded-lg text-foreground border border-border/50"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Key Features */}
                  <div className="grid grid-cols-2 gap-2 text-xs text-foreground mb-6">
                    {agency.features.map((feat) => (
                      <div key={feat} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* TWO PRIMARY ACTION BUTTONS REQUIRED BY USER */}
                <div className="pt-6 border-t border-border flex flex-col sm:flex-row gap-3">
                  {/* Button 1: View Existing Packages */}
                  <Link
                    href={`/agencies/${agency.slug}?view=packages`}
                    className="flex-1 px-6 py-3.5 rounded-full border border-border bg-card hover:bg-muted text-foreground font-bold text-xs tracking-wider uppercase text-center transition-all flex items-center justify-center gap-2"
                  >
                    <span>View Existing Packages ({agency.packages.length})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>

                  {/* Button 2: Design Based on Your Interest */}
                  <Link
                    href={`/plan?model=A&agencyId=${encodeURIComponent(agency.id)}&agencyName=${encodeURIComponent(agency.name)}`}
                    className="flex-1 px-6 py-3.5 rounded-full bg-[#0c0f12] text-[#f6ff52] hover:bg-black font-extrabold text-xs tracking-wider uppercase text-center transition-all shadow-md flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#f6ff52]" />
                    <span>Design Based on Your Interest</span>
                  </Link>
                </div>

              </div>
            </div>
          ))}
          {agencyStatus === "loading" && <p role="status" className="text-sm">Loading agencies?</p>}
          {agencyStatus === "error" && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-red-700">
              <p>The agency directory could not load.</p>
              <button type="button" className="rounded-full border px-4 py-2 font-bold" onClick={() => {
                setAgencyStatus("loading");
                setAttempt((current) => current + 1);
              }}>Try again</button>
            </div>
          )}
          {agencyStatus === "ready" && !filteredAgencies.length && (selectedSpecialty !== "All" || !catalogAgencies.length) && (
            <p className="text-sm">{selectedSpecialty === "All" ? "No agency profiles are currently published." : "No published agencies match this specialty."}</p>
          )}
          {selectedSpecialty === "All" && catalogAgencies.map((agency) => <article key={agency.id}
            className="rounded-3xl border border-[#123a4a]/15 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div><span className="rounded-full bg-[#b6fce1] px-3 py-1 text-xs font-bold">Travel agency</span>
                <h2 className="font-serif mt-3 text-2xl font-bold">{agency.businessName}</h2>
                <p className="mt-1 text-sm text-[#46636c]">{agency.cityDistrict}</p>
                <p className="mt-3 text-sm">{agency.summary}</p></div>
              <p className="text-xs font-semibold text-[#46636c]">{agency.packages.length} visible packages</p>
            </div>
            <div className="mt-6 flex flex-col gap-3 border-t pt-5 sm:flex-row">
              <Link href={`/agencies/${encodeURIComponent(agency.id)}/packages`}
                className="flex-1 rounded-full border px-5 py-3 text-center text-xs font-bold uppercase">View Existing Packages</Link>
              <Link href={`/plan?model=A&agencyId=${encodeURIComponent(agency.id)}`}
                className="flex-1 rounded-full bg-[#0c0f12] px-5 py-3 text-center text-xs font-bold uppercase text-[#f6ff52]">Design Based on Your Interest</Link>
            </div>
          </article>)}
        </div>
      </main>

    </div>
  );
}
