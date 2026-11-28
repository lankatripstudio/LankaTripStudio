"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { ArrowLeft, ArrowRight, Check, MapPin } from "lucide-react";
import { BookingInquiryForm } from "@/components/BookingInquiryForm";
import { ArrivalDaySelector } from "@/components/ArrivalDaySelector";
import { DEFAULT_ARRIVAL_DAY, readArrivalDayChoice, saveArrivalDayChoice, type ArrivalDayChoice } from "@/lib/arrivalDay";
import { updateSavedTripArrival } from "@/lib/planningApi";
import { SriLankaRouteMap } from "@/components/SriLankaRouteMap";
import { CITIES_DATABASE, INTEREST_OPTIONS, TRAVEL_AGENCIES_DATABASE } from "@/lib/knowledgeBase";
import { balanceNights, itineraryDays, matchedCities, rankedPlaces, shortestRoute, suggestedActivityIds, suggestedStops, type ModelAStop } from "@/lib/modelAPlanning";
import { DestinationFeasibility } from "@/components/DestinationFeasibility";
import { assessNamedRoute } from "@/lib/routePlanning";
import { DepartureDaySelector } from "@/components/DepartureDaySelector";
import { DEFAULT_DEPARTURE_DAY, readDepartureDayChoice, saveDepartureDayChoice, sightseeingWindowHours, type DepartureDayChoice } from "@/lib/departureDay";
import { updateSavedTripDeparture } from "@/lib/planningApi";
import { dateAfter, tripDays } from "@/lib/tripDates";

const DURATIONS = [7, 10, 14];
const firstInterests = ["Cultural & Heritage", "Nature & Scenery"];

export function ModelAPlanner() {
  const searchParams = useSearchParams();
  const requestedAgency = searchParams.get("agencyId");
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [arrivalDay, setArrivalDay] = useState<ArrivalDayChoice>(DEFAULT_ARRIVAL_DAY);
  const [departureDay, setDepartureDay] = useState<DepartureDayChoice>(DEFAULT_DEPARTURE_DAY);
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => { if (active) { setArrivalDay(readArrivalDayChoice()); setDepartureDay(readDepartureDayChoice()); } });
    return () => { active = false; };
  }, []);
  const [interests, setInterests] = useState<string[]>(firstInterests);
  const [startDate, setStartDate] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [durationDays, setDurationDays] = useState(7);
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [childrenAges, setChildrenAges] = useState<Array<number | null>>([]);
  const [tier, setTier] = useState<'Budget' | 'Medium' | 'Luxury'>('Medium');
  const [stops, setStops] = useState<ModelAStop[]>(() => suggestedStops(firstInterests, 7));
  const [selectedPlaceIds, setSelectedPlaceIds] = useState<string[]>(() => suggestedActivityIds(suggestedStops(firstInterests, 7), firstInterests));
  const [agencyId, setAgencyId] = useState(requestedAgency ?? "");
  const [error, setError] = useState<string | null>(null);

  const rankedCities = matchedCities(interests);
  const route = shortestRoute(stops);
  const routeCheck = assessNamedRoute(stops.map((stop) => CITIES_DATABASE.find((city) => city.id === stop.cityId)!.name), durationDays);
  const nightsUsed = stops.reduce((sum, stop) => sum + stop.stayNights, 0);
  const days = nightsUsed === durationDays - 1 ? itineraryDays(route.stops, interests, startDate, selectedPlaceIds, arrivalDay, departureDay) : [];
  const finalCity = CITIES_DATABASE.find((city) => city.id === route.stops.at(-1)?.cityId)?.name ?? "Colombo";
  const selectedActivities = CITIES_DATABASE.flatMap((city) => city.places)
    .filter((place) => selectedPlaceIds.includes(place.id)).map((place) => place.name);
  const chosenAgency = TRAVEL_AGENCIES_DATABASE.find((agency) => agency.id === agencyId);

  function chooseInterest(interest: string) {
    const next = interests.includes(interest) ? interests.filter((item) => item !== interest) : [...interests, interest];
    setInterests(next);
    const nextStops = suggestedStops(next, durationDays);
    setStops(nextStops);
    setSelectedPlaceIds(suggestedActivityIds(nextStops, next));
    setDepartureDay((current) => ({ ...current, departureActivities: [] }));
    setError(null);
  }

  function chooseCity(cityId: string) {
    if (cityId === "colombo") return;
    if (stops.some((stop) => stop.cityId === cityId)) {
      setStops(balanceNights(stops.filter((stop) => stop.cityId !== cityId), durationDays));
      const city = CITIES_DATABASE.find((item) => item.id === cityId);
      if (city) setSelectedPlaceIds((current) => current.filter((id) => !city.places.some((place) => place.id === id)));
    } else if ((stops.length + 1) * 2 > durationDays - 1) {
      setError("This trip needs at least two nights per selected city. Increase the duration or remove a city.");
      return;
    } else {
      const check = assessNamedRoute([...stops.map((stop) => CITIES_DATABASE.find((city) => city.id === stop.cityId)!.name),
        CITIES_DATABASE.find((city) => city.id === cityId)!.name], durationDays);
      if (check.errors.length) { setError(check.errors.join(" ")); return; }
      setStops(balanceNights([...stops, { cityId, stayNights: 2, priority: 2 }], durationDays));
      setSelectedPlaceIds((current) => [...current, ...suggestedActivityIds([{ cityId, stayNights: 2, priority: 2 }], interests)]);
    }
    setDepartureDay((current) => ({ ...current, departureActivities: [] }));
    setError(null);
  }

  function goNext() {
    if (step === 1 && (adults < 1 || childrenAges.length !== children || childrenAges.some((age) => age === null || !Number.isInteger(age) || age < 0 || age > 12))) {
      setError("Include at least one adult and enter every child's age as a whole number from 0 to 12."); return;
    }
    if (step === 1 && (!startDate || !departureDate || tripDays(startDate, departureDate) !== durationDays || durationDays < 3 || durationDays > 31 || interests.length === 0)) {
      setError("Choose valid arrival and departure dates for a trip of 3 to 31 days, and at least one interest."); return;
    }
    if (step === 1 && arrivalDay.arrivalDayPreference === "visit" && !arrivalDay.arrivalColomboActivities.length) {
      setError("Choose at least one Colombo place for your arrival day."); return;
    }
    if (step === 2 && (!stops.length || nightsUsed !== durationDays - 1 || stops.some((stop) => stop.stayNights < 2))) {
      setError(`Choose cities with at least 2 nights each. Allocate exactly ${durationDays - 1} nights in total.`); return;
    }
    if (step === 2 && routeCheck.errors.length) { setError(routeCheck.errors.join(" ")); return; }
    if (step === 2 && departureDay.departureDayPreference === "visit" &&
      (!departureDay.departureTime || !departureDay.departureActivities.length ||
        departureDay.departureActivities.length * 1.25 > sightseeingWindowHours(departureDay.departureTime, finalCity))) {
      setError("Choose a later departure flight or fewer short activities that fit before the CMB airport transfer."); return;
    }
    if (step === 2 && stops.some((stop) => {
      const city = CITIES_DATABASE.find((item) => item.id === stop.cityId)!;
      const chosen = city.places.filter((place) => selectedPlaceIds.includes(place.id)).length;
      return chosen < 1 || chosen > (stop.cityId === route.stops[0]?.cityId
        ? 2 * (stop.stayNights - 1) : stop.stayNights * 2 - 1);
    })) {
      setError("Choose at least one activity per city. Full days fit two activities, and transfer days fit one; select Colombo arrival activities above."); return;
    }
    setError(null);
    setStep((current) => Math.min(4, current + 1));
  }

  return (
    <main className="min-h-screen bg-[#d8e3e2] px-4 py-8 text-[#0d2b2a] sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="rounded-3xl border border-[#123a4a]/15 bg-white px-6 py-8 shadow-sm sm:px-10">
          <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-700">Model A · Plan Full Trip</p>
          <h1 className="font-editorial mt-2 text-3xl font-bold sm:text-4xl">Plan around what you love in Sri Lanka</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#46636c]">Choose your dates and travelers, shape a route, review the plan, and send an inquiry.</p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-bold" aria-label={`Step ${step} of 4`}>
            {["1 · Plan basics", "2 · Route", "3 · Itinerary", "4 · Inquiry"].map((name, index) =>
              <span key={name} className={`rounded-full px-3 py-1.5 ${step === index + 1 ? "bg-[#0c0f12] text-[#f6ff52]" : "bg-[#d8e3e2] text-[#46636c]"}`}>{name}</span>)}
          </div>
        </div>

        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

        {step === 1 && (
          <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-editorial text-2xl font-bold">1. Choose experiences and travel dates</h2>
            <p className="mt-2 text-sm text-[#46636c]">Your interests determine which cities and activities we recommend.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {INTEREST_OPTIONS.map((option) => {
                const selected = interests.includes(option.id);
                return <button key={option.id} type="button" aria-pressed={selected} onClick={() => chooseInterest(option.id)}
                  className={`rounded-2xl border p-4 text-left transition ${selected ? "border-[#0d2b2a] bg-[#b6fce1]/60" : "border-[#0d2b2a]/15 hover:border-[#0d2b2a]/50"}`}>
                  <span className="flex items-center gap-2 text-sm font-extrabold">{selected && <Check className="size-4" aria-hidden="true" />}{option.label}</span>
                  <span className="mt-2 block text-xs leading-relaxed text-[#46636c]">{option.desc}</span>
                </button>;
              })}
            </div>
            <div className="mt-6 rounded-2xl border border-[#0d2b2a]/15 p-5">
              <h3 className="text-sm font-extrabold">Travelers and tier</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold">Adults<input type="number" min={1} max={20} value={adults} onChange={(event) => setAdults(Math.max(1, Number(event.target.value) || 1))} className="mt-1 block w-full rounded-xl border p-3" /></label>
                <label className="text-xs font-bold">Children<input type="number" min={0} max={10} value={children} onChange={(event) => {
                  const count = Math.min(10, Math.max(0, Number(event.target.value) || 0)); setChildren(count);
                  setChildrenAges((current) => Array.from({ length: count }, (_, index) => current[index] ?? null));
                }} className="mt-1 block w-full rounded-xl border p-3" /></label>
              </div>
              {children > 0 && <div className="mt-3 grid gap-3 sm:grid-cols-2">{childrenAges.map((age, index) => <label key={index} className="text-xs font-bold">Child {index + 1} Age
                <input type="number" required min={0} max={12} step={1} value={age ?? ''} onChange={(event) => setChildrenAges((current) => current.map((value, position) => position === index ? event.target.value === '' ? null : Number(event.target.value) : value))} className="mt-1 block w-full rounded-xl border p-3" />
              </label>)}</div>}
              <p className="mt-5 text-xs font-bold">Travel tier</p>
              <div className="mt-2 grid grid-cols-3 gap-2">{(['Budget', 'Medium', 'Luxury'] as const).map((option) => <button type="button" key={option} aria-pressed={tier === option} onClick={() => setTier(option)} className={`rounded-xl border px-3 py-3 text-xs font-bold ${tier === option ? 'border-[#0d2b2a] bg-[#b6fce1]' : 'border-[#0d2b2a]/20'}`}>{option}</button>)}</div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-bold">Arrival date
                <input type="date" required value={startDate} onChange={(event) => {
                  setStartDate(event.target.value); setDepartureDate(dateAfter(event.target.value, durationDays - 1));
                }}
                  className="mt-1.5 block w-full rounded-xl border border-[#0d2b2a]/20 p-3 text-sm" />
              </label>
              <label className="text-sm font-bold">Departure date
                <input type="date" required min={startDate || undefined} value={departureDate} onChange={(event) => {
                  setDepartureDate(event.target.value);
                  const days = tripDays(startDate, event.target.value);
                  if (days && days >= 3 && days <= 31) {
                    setDurationDays(days);
                    const nextStops = balanceNights(stops.slice(0, Math.floor((days - 1) / 2)), days);
                    setStops(nextStops); setDepartureDay((current) => ({ ...current, departureActivities: [] }));
                    const allowed = new Set(nextStops.flatMap((stop) => CITIES_DATABASE.find((city) => city.id === stop.cityId)?.places.map((place) => place.id) ?? []));
                    setSelectedPlaceIds((current) => current.filter((id) => allowed.has(id)));
                  }
                }} className="mt-1.5 block w-full rounded-xl border border-[#0d2b2a]/20 p-3 text-sm" />
              </label>
              <label className="text-sm font-bold">Trip duration
                <select value={durationDays} onChange={(event) => {
                  const days = Number(event.target.value);
                  setDurationDays(days);
                  setDepartureDate(dateAfter(startDate, days - 1));
                  const nextStops = balanceNights(stops.slice(0, Math.floor((days - 1) / 2)), days);
                  setStops(nextStops);
                  setDepartureDay((current) => ({ ...current, departureActivities: [] }));
                  const allowed = new Set(nextStops.flatMap((stop) => CITIES_DATABASE.find((city) => city.id === stop.cityId)?.places.map((place) => place.id) ?? []));
                  setSelectedPlaceIds((current) => current.filter((id) => allowed.has(id)));
                }} className="mt-1.5 block w-full rounded-xl border border-[#0d2b2a]/20 p-3 text-sm">
                  {DURATIONS.map((days) => <option key={days} value={days}>{days} days / {days - 1} nights</option>)}
                  {!DURATIONS.includes(durationDays) && <option value={durationDays}>{durationDays} days / {durationDays - 1} nights</option>}
                </select>
              </label>
            </div>
            <div className="mt-6"><ArrivalDaySelector value={arrivalDay} onChange={(next) => {
              setArrivalDay(next); saveArrivalDayChoice(next); setError(null);
              void updateSavedTripArrival(next).catch(() => setError("Your arrival choice is saved on this device, but could not sync to the saved trip."));
            }} /></div>
          </section>
        )}

        {step === 2 && (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <section className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
              <h2 className="font-editorial text-2xl font-bold">2. Shape your matched cities</h2>
              <p className="mt-2 text-sm text-[#46636c]">Suggested cities follow your interests. Choose activities, stays, and priority before reviewing the shortest Haversine route.</p>
              <p className="mt-4 rounded-xl bg-[#b6fce1]/55 px-4 py-3 text-sm font-bold">{nightsUsed} of {durationDays - 1} nights allocated · Minimum 2 per city</p>
              <div className="mt-3"><DestinationFeasibility cities={stops.map((stop) => CITIES_DATABASE.find((city) => city.id === stop.cityId)!.name)} totalDays={durationDays} /></div>
              <div className="mt-4 space-y-3">
                {rankedCities.map((city) => {
                  const stop = stops.find((item) => item.cityId === city.id);
                  return <div key={city.id} className={`rounded-2xl border p-4 ${stop ? "border-[#0d2b2a] bg-[#f5fbf8]" : "border-[#0d2b2a]/15"}`}>
                    <label className="flex cursor-pointer items-start gap-3">
                      <input type="checkbox" checked={Boolean(stop)} disabled={city.id === "colombo"} onChange={() => chooseCity(city.id)} className="mt-1 size-4 accent-[#0d2b2a]" />
                      <span><span className="block text-sm font-extrabold">{city.name}</span>
                        <span className="mt-0.5 block text-xs text-[#46636c]">{city.id === "colombo" ? "Arrival location · " : ""}{city.primaryInterests.join(" · ")}</span></span>
                    </label>
                    {stop && <div className="mt-3 grid gap-3 border-t border-[#0d2b2a]/10 pt-3 sm:grid-cols-2">
                      <label className="text-xs font-bold">Stay nights
                        <input type="number" min={2} max={durationDays - 1} value={stop.stayNights}
                          onChange={(event) => setStops((current) => current.map((item) => item.cityId === city.id ? { ...item, stayNights: Number(event.target.value) || 2 } : item))}
                          className="mt-1 block w-full rounded-xl border border-[#0d2b2a]/20 bg-white p-2.5" />
                      </label>
                      <label className="text-xs font-bold">Priority
                        <select value={stop.priority} onChange={(event) => setStops((current) => current.map((item) => item.cityId === city.id ? { ...item, priority: Number(event.target.value) as 1 | 2 | 3 } : item))}
                          className="mt-1 block w-full rounded-xl border border-[#0d2b2a]/20 bg-white p-2.5">
                          <option value={3}>Must-see</option><option value={2}>High</option><option value={1}>Flexible</option>
                        </select>
                      </label>
                    </div>}
                    {stop && <fieldset className="mt-3 border-t border-[#0d2b2a]/10 pt-3">
                      <legend className="text-xs font-bold">Activities to include</legend>
                      <div className="mt-2 grid gap-2">
                        {rankedPlaces(city, interests).map((place) => <label key={place.id} className="flex cursor-pointer items-start gap-2 text-xs">
                          <input type="checkbox" checked={selectedPlaceIds.includes(place.id)}
                            onChange={() => setSelectedPlaceIds((current) => current.includes(place.id)
                              ? current.filter((id) => id !== place.id) : [...current, place.id])}
                            className="mt-0.5 size-4 accent-[#0d2b2a]" />
                          <span><span className="font-bold">{place.name}</span><span className="ml-1 text-[#46636c]">· {place.category}</span></span>
                        </label>)}
                      </div>
                    </fieldset>}
                  </div>;
                })}
              </div>
            </section>
            <aside className="h-fit rounded-3xl bg-[#0d2b2a] p-6 text-white sm:p-8">
              <h2 className="font-editorial text-xl font-bold">Route preview</h2>
              <p className="mt-2 text-xs text-[#d8e3e2]">Shortest Haversine path from Colombo through your selected cities to CMB. Road distances and times are estimated below.</p>
              <ol className="mt-5 space-y-3">
                {route.stops.map((stop, index) => {
                  const city = CITIES_DATABASE.find((item) => item.id === stop.cityId)!;
                  return <li key={stop.cityId} className="flex items-center gap-3 text-sm"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#b6fce1] font-extrabold text-[#0d2b2a]">{index + 1}</span>
                    <span className="font-bold">{city.name} <span className="font-normal text-[#d8e3e2]">· {stop.stayNights} nights</span></span></li>;
                })}
              </ol>
              <p className="mt-5 text-sm font-bold text-[#b6fce1]">Approx. {route.distanceKm} km straight-line route to CMB</p>
              {route.stops.length > 1 && <div className="mt-5 overflow-hidden rounded-2xl"><SriLankaRouteMap destinations={route.stops.map((stop) => CITIES_DATABASE.find((city) => city.id === stop.cityId)!.name)} height="320px" /></div>}
            </aside>
            <div className="lg:col-span-2"><DepartureDaySelector value={departureDay} finalCity={finalCity} onChange={(next) => {
              setDepartureDay(next); saveDepartureDayChoice(next); setError(null);
              void updateSavedTripDeparture(next).catch(() => setError("Departure choice saved on this device, but could not sync to the saved trip."));
            }} /></div>
          </div>
        )}

        {step === 3 && (
          <section className="mt-6 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
            <h2 className="font-editorial text-2xl font-bold">3. Your day-by-day Sri Lanka itinerary</h2>
            <p className="mt-2 text-sm text-[#46636c]">{durationDays} days · {route.stops.map((stop) => CITIES_DATABASE.find((city) => city.id === stop.cityId)!.name).join(" → ")} · Approx. {route.distanceKm} km straight-line route</p>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {days.map((day) => <article key={day.dayNumber} className="rounded-2xl border border-[#0d2b2a]/15 bg-[#f7fbf9] p-5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0d7a59]">Day {day.dayNumber} · {day.date} · {day.city}</p>
                <h3 className="font-editorial mt-2 text-xl font-bold">{day.title}</h3>
                <dl className="mt-4 space-y-3 text-sm leading-relaxed">
                  <div><dt className="font-bold">Morning</dt><dd className="text-[#46636c]">{day.morning}</dd></div>
                  <div><dt className="font-bold">Afternoon</dt><dd className="text-[#46636c]">{day.afternoon}</dd></div>
                  <div><dt className="font-bold">Evening</dt><dd className="text-[#46636c]">{day.evening}</dd></div>
                </dl>
              </article>)}
            </div>
          </section>
        )}

        {step === 4 && (
          <div className="mt-6 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            <section className="h-fit rounded-3xl bg-[#0d2b2a] p-6 text-white sm:p-8">
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#b6fce1]">Your finished route</p>
              <h2 className="font-editorial mt-2 text-2xl font-bold">{durationDays} days shaped by your interests</h2>
              <p className="mt-3 text-sm text-[#d8e3e2]">{interests.join(" · ")}</p>
              <ol className="mt-5 space-y-2 text-sm">{route.stops.map((stop, index) =>
                <li key={stop.cityId} className="flex items-center gap-2"><MapPin aria-hidden="true" className="size-4 text-[#b6fce1]" />
                  {index + 1}. {CITIES_DATABASE.find((city) => city.id === stop.cityId)!.name} · {stop.stayNights} nights</li>)}</ol>
              <label className="mt-6 block text-sm font-bold">Send to a travel agency
                <select value={agencyId} onChange={(event) => setAgencyId(event.target.value)} className="mt-2 block w-full rounded-xl border border-white/20 bg-white p-3 text-sm text-[#0d2b2a]">
                  <option value="">Match me with an agency</option>
                  {agencyId && !chosenAgency && <option value={agencyId}>Agency selected from your trip plan</option>}
                  {TRAVEL_AGENCIES_DATABASE.map((agency) => <option key={agency.id} value={agency.id}>{agency.name}</option>)}
                </select>
              </label>
              <Link href="/agencies" className="mt-3 inline-block text-xs font-bold text-[#b6fce1] underline underline-offset-2">Compare agencies</Link>
            </section>
            <div className="h-fit rounded-3xl bg-white p-6 shadow-sm sm:p-8"><h2 className="font-editorial text-2xl font-bold">Ready to inquire?</h2><p className="mt-2 text-sm text-[#46636c]">Your route and selected tier will be included with the inquiry.</p>
            <BookingInquiryForm key={`${agencyId}-${tier}`} label="Inquiry" agencyId={agencyId || undefined} agencyName={chosenAgency?.name}
              initialArrivalDate={startDate} initialDepartureDate={departureDate}
              initialFullName={user?.fullName ?? undefined} initialEmail={user?.email ?? undefined}
              initialTravelExperience={tier} notes={`Travelers: ${adults} adults, ${children} children. Child ages: ${childrenAges.filter((age): age is number => age !== null).join(', ') || 'none'}.`}
              arrivalDay={arrivalDay} departureDay={departureDay} planDetails={{ interests, activities: selectedActivities,
                cities: route.stops.map((stop) => CITIES_DATABASE.find((city) => city.id === stop.cityId)!.name), days }} />
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          {step > 1 ? <button type="button" onClick={() => { setStep((current) => current - 1); setError(null); }} className="inline-flex items-center gap-2 rounded-full border border-[#0d2b2a]/30 bg-white px-5 py-3 text-sm font-bold"><ArrowLeft className="size-4" aria-hidden="true" />Back</button>
            : <Link href="/#planning-models" className="rounded-full border border-[#0d2b2a]/30 bg-white px-5 py-3 text-sm font-bold">Planning options</Link>}
          {step < 4 && <button type="button" onClick={goNext} className="inline-flex items-center gap-2 rounded-full bg-[#0d2b2a] px-6 py-3 text-sm font-extrabold text-[#b6fce1] hover:bg-[#16403e]">
            {step === 3 ? "Continue to inquiry" : "Continue"}<ArrowRight className="size-4" aria-hidden="true" /></button>}
        </div>
      </div>
    </main>
  );
}
