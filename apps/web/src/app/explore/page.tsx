"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  Hotel, Utensils, Star, Anchor, Zap, Music, Car,
  MapPin, Search, Filter, ExternalLink, Check,
  ChevronRight, Sparkles
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import { CategoryBookingModal } from "@/components/booking/CategoryBookingModal";
import { BusinessListing, CartAddOnItem, CategoryType } from "@/types/travel";
import { MODEL_C_SETUP_KEY, type ModelCSetup } from "@/lib/modelCPlanning";
import { handleImageError } from "@/lib/imageFallback";
import { useLocalToday } from "@/lib/useLocalToday";

const CATEGORIES: { id: string; label: string; icon: LucideIcon; type?: CategoryType }[] = [
  { id: "All", label: "All Experiences", icon: Sparkles },
  { id: "Hotel", label: "Hotels & Stays", icon: Hotel, type: "Hotel" },
  { id: "Restaurant", label: "Restaurants (Food)", icon: Utensils, type: "Restaurant" },
  { id: "NightClub", label: "Night Clubs", icon: Star, type: "NightClub" },
  { id: "Pub", label: "Pubs", icon: Anchor, type: "Pub" },
  { id: "Adventure", label: "Adventures", icon: Zap, type: "Adventure" },
  { id: "Show", label: "Shows", icon: Music, type: "Show" },
  { id: "Transport", label: "Transport & Chauffeurs", icon: Car, type: "Transport" },
  { id: "Gem and Jewelleries", label: "Gem and Jewelleries", icon: Sparkles, type: "Gem and Jewelleries" },
];
const CATEGORY_LINKS: Record<string, string> = { stays: "Hotel", food: "Restaurant", adventures: "Adventure", shows: "Show" };
export default function ExploreMarketplacePage() {
  const { cities, listings, activities, domains, loading, error: catalogError, retry } = usePublicCatalog();
  const visibleCategories = CATEGORIES.filter((cat) => cat.id === "All" || domains.includes(
    cat.id === "Hotel" ? "stay" : cat.id === "Restaurant" || cat.id === "NightClub" || cat.id === "Pub" ? "food_dining"
      : cat.id === "Show" ? "culture_heritage" : cat.id === "Gem and Jewelleries" ? "gem_jewelleries"
      : cat.id === "Transport" ? (domains.includes("local_transport") ? "local_transport" : "car_rentals") : "adventure_wildlife"));
  const todayLocalDate = useLocalToday();
  const [setup, setSetup] = useState<ModelCSetup>({ fullName: "", email: "", phone: "", arrivalDate: "", departureDate: "", cities: [], bookings: [] });
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const category = new URLSearchParams(window.location.search).get("category")?.toLowerCase();
      const initialCategory = CATEGORIES.find((item) => item.id.toLowerCase() === category || item.id === CATEGORY_LINKS[category ?? ""])?.id;
      if (initialCategory) setSelectedCategory(initialCategory);
      try {
        const saved = JSON.parse(localStorage.getItem(MODEL_C_SETUP_KEY) ?? "null");
        if (saved && Array.isArray(saved.bookings)) {
          setSetup((current) => ({ ...current, bookings: saved.bookings }));
        }
      } catch { /* Ignore an invalid saved basket. */ }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const effectiveCategory = visibleCategories.some((category) => category.id === selectedCategory) ? selectedCategory : "All";
  const [selectedDestination, setSelectedDestination] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const hasLiveStays = listings.some((item) => item.category === "Hotel");
  const showStayGuide = !loading && !catalogError && !hasLiveStays && (selectedCategory === "Hotel" ||
    (effectiveCategory === "All" && selectedDestination === "All" && !searchQuery.trim()));
  const [selectedBusiness, setSelectedBusiness] = useState<BusinessListing | null>(null);
  const [cartNotice, setCartNotice] = useState<string | null>(null);

  const handleAddToCart = (item: CartAddOnItem) => {
    setSetup((current) => {
      const next = { ...current, bookings: [...current.bookings, item] };
      localStorage.setItem(MODEL_C_SETUP_KEY, JSON.stringify(next));
      return next;
    });
    setCartNotice(`Added "${item.title}" to your trip basket!`);
    setTimeout(() => setCartNotice(null), 4000);
  };

  const filteredListings = useMemo(() => {
    return [...listings, ...activities].filter((item) => {
      const matchesCategory = selectedCategory === "Hotel" && !hasLiveStays ? false :
        effectiveCategory === "All" || item.category === effectiveCategory;
      const matchesDestination = selectedDestination === "All" || item.city.toLowerCase() === selectedDestination.toLowerCase();
      const matchesSearch = !searchQuery ||
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.city.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesDestination && matchesSearch;
    });
  }, [listings, activities, effectiveCategory, selectedCategory, hasLiveStays, selectedDestination, searchQuery]);

  function openBooking(business: BusinessListing) {
    setSelectedBusiness(business);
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

      {/* FILTER CONTROLS BAR */}
      {catalogError && (
        <div role="alert" className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-sm font-semibold text-red-700">
          <p>{catalogError}</p>
          <button type="button" onClick={retry} disabled={loading} className="rounded-full border border-red-700 px-4 py-2 text-xs font-bold disabled:opacity-50">
            Try again
          </button>
        </div>
      )}
      <div className="sticky top-16 z-20 bg-white/95 backdrop-blur-md border-b border-border shadow-sm px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">

          {/* Category Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-1 max-w-full custom-scrollbar">
            {visibleCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                  effectiveCategory === cat.id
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
              {cities.map((city) => (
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
          <Link href="/basket?model=C" className="ml-2 text-xs font-bold underline text-white">
            View Basket →
          </Link>
        </div>
      )}

      {/* LISTINGS DIRECTORY GRID */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="mb-4 flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {loading ? "Loading available experiences..." : catalogError ? "Availability is temporarily unavailable" : <>Found <strong className="text-foreground">{filteredListings.length}</strong> available experiences</>}
          </span>
          <span>Live catalog listings</span>
        </div>

        {showStayGuide && (
          <div className="mb-4 rounded-2xl border border-border/80 bg-white px-5 py-4 text-sm">
            <p className="font-semibold">There are no live stays in the catalog right now.</p>
            <p className="mt-1 text-muted-foreground">Compare areas and transport options in our <Link href="/guides" className="font-semibold underline">where-to-stay guides</Link>.</p>
          </div>
        )}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading ? (
            <div role="status" aria-live="polite" className="col-span-full py-20 text-center text-sm text-muted-foreground">
              Loading available experiences...
            </div>
          ) : catalogError ? (
            <div className="col-span-full py-20 text-center bg-white rounded-3xl border border-dashed border-border/80">
              <p className="font-serif text-xl font-bold text-foreground mb-1">Experiences could not be loaded</p>
              <p className="text-xs text-muted-foreground">Try again when the catalog is available.</p>
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="col-span-full py-20 text-center bg-white rounded-3xl border border-dashed border-border/80">
              <p className="font-serif text-xl font-bold text-foreground mb-1">
                {showStayGuide && selectedCategory === "Hotel" ? "Hotels & Stays" :
                  listings.length + activities.length === 0 ? "No experiences are currently available" : "No matching places found"}
              </p>
              <p className="text-xs text-muted-foreground">
                {showStayGuide && selectedCategory === "Hotel" ? "Browse All Experiences to see other available categories." : listings.length + activities.length === 0
                  ? "Please check back later."
                  : "Try selecting 'All Experiences' or clearing your destination search filter."}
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
                    onError={handleImageError}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                    {b.category}
                  </div>
                  {b.rating > 0 && (
                    <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md text-foreground text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span>{b.rating}</span>
                    </div>
                  )}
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
          defaultDate={todayLocalDate}
          defaultDayNumber={1}
          minDate={todayLocalDate}
          onClose={() => setSelectedBusiness(null)}
          onAddToCart={handleAddToCart}
        />
      )}

    </div>
  );
}
