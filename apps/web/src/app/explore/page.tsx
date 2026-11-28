"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import {
  Hotel, Utensils, Star, Anchor, Zap, Music, Car,
  MapPin, Search, Filter, ExternalLink, Check, ShoppingBag,
  ChevronRight, Sparkles
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { BUSINESS_PARTNERS_DATABASE, CITIES_DATABASE } from "@/lib/knowledgeBase";
import { CategoryBookingModal } from "@/components/booking/CategoryBookingModal";
import { BookingInquiryForm } from "@/components/BookingInquiryForm";
import { ArrivalDaySelector } from "@/components/ArrivalDaySelector";
import { DEFAULT_ARRIVAL_DAY, readArrivalDayChoice, saveArrivalDayChoice, type ArrivalDayChoice } from "@/lib/arrivalDay";
import { updateSavedTripArrival } from "@/lib/planningApi";
import { DepartureDaySelector } from "@/components/DepartureDaySelector";
import { DEFAULT_DEPARTURE_DAY, readDepartureDayChoice, saveDepartureDayChoice, type DepartureDayChoice } from "@/lib/departureDay";
import { updateSavedTripDeparture } from "@/lib/planningApi";
import { DestinationFeasibility } from "@/components/DestinationFeasibility";
import { assessNamedRoute } from "@/lib/routePlanning";
import { BusinessListing, CartAddOnItem, CategoryType } from "@/types/travel";
import { buildModelCItinerary, MODEL_C_SETUP_KEY, type ModelCSetup } from "@/lib/modelCPlanning";
import { todayLocalYYYYMMDD, tripDays } from "@/lib/tripDates";
import { useLocalToday } from "@/lib/useLocalToday";
import { sightseeingWindowHours } from "@/lib/departureDay";

const CATEGORIES: { id: string; label: string; icon: LucideIcon; type?: CategoryType }[] = [
  { id: "All", label: "All Experiences", icon: Sparkles },
  { id: "Hotel", label: "Hotels & Stays", icon: Hotel, type: "Hotel" },
  { id: "Restaurant", label: "Restaurants (Food)", icon: Utensils, type: "Restaurant" },
  { id: "NightClub", label: "Night Clubs", icon: Star, type: "NightClub" },
  { id: "Pub", label: "Pubs", icon: Anchor, type: "Pub" },
  { id: "Adventure", label: "Adventures", icon: Zap, type: "Adventure" },
  { id: "Show", label: "Shows", icon: Music, type: "Show" },
  { id: "Transport", label: "Transport & Chauffeurs", icon: Car, type: "Transport" },
];
export default function ExploreMarketplacePage() {
  const { user } = useAuth();
  const todayLocalDate = useLocalToday();
  const [arrivalDay, setArrivalDay] = useState<ArrivalDayChoice>(DEFAULT_ARRIVAL_DAY);
  const [departureDay, setDepartureDay] = useState<DepartureDayChoice>(DEFAULT_DEPARTURE_DAY);
  const [setup, setSetup] = useState<ModelCSetup>({ fullName: "", email: "", phone: "", arrivalDate: "", departureDate: "", cities: ["Colombo"], bookings: [] });
  const [routeError, setRouteError] = useState<string | null>(null);
  const [arrivalSaveError, setArrivalSaveError] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) {
      setArrivalDay(readArrivalDayChoice()); setDepartureDay(readDepartureDayChoice());
      try {
        const saved = JSON.parse(localStorage.getItem(MODEL_C_SETUP_KEY) ?? "null");
        if (saved) setSetup({ fullName: typeof saved.fullName === "string" ? saved.fullName : "",
          email: typeof saved.email === "string" ? saved.email : "", phone: typeof saved.phone === "string" ? saved.phone : "",
          arrivalDate: typeof saved.arrivalDate === "string" ? saved.arrivalDate : saved.tripStartDate || "",
          departureDate: typeof saved.departureDate === "string" ? saved.departureDate : "",
          cities: Array.isArray(saved.cities) ? saved.cities : Array.isArray(saved.plannedCities) ? saved.plannedCities : ["Colombo"],
          bookings: Array.isArray(saved.bookings) ? saved.bookings : [] });
      } catch { /* Use defaults when an older saved setup is invalid. */ }
    } });
    return () => { active = false; };
  }, []);
  useEffect(() => { if (user) void Promise.resolve().then(() => setSetup((current) => ({ ...current,
    fullName: current.fullName || user.fullName || "", email: current.email || user.email || "" }))); }, [user]);
  const totalDays = tripDays(setup.arrivalDate, setup.departureDate) ?? 0;
  const modelCRoute = assessNamedRoute(setup.cities, totalDays);
  const finalCity = modelCRoute.ordered.at(-1)?.name ?? "Colombo";
  const itinerary = buildModelCItinerary(setup, arrivalDay, departureDay);
  function updateModelCSetup(next: ModelCSetup) {
    setSetup(next);
    if (next.cities.join("|") !== setup.cities.join("|")) {
      const cleared = { ...departureDay, departureActivities: [] };
      setDepartureDay(cleared); saveDepartureDayChoice(cleared);
      void updateSavedTripDeparture(cleared).catch(() => setArrivalSaveError("Departure choice saved on this device, but could not sync to the saved trip."));
    }
    localStorage.setItem(MODEL_C_SETUP_KEY, JSON.stringify(next));
  }
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedDestination, setSelectedDestination] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBusiness, setSelectedBusiness] = useState<BusinessListing | null>(null);
  const [cartNotice, setCartNotice] = useState<string | null>(null);

  // Filter listings
  const filteredListings = useMemo(() => {
    return BUSINESS_PARTNERS_DATABASE.filter((item) => {
      const matchesCategory = selectedCategory === "All" || item.category === selectedCategory;
      const matchesDestination = selectedDestination === "All" || item.city.toLowerCase() === selectedDestination.toLowerCase();
      const matchesSearch = !searchQuery ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesDestination && matchesSearch;
    });
  }, [selectedCategory, selectedDestination, searchQuery]);

  const handleAddToCart = (item: CartAddOnItem) => {
    updateModelCSetup({ ...setup, bookings: [...setup.bookings, item] });
    setCartNotice(`Added "${item.title}" to your trip basket!`);
    setTimeout(() => setCartNotice(null), 4000);
  };
  function openBooking(business: BusinessListing) {
    if (!setup.arrivalDate || setup.arrivalDate < todayLocalYYYYMMDD()) { setRouteError("Choose an arrival date today or later."); return; }
    if (!setup.departureDate || setup.departureDate < setup.arrivalDate) { setRouteError("Choose a departure date on or after arrival."); return; }
    if (setup.fullName.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(setup.email) || setup.phone.trim().length < 5) {
      setRouteError("Add a full name, valid email, and phone before choosing bookings."); return;
    }
    if (totalDays < 3 || totalDays > 31) { setRouteError("Choose valid arrival and departure dates for a trip of 3 to 31 days."); return; }
    if (modelCRoute.errors.length) { setRouteError(modelCRoute.errors.join(" ")); return; }
    if (!setup.cities.includes(business.city)) { setRouteError(`Add ${business.city} to your route before booking there.`); return; }
    if (!itinerary.some((day) => day.city === business.city && day.dayNumber > 1 && day.dayNumber < totalDays)) {
      setRouteError(`Allow an overnight or full day in ${business.city} before booking there.`); return;
    }
    setRouteError(null); setSelectedBusiness(business);
  }

  return (
    <div className="min-h-screen bg-[#d8e3e2] text-[#0c0f12] font-sans pb-24">

      {/* HEADER SECTION */}
      <section className="bg-[#0c0f12] text-white py-12 sm:py-16 px-4 sm:px-8 border-b border-white/10">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-start md:items-end justify-between gap-6">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#f6ff52] bg-white/10 px-3 py-1 rounded-full inline-block mb-3">
                Model C • Direct Booking Marketplace
              </span>
              <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-white mb-2">
                Book Specific Places Across Sri Lanka
              </h1>
              <p className="text-xs sm:text-sm text-white/70 max-w-xl leading-relaxed">
                Filter by destination or category. Book individual hotels, table reservations, VIP club passes, safaris, and private chauffeurs directly.
              </p>
            </div>

            <Link
              href="/basket?model=C"
              className="bg-[#f6ff52] text-[#0c0f12] hover:bg-white px-6 py-3 rounded-full font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-sm shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>View Trip Basket</span>
            </Link>
          </div>

          {/* Search Bar */}
          <div className="mt-8 relative max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/50" />
            <input
              type="text"
              placeholder="Search by hotel name, crab curry, safari, city, or tag..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/10 border border-white/20 text-xs text-white placeholder-white/50 outline-none focus:border-[#f6ff52] transition-colors"
            />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
        <section className="mb-5 rounded-3xl bg-white p-5 text-[#0d2b2a] sm:p-6">
          <h2 className="font-editorial text-xl font-bold">Set up your direct-booking trip</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <label className="text-sm font-bold">Full name<input type="text" autoComplete="name" required value={setup.fullName}
              onChange={(event) => updateModelCSetup({ ...setup, fullName: event.target.value })}
              className="mt-1 block w-full rounded-xl border border-[#0d2b2a]/20 p-3" /></label>
            <label className="text-sm font-bold">Email<input type="email" autoComplete="email" required value={setup.email}
              onChange={(event) => updateModelCSetup({ ...setup, email: event.target.value })}
              className="mt-1 block w-full rounded-xl border border-[#0d2b2a]/20 p-3" /></label>
            <label className="text-sm font-bold">Phone<input type="tel" autoComplete="tel" required value={setup.phone}
              onChange={(event) => updateModelCSetup({ ...setup, phone: event.target.value })}
              className="mt-1 block w-full rounded-xl border border-[#0d2b2a]/20 p-3" /></label>
            <label className="text-sm font-bold">Arrival date<input type="date" required min={todayLocalDate} value={setup.arrivalDate}
              onChange={(event) => updateModelCSetup({ ...setup, arrivalDate: event.target.value, departureDate: setup.departureDate < event.target.value ? "" : setup.departureDate, bookings: [] })}
              className="mt-1 block w-full rounded-xl border border-[#0d2b2a]/20 p-3" /></label>
            <label className="text-sm font-bold">Departure date<input type="date" required min={setup.arrivalDate || todayLocalDate} value={setup.departureDate}
              onChange={(event) => updateModelCSetup({ ...setup, departureDate: event.target.value, bookings: [] })}
              className="mt-1 block w-full rounded-xl border border-[#0d2b2a]/20 p-3" /></label>
            <p className="self-end rounded-xl bg-[#b6fce1]/50 p-3 text-sm font-bold">{totalDays >= 1 ? `${totalDays} days · ${totalDays - 1} nights` : "Choose both travel dates"}</p>
          </div>
          <p className="mt-4 text-sm font-bold">Cities you plan to visit</p>
          <div className="mt-2 flex flex-wrap gap-2">{CITIES_DATABASE.map((city) => <button key={city.id} type="button"
            aria-pressed={setup.cities.includes(city.name)} onClick={() => {
              if (city.name === "Colombo") return;
              if (totalDays < 3) { setRouteError("Choose valid arrival and departure dates first."); return; }
              const next = setup.cities.includes(city.name) ? setup.cities.filter((name) => name !== city.name) : [...setup.cities, city.name];
              const check = assessNamedRoute(next, totalDays);
              if (!setup.cities.includes(city.name) && check.errors.length) { setRouteError(check.errors.join(" ")); return; }
              if (setup.bookings.length) setCartNotice("Route changed. Choose booking dates again for the new itinerary.");
              setRouteError(null); updateModelCSetup({ ...setup, cities: next, bookings: [] });
            }} className={`rounded-full border px-3 py-2 text-xs font-bold ${setup.cities.includes(city.name) ? "border-[#0d2b2a] bg-[#b6fce1]" : "border-[#0d2b2a]/20"}`}>
            {city.name}{city.name === "Colombo" ? " (arrival)" : ""}</button>)}</div>
          {routeError && <p role="alert" className="mt-2 text-xs font-bold text-red-700">{routeError}</p>}
          {todayLocalDate && setup.arrivalDate && setup.arrivalDate < todayLocalDate && <p role="alert" className="mt-2 text-xs font-bold text-red-700">Arrival must be today or later.</p>}
          {setup.arrivalDate && setup.departureDate && !totalDays && <p role="alert" className="mt-2 text-xs font-bold text-red-700">Departure must be on or after arrival.</p>}
          {totalDays >= 3 && <div className="mt-4"><DestinationFeasibility cities={setup.cities} totalDays={totalDays} /></div>}
        </section>
        <ArrivalDaySelector value={arrivalDay} onChange={(next) => {
          setArrivalDay(next); saveArrivalDayChoice(next); setArrivalSaveError(null);
          void updateSavedTripArrival(next).catch(() => setArrivalSaveError("Saved on this device, but your trip draft could not be updated. Please try again."));
        }} />
        {arrivalSaveError && <p role="alert" className="mt-2 text-xs text-red-700">{arrivalSaveError}</p>}
        <div className="mt-5"><DepartureDaySelector value={departureDay} finalCity={finalCity} onChange={(next) => {
          setDepartureDay(next); saveDepartureDayChoice(next); setArrivalSaveError(null);
          void updateSavedTripDeparture(next).catch(() => setArrivalSaveError("Departure choice saved on this device, but could not sync to the saved trip."));
        }} /></div>
        {itinerary.length > 0 && <section id="model-c-itinerary" className="mt-6 rounded-3xl bg-white p-5 sm:p-6">
          <h2 className="font-editorial text-2xl font-bold">Your day-by-day route</h2>
          <p className="mt-2 text-sm text-[#46636c]">Colombo arrival, realistic transfers, selected bookings, and your departure from CMB.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-2">{itinerary.map((day) =>
            <article key={day.dayNumber} className="rounded-2xl border border-[#0d2b2a]/15 p-4">
              <h3 className="font-bold">Day {day.dayNumber} · {day.title}</h3>
              <p className="mt-1 text-xs text-[#46636c]">{day.date} · {day.city}</p>
              <p className="mt-3 text-sm">Morning: {day.morning}</p>
              <p className="mt-1 text-sm">Afternoon: {day.afternoon}</p>
              <p className="mt-1 text-sm">Evening: {day.evening}</p>
            </article>)}</div>
          <div className="mt-5 rounded-2xl bg-[#0d2b2a] p-5 text-white">
            <h3 className="font-editorial text-xl font-bold">Ask an agency to arrange this trip</h3>
            <p className="mt-1 text-xs text-[#d8e3e2]">Send your route and selected experiences for a tailored package.</p>
            <BookingInquiryForm label="Send itinerary inquiry" initialFullName={setup.fullName} initialEmail={setup.email} initialPhone={setup.phone}
              initialArrivalDate={setup.arrivalDate} initialDepartureDate={setup.departureDate}
              arrivalDay={arrivalDay} departureDay={departureDay}
              planDetails={{ interests: [], activities: [...new Set(itinerary.flatMap((day) => day.activities))].slice(0, 30),
                cities: modelCRoute.ordered.map((city) => city.name), days: itinerary.map((day) => ({ dayNumber: day.dayNumber,
                  date: day.date, city: day.city, morning: day.morning, afternoon: day.afternoon, evening: day.evening })) }}
              notes={`Model C direct booking request. Selected bookings: ${setup.bookings.map((item) => `${item.title} (${item.date})`).join(", ") || "None yet"}.`}
              className="mt-4 rounded-full bg-[#b6fce1] px-5 py-3 text-xs font-bold text-[#0d2b2a]" />
          </div>
        </section>}
      </div>

      {/* FILTER CONTROLS BAR */}
      <div className="sticky top-16 z-20 bg-white/95 backdrop-blur-md border-b border-border shadow-sm px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">

          {/* Category Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1 max-w-full custom-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                  selectedCategory === cat.id
                    ? "bg-[#0c0f12] text-[#f6ff52] border-[#0c0f12] shadow-sm"
                    : "bg-muted text-muted-foreground border-border/60 hover:text-foreground"
                }`}
              >
                <cat.icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          {/* Destination Selector Dropdown */}
          <div className="flex items-center gap-2 shrink-0">
            <MapPin className="w-4 h-4 text-amber-700" />
            <span className="text-xs font-bold text-muted-foreground">City:</span>
            <select
              value={selectedDestination}
              onChange={(e) => setSelectedDestination(e.target.value)}
              className="p-2 rounded-xl bg-muted border border-border text-xs font-bold text-foreground outline-none focus:border-amber-500 cursor-pointer"
            >
              <option value="All">All Ceylon Destinations</option>
              {CITIES_DATABASE.map((city) => (
                <option key={city.id} value={city.name}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>

        </div>
      </div>

      {/* CART ADDITION ALERT TOAST */}
      {cartNotice && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0c0f12] text-[#f6ff52] px-6 py-3.5 rounded-2xl shadow-2xl border border-[#f6ff52]/40 flex items-center gap-3 animate-in slide-in-from-bottom-5">
          <Check className="w-4 h-4 text-[#f6ff52]" />
          <span className="text-xs font-bold">{cartNotice}</span>
          <Link href="#model-c-itinerary" className="ml-2 text-xs font-bold underline text-white">
            View Schedule →
          </Link>
        </div>
      )}

      {/* LISTINGS DIRECTORY GRID */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="mb-4 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Found <strong className="text-foreground">{filteredListings.length}</strong> available experiences
          </span>
          <span>Verified Ceylon Partners</span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredListings.length === 0 ? (
            <div className="col-span-full py-20 text-center bg-white rounded-3xl border border-dashed border-border/80">
              <p className="font-serif text-xl font-bold text-foreground mb-1">
                No matching places found
              </p>
              <p className="text-xs text-muted-foreground">
                Try selecting &ldquo;All Experiences&rdquo; or clearing your destination search filter.
              </p>
            </div>
          ) : (
            filteredListings.map((b) => (
              <div
                key={b.id}
                className="bg-white rounded-3xl overflow-hidden border border-[#123a4a]/15 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group"
              >
                <div className="h-52 relative overflow-hidden">
                  <img
                    src={b.image}
                    alt={b.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                    {b.category}
                  </div>
                  <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md text-foreground text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    <span>{b.rating}</span>
                  </div>
                </div>

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 text-amber-700 text-xs font-bold uppercase tracking-wider mb-1">
                      <MapPin className="w-3.5 h-3.5" /> {b.city}
                    </div>
                    <h3 className="font-serif text-xl font-bold text-foreground mb-2 group-hover:text-amber-700 transition-colors">
                      {b.name}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 mb-4">
                      {b.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mb-5">
                      {b.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-medium bg-muted px-2.5 py-0.5 rounded-md text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-border flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-muted-foreground block uppercase">Rate</span>
                      <span className="text-xl font-serif font-bold text-amber-700">
                        ${b.basePrice}
                        <span className="text-xs font-sans text-muted-foreground font-normal">
                          /{b.pricingUnit}
                        </span>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openBooking(b)}
                      className="bg-[#0c0f12] text-[#f6ff52] hover:bg-black px-5 py-2.5 rounded-xl font-bold text-xs tracking-wider uppercase transition-colors shadow-sm"
                    >
                      Book Now
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* CATEGORY BOOKING MODAL */}
      {selectedBusiness && (
        <CategoryBookingModal
          business={selectedBusiness}
          defaultDate={itinerary.find((day) => day.city === selectedBusiness.city && day.dayNumber > 1 && day.dayNumber < totalDays)?.date || setup.arrivalDate}
          defaultDayNumber={itinerary.find((day) => day.city === selectedBusiness.city && day.dayNumber > 1 && day.dayNumber < totalDays)?.dayNumber || 2}
          tripStartDate={setup.arrivalDate} minDate={setup.arrivalDate} maxDate={setup.departureDate}
          allowedDates={itinerary.filter((day) => day.city === selectedBusiness.city && day.dayNumber > 1 && day.dayNumber < totalDays).map((day) => day.date)}
          onClose={() => setSelectedBusiness(null)}
          onAddToCart={handleAddToCart}
        />
      )}

    </div>
  );
}
