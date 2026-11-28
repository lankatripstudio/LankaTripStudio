"use client";

import { useState, useEffect, use, Suspense } from "react";
import Link from "next/link";
import { notFound, useSearchParams } from "next/navigation";
import { 
  ShieldCheck, Star, Users, MapPin, CheckCircle2, ArrowRight, ArrowLeft,
  Calendar, DollarSign, Clock, Sparkles, Check, Phone, Mail, Award,
  Download, Send, AlertCircle, Compass, Landmark, Mountain, Palmtree, Binoculars, Utensils
} from "lucide-react";
import { TRAVEL_AGENCIES_DATABASE, INTEREST_OPTIONS, CITIES_DATABASE } from "@/lib/knowledgeBase";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { SriLankaRouteMap } from "@/components/SriLankaRouteMap";
import { generateExpertItinerary } from "@/lib/knowledgeBase";
import { AgencyPackage, TourPreferences } from "@/types/travel";
import { BookingInquiryForm } from "@/components/BookingInquiryForm";
import { ArrivalDaySelector } from "@/components/ArrivalDaySelector";
import { DEFAULT_ARRIVAL_DAY, readArrivalDayChoice, saveArrivalDayChoice, type ArrivalDayChoice } from "@/lib/arrivalDay";
import { DepartureDaySelector } from "@/components/DepartureDaySelector";
import { DEFAULT_DEPARTURE_DAY, readDepartureDayChoice, saveDepartureDayChoice, type DepartureDayChoice } from "@/lib/departureDay";
import { useAuth } from "@/context/AuthContext";
import type { ItineraryDayPlan } from "@/types/travel";
import { dateAfter, todayLocalYYYYMMDD, tripDays } from "@/lib/tripDates";
import { useLocalToday } from "@/lib/useLocalToday";
import { DestinationFeasibility } from "@/components/DestinationFeasibility";
import { sightseeingWindowHours } from "@/lib/departureDay";
import { handleImageError } from "@/lib/imageFallback";

function AgencyProfileContent({
  params,
}: {
  params: Promise<{ agencySlug: string }>;
}) {
  const resolvedParams = use(params);
  const searchParams = useSearchParams();
  const initialView = searchParams.get("view") === "custom" ? "custom" : "packages";

  const { cities, loading: catalogLoading } = usePublicCatalog();
  const baseAgency = TRAVEL_AGENCIES_DATABASE.find((a) => a.slug === resolvedParams.agencySlug);
  const knownCities = new Set(CITIES_DATABASE.map((city) => city.name.toLowerCase()));
  const visibleCities = new Set(cities.map((city) => city.name.toLowerCase()));
  const agency = baseAgency && { ...baseAgency, packages: catalogLoading ? [] : baseAgency.packages.filter((pkg) =>
    pkg.destinations.every((name) => !knownCities.has(name.toLowerCase()) || visibleCities.has(name.toLowerCase()))) };

  if (!agency) {
    notFound();
  }

  const [activeTab, setActiveTab] = useState<"packages" | "custom">(initialView);
  const [selectedPackage, setSelectedPackage] = useState<AgencyPackage | null>(agency.packages[0] || null);
  useEffect(() => {
    setSelectedPackage((current) => agency.packages.find((item) => item.id === current?.id) ?? agency.packages[0] ?? null);
  }, [cities, catalogLoading, agency.slug]);

  // Custom Interest-based state for this Agency
  const [customDuration, setCustomDuration] = useState("7-10 Days");
  const [customDays, setCustomDays] = useState(8);
  const [customStartDate, setCustomStartDate] = useState("");
  const [customDepartureDate, setCustomDepartureDate] = useState("");
  const todayLocalDate = useLocalToday();
  const [customAdults, setCustomAdults] = useState(2);
  const [customChildren, setCustomChildren] = useState(0);
  const [customInterests, setCustomInterests] = useState<string[]>([agency.specialties[0] || "Cultural & Heritage"]);
  const [customNotes, setCustomNotes] = useState("");
  const [customArrivalDay, setCustomArrivalDay] = useState<ArrivalDayChoice>(DEFAULT_ARRIVAL_DAY);
  const [customDepartureDay, setCustomDepartureDay] = useState<DepartureDayChoice>(DEFAULT_DEPARTURE_DAY);
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) {
      setCustomArrivalDay(readArrivalDayChoice()); setCustomDepartureDay(readDepartureDayChoice());
      const date = new Date();
      date.setDate(date.getDate() + 21);
      const arrival = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      setCustomStartDate((current) => current || arrival);
      setCustomDepartureDate((current) => current || dateAfter(arrival, 7));
    } });
    return () => { active = false; };
  }, []);
  // Traveller info – pre-filled from AuthProvider when logged in, editable via BookingInquiryForm
  const { user } = useAuth();
  
  // Custom Itinerary Result & Inquiry Submission
  const [generatedPlan, setGeneratedPlan] = useState<ItineraryDayPlan[] | null>(null);
  const [customError, setCustomError] = useState<string | null>(null);

  const customPreferences: TourPreferences = {
      planningType: 'experience',
      duration: customDuration,
      durationDays: customDays,
      startDate: customStartDate,
      adults: customAdults,
      children: customChildren,
      childrenAges: [],
      tier: 'Medium',
      interests: customInterests,
      selectedDestinations: [],
      flightArrivalTime: '10:00',
      ...customArrivalDay,
      ...customDepartureDay,
      pace: 'Moderate',
      mealPlan: 'Half Board',
      specialRequirements: customNotes,
      // Pre-filled from AuthContext; BookingInquiryForm allows editing
      user: { name: user?.fullName ?? '', email: user?.email ?? '', phone: '' }
    };
  const previewDays = customStartDate && customDepartureDate ? (() => {
    try { return generateExpertItinerary({ ...customPreferences, departureDayPreference: "decide_later" }); }
    catch { return [] as ItineraryDayPlan[]; }
  })() : [];
  const customFinalCity = previewDays.at(-1)?.city ?? "Colombo";
  const customRouteCities = [...new Set(previewDays.map((day) => day.city))];

  const handleGenerateCustomItinerary = () => {
    if (!customStartDate || customStartDate < todayLocalYYYYMMDD()) { setCustomError("Choose an arrival date today or later."); return; }
    if (!customDepartureDate || customDepartureDate < customStartDate) { setCustomError("Choose a departure date on or after arrival."); return; }
    if (tripDays(customStartDate, customDepartureDate) !== customDays || customDays < 3 || customDays > 31) {
      setCustomError("Choose valid arrival and departure dates for 3 to 31 days."); return;
    }
    if (customArrivalDay.arrivalDayPreference === "visit" && !customArrivalDay.arrivalColomboActivities.length) {
      setCustomError("Choose Colombo activities for your arrival day."); return;
    }
    if (customDepartureDay.departureDayPreference === "visit" && (!customDepartureDay.departureTime ||
      !customDepartureDay.departureActivities.length ||
      customDepartureDay.departureActivities.length * 1.25 > sightseeingWindowHours(customDepartureDay.departureTime, customFinalCity))) {
      setCustomError("Choose departure activities that fit before your CMB airport transfer."); return;
    }
    setCustomError(null);
    const plan = generateExpertItinerary(customPreferences);
    setGeneratedPlan(plan);
  };

  return (
    <div className="min-h-screen bg-[#d8e3e2] text-[#0c0f12] font-sans pb-24">
      
      {/* AGENCY HERO HEADER */}
      <section className="relative bg-[#0c0f12] text-white overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 opacity-25">
          <img src={agency.bannerImage} alt={agency.name} onError={handleImageError} className="w-full h-full object-cover" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0f12] via-[#0c0f12]/80 to-transparent" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-16">
          <Link
            href="/agencies"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-white/60 hover:text-white mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Verified Agencies
          </Link>

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-[#f6ff52] text-[#0c0f12] text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                  SLTDA Certified Agency
                </span>
                <span className="text-xs text-white/60">• License: {agency.sltdaLicenseNumber}</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white mb-2">
                {agency.name}
              </h1>
              <p className="text-sm text-white/80 max-w-2xl leading-relaxed">
                {agency.tagline}
              </p>
            </div>

            <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10 shrink-0">
              <div className="text-right">
                <div className="flex items-center gap-1 justify-end text-sm font-bold text-[#f6ff52]">
                  <Star className="w-4 h-4 fill-current" />
                  <span>{agency.rating} / 5.0</span>
                </div>
                <span className="text-[11px] text-white/60">{agency.reviewsCount} Traveler Reviews</span>
              </div>
            </div>
          </div>

          <p className="mt-6 text-xs sm:text-sm text-white/70 max-w-3xl leading-relaxed">
            {agency.description}
          </p>

          {/* TWO PRIMARY ACTION BUTTONS */}
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setActiveTab("packages")}
              className={`px-7 py-3.5 rounded-full font-bold text-xs tracking-wider uppercase transition-all flex items-center gap-2 ${
                activeTab === "packages"
                  ? "bg-[#f6ff52] text-[#0c0f12] shadow-md"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              <span>View Existing Packages ({agency.packages.length})</span>
            </button>

            <Link
              href={`/plan?model=A&agencyId=${encodeURIComponent(agency.id)}&agencyName=${encodeURIComponent(agency.name)}`}
              className={`px-7 py-3.5 rounded-full font-bold text-xs tracking-wider uppercase transition-all flex items-center gap-2 ${
                activeTab === "custom"
                  ? "bg-[#f6ff52] text-[#0c0f12] shadow-md"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#f6ff52]" />
              <span>Design Based on Your Interest</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ==================================================================== */}
      {/* ==================== TAB 1: EXISTING PACKAGES ===================== */}
      {/* ==================================================================== */}
      {activeTab === "packages" && (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            
            {/* Packages Selector Left Rail */}
            <div className="lg:col-span-4 space-y-4">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                Available Signature Packages:
              </span>
              {agency.packages.map((pkg) => (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => {
                    setSelectedPackage(pkg);
                  }}
                  className={`w-full p-5 rounded-3xl border text-left transition-all flex flex-col justify-between ${
                    selectedPackage?.id === pkg.id
                      ? "bg-white border-amber-600 shadow-md ring-1 ring-amber-600"
                      : "bg-white/60 border-border hover:bg-white"
                  }`}
                >
                  <div className="h-32 rounded-2xl overflow-hidden mb-3 relative">
                    <img src={pkg.coverImage} alt={pkg.title} onError={handleImageError} className="w-full h-full object-cover" />
                    <span className="absolute bottom-2 left-2 bg-black/70 backdrop-blur text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                      {pkg.durationNights} Nights / {pkg.durationNights + 1} Days
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-foreground mb-1">{pkg.title}</h3>
                  <div className="flex justify-between items-center text-xs mt-2 pt-2 border-t border-border/50">
                    <span className="text-muted-foreground">{pkg.destinations.join(" → ")}</span>
                    <span className="font-bold text-amber-700 text-sm">${pkg.priceUsd}</span>
                  </div>
                </button>
              ))}
            </div>

            {/* Selected Package Detailed Page Right Section */}
            {selectedPackage && (
              <div className="lg:col-span-8 bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-[#123a4a]/15 space-y-8">
                
                {/* Package Header */}
                <div className="border-b border-border pb-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                    <span className="text-xs font-bold uppercase tracking-widest text-amber-700">
                      Curated by {agency.name}
                    </span>
                    <span className="text-2xl font-serif font-bold text-amber-700">
                      ${selectedPackage.priceUsd} <span className="text-xs font-sans text-muted-foreground font-normal">/ person</span>
                    </span>
                  </div>
                  <h2 className="font-serif text-3xl sm:text-4xl font-bold text-foreground mb-3">
                    {selectedPackage.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    Destinations: {selectedPackage.destinations.join(" • ")}
                  </p>
                </div>

                {/* OpenStreetMap Route */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    Route Map & Stops
                  </h4>
                  <SriLankaRouteMap
                    destinations={selectedPackage.destinations}
                    height="320px"
                  />
                </div>

                {/* Highlights */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                    Package Highlights
                  </h4>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {selectedPackage.highlights.map((hl) => (
                      <div key={hl} className="flex items-start gap-2 text-xs text-foreground bg-muted/40 p-3 rounded-2xl">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                        <span className="font-semibold">{hl}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Step-by-Step Day-by-Day Breakdown */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">
                    Step-by-Step Day Breakdown
                  </h4>
                  <div className="space-y-6">
                    {selectedPackage.dayByDay.map((day) => (
                      <div
                        key={day.day}
                        className="flex flex-col sm:flex-row gap-5 p-4 rounded-2xl border border-border bg-muted/20"
                      >
                        <div className="w-full sm:w-36 h-32 rounded-xl overflow-hidden shrink-0 relative">
                          <img src={day.image} alt={day.title} onError={handleImageError} className="w-full h-full object-cover" />
                          <span className="absolute top-2 left-2 bg-black/70 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                            Day {day.day}
                          </span>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 text-xs font-bold text-amber-700 mb-1">
                            <MapPin className="w-3.5 h-3.5" /> {day.city}
                          </div>
                          <h5 className="font-serif text-lg font-bold text-foreground mb-1">{day.title}</h5>
                          <p className="text-xs text-muted-foreground leading-relaxed mb-3">{day.description}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {day.activities.map((act) => (
                              <span key={act} className="text-[10px] bg-white border border-border px-2 py-0.5 rounded-md text-foreground font-medium">
                                ✓ {act}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Inclusions & Exclusions */}
                <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-border">
                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">What&apos;s Included</h5>
                    <ul className="space-y-1.5 text-xs text-muted-foreground">
                      {selectedPackage.inclusions.map((inc) => (
                        <li key={inc} className="flex items-center gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h5 className="text-xs font-bold uppercase tracking-wider text-red-700 mb-2">What&apos;s Excluded</h5>
                    <ul className="space-y-1.5 text-xs text-muted-foreground">
                      {selectedPackage.exclusions.map((exc) => (
                        <li key={exc} className="flex items-center gap-1.5">
                          <span className="text-red-500 font-bold shrink-0">•</span>
                          <span>{exc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Package Inquiry Submission Form */}
                <div className="pt-6 border-t border-border">
                  <BookingInquiryForm
                    key={selectedPackage.id}
                    label="Find your Sri Lanka package"
                    inline
                    showContactPreference
                    agencyId={agency.id}
                    agencyName={agency.name}
                    finalCity={selectedPackage.destinations.at(-1) ?? "Colombo"}
                    notes={`Package: ${selectedPackage.title}. Destinations: ${selectedPackage.destinations.join(", ")}.`}
                  />
                </div>

              </div>
            )}

          </div>

        </main>
      )}

      {/* ==================================================================== */}
      {/* ================ TAB 2: DESIGN BASED ON YOUR INTEREST ============= */}
      {/* ==================================================================== */}
      {activeTab === "custom" && (
        <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          
          <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-[#123a4a]/15 space-y-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-amber-700 block mb-1">
                Custom Tailored Itinerary with {agency.name}
              </span>
              <h2 className="font-serif text-3xl font-bold text-foreground">
                Design Your Trip Based on Your Interests
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Tell us your travel dates and interests. Our expert system creates the route, and {agency.name}&apos;s planners will contact you within 24 hours with a custom proposal.
              </p>
            </div>

            {/* Custom Form Parameters */}
            <div className="space-y-6">
              
              {/* Duration & Start Date */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                    Trip Duration
                  </label>
                  <select
                    className="w-full p-3 rounded-xl bg-background border border-border text-xs font-bold"
                    value={customDays}
                    onChange={(e) => {
                      const val = parseInt(e.target.value);
                      setCustomDays(val);
                      setCustomDuration(`${val} Days`);
                      setCustomDepartureDate(dateAfter(customStartDate, val - 1));
                      setGeneratedPlan(null);
                    }}
                  >
                    <option value={5}>5 Days (Compact Journey)</option>
                    <option value={7}>7 Days (1 Week Classic)</option>
                    <option value={9}>9 Days (Heritage & Coast)</option>
                    <option value={12}>12 Days (Grand Ceylon Loop)</option>
                    <option value={15}>15 Days (Complete Island Tour)</option>
                    {![5, 7, 9, 12, 15].includes(customDays) && <option value={customDays}>{customDays} Days (Your dates)</option>}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                    Tentative Start Date
                  </label>
                  <input
                    type="date"
                    min={todayLocalDate}
                    className="w-full p-3 rounded-xl bg-background border border-border text-xs font-bold"
                    value={customStartDate}
                    onChange={(e) => { setCustomStartDate(e.target.value); setCustomDepartureDate(dateAfter(e.target.value, customDays - 1)); setGeneratedPlan(null); }}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">Departure Date</label>
                  <input type="date" required min={customStartDate || todayLocalDate} value={customDepartureDate}
                    onChange={(event) => {
                      setCustomDepartureDate(event.target.value);
                      setGeneratedPlan(null);
                      const days = tripDays(customStartDate, event.target.value);
                      if (days && days >= 3 && days <= 31) { setCustomDays(days); setCustomDuration(`${days} Days`); }
                    }} className="w-full p-3 rounded-xl bg-background border border-border text-xs font-bold" />
                </div>
              </div>
              <DestinationFeasibility cities={customRouteCities} totalDays={customDays} />
              {customError && <p role="alert" className="text-xs font-bold text-red-700">{customError}</p>}

              <ArrivalDaySelector value={customArrivalDay} onChange={(choice) => {
                setCustomArrivalDay(choice); saveArrivalDayChoice(choice); setGeneratedPlan(null);
              }} />
              <DepartureDaySelector value={customDepartureDay} finalCity={customFinalCity} onChange={(choice) => {
                setCustomDepartureDay(choice); saveDepartureDayChoice(choice); setGeneratedPlan(null);
              }} />

              {/* Travelers */}
              <div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                    Travelers Count
                  </label>
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <span className="text-[10px] text-muted-foreground block mb-1">Adults</span>
                      <input
                        type="number"
                        min="1"
                        max="15"
                        value={customAdults}
                        onChange={(e) => setCustomAdults(parseInt(e.target.value) || 1)}
                        className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-bold"
                      />
                    </div>
                    <div className="flex-1">
                      <span className="text-[10px] text-muted-foreground block mb-1">Kids</span>
                      <input
                        type="number"
                        min="0"
                        max="10"
                        value={customChildren}
                        onChange={(e) => setCustomChildren(parseInt(e.target.value) || 0)}
                        className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-bold"
                      />
                    </div>
                  </div>
                </div>

              </div>

              {/* Interests Multi-Select */}
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                  Select What Interests You:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {INTEREST_OPTIONS.map((opt) => {
                    const isSelected = customInterests.includes(opt.id);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setCustomInterests(prev =>
                            isSelected ? prev.filter(i => i !== opt.id) : [...prev, opt.id]
                          );
                          setGeneratedPlan(null);
                        }}
                        className={`p-3.5 rounded-xl border text-left text-xs transition-all ${
                          isSelected
                            ? "bg-amber-100/80 border-amber-500 font-bold text-amber-950 ring-1 ring-amber-500"
                            : "bg-background border-border text-foreground hover:bg-muted"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span>{opt.label}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-amber-700" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Generate Button */}
              <button
                type="button"
                onClick={handleGenerateCustomItinerary}
                className="w-full py-4 rounded-xl bg-[#0c0f12] text-[#f6ff52] hover:bg-black font-bold text-xs uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-[#f6ff52]" />
                <span>Build Custom Itinerary Draft with {agency.name}</span>
              </button>
            </div>

            {/* Generated Custom Route View (NO PHASE 2 OR 3) */}
            {generatedPlan && (
              <div className="pt-8 border-t border-border space-y-6 animate-in fade-in">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-foreground mb-1">
                    Your Tailored {generatedPlan.length}-Day Plan
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Generated route connecting {generatedPlan.map(d => d.city).join(" → ")}
                  </p>
                </div>

                <SriLankaRouteMap
                  destinations={generatedPlan.map(d => d.city)}
                  height="340px"
                />

                {/* Day Cards Preview */}
                <div className="space-y-3">
                  {generatedPlan.map((d) => (
                    <div key={d.dayNumber} className="p-4 rounded-2xl bg-muted/40 border border-border text-xs">
                      <div className="flex items-center gap-3">
                        <span className="w-7 h-7 rounded-full bg-amber-600 text-white font-bold flex items-center justify-center text-[11px]">
                          {d.dayNumber}
                        </span>
                        <div>
                          <span className="font-bold text-foreground block">{d.title}</span>
                          <span className="text-[10px] text-muted-foreground">{d.city} • {d.date}</span>
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-muted-foreground">{d.description}</p>
                      {d.suggestedActivities.length > 0 && <p className="mt-1 text-xs">Activities: {d.suggestedActivities.join(", ")}</p>}
                    </div>
                  ))}
                </div>

                {/* Direct Agency Inquiry Submission (Explicit 24h SLA) */}
                <div className="p-6 rounded-3xl bg-amber-50/60 border border-amber-200 space-y-4">
                  <div className="flex items-center gap-2 text-amber-800">
                    <Send className="w-4 h-4" />
                    <h4 className="font-bold text-sm">Send this Itinerary to {agency.name}</h4>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    This skips self-service checkout. {agency.name}&apos;s dedicated travel specialist will review your tailored days and contact you within 24 hours with an official quote.
                  </p>

                  <BookingInquiryForm label={`Submit itinerary to ${agency.name}`} agencyId={agency.id} agencyName={agency.name}
                    arrivalDay={customArrivalDay}
                    departureDay={customDepartureDay}
                    initialArrivalDate={customStartDate}
                    initialDepartureDate={customDepartureDate}
                    initialFullName={user?.fullName ?? undefined} initialEmail={user?.email ?? undefined} initialPhone={undefined}
                    notes={`Interests: ${customInterests.join(", ")}. ${customNotes} Route: ${generatedPlan?.map((day: { destination?: string; city?: string }) => day.destination || day.city).filter(Boolean).join(", ") || "Custom route"}.`}
                    planDetails={{ interests: customInterests, activities: [...new Set(generatedPlan.flatMap((day) => day.suggestedActivities as string[]))].slice(0, 30),
                      cities: [...new Set(generatedPlan.map((day) => day.city as string))], days: generatedPlan.map((day) => ({
                        dayNumber: day.dayNumber, date: day.date, city: day.city, morning: day.description,
                        afternoon: (day.suggestedActivities as string[]).join(", ") || "Flexible activities", evening: day.title })) }}
                    className="w-full rounded-xl bg-[#0d2b2a] px-6 py-3.5 text-xs font-extrabold uppercase text-[#b6fce1] hover:bg-[#16403e]" />
                </div>

              </div>
            )}

          </div>

        </main>
      )}

    </div>
  );
}

export default function AgencyProfilePage({
  params,
}: {
  params: Promise<{ agencySlug: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#d8e3e2] p-12 text-center text-sm font-bold text-[#0c0f12]">Loading Agency Profile...</div>}>
      <AgencyProfileContent params={params} />
    </Suspense>
  );
}
