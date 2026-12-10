"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import {
  Calendar, Users, Coffee, Compass, Check, ChevronRight, ChevronLeft,
  MapPin, Download, Share2, Phone, Loader2,
  Landmark, Mountain, Palmtree, Binoculars, Utensils, Activity,
  Hotel, Star, Zap, AlertCircle,
  Heart, Bookmark, TrendingUp, Sparkles, ArrowRight, ArrowLeft,
  CreditCard, Lock, ShieldCheck, Trash2, Clock, Car, Music, Anchor,
  Eye, CheckCircle2, Sliders, Info, X
} from "lucide-react";
import { format } from "date-fns";
import { SriLankaRouteMap } from "@/components/SriLankaRouteMap";
import { CategoryBookingModal } from "@/components/booking/CategoryBookingModal";
import { BookingInquiryForm } from "@/components/BookingInquiryForm";
import { ModelAHotelModal } from "@/components/ModelAHotelModal";
import { buildGeneratedPlan, orderedStops, stopIndexForDay, type PlannedHotel } from "@/lib/generatedItinerary";
import { DEMO_CHECKOUT_ENABLED } from "@/lib/checkoutApi";
import { getDraft, saveDraft, SAVED_DRAFT_EMAIL_KEY } from "@/lib/savedDraftsApi";
import { ArrivalDaySelector } from "@/components/ArrivalDaySelector";
import { readArrivalDayChoice, saveArrivalDayChoice } from "@/lib/arrivalDay";
import { updateSavedTripArrival } from "@/lib/planningApi";
import { DestinationFeasibility } from "@/components/DestinationFeasibility";
import { assessNamedRoute } from "@/lib/routePlanning";
import { DepartureDaySelector } from "@/components/DepartureDaySelector";
import { readDepartureDayChoice, saveDepartureDayChoice, sightseeingWindowHours } from "@/lib/departureDay";
import { updateSavedTripDeparture } from "@/lib/planningApi";
import { todayLocalYYYYMMDD, tripDays } from "@/lib/tripDates";
import { useLocalToday } from "@/lib/useLocalToday";
import { downloadItineraryPdf } from "@/lib/itineraryPdf";
import { handleImageError } from "@/lib/imageFallback";
import { usePublicCatalog } from "@/lib/usePublicCatalog";
import {
  INTEREST_OPTIONS,
  generateExpertItinerary
} from "@/lib/knowledgeBase";
import { paceLabel, planDestinations, tooManyPinned } from "@/lib/expertEngine";
import {
  TourPreferences,
  ItineraryDayPlan,
  CartAddOnItem,
  BusinessListing,
  CategoryType,
  PaceType,
  MealPlanType
} from "@/types/travel";

const PACE_OPTIONS = [
  { id: 'Relaxed' as PaceType, icon: Coffee, title: 'Relaxed', desc: 'Fewer cities. Stay each place its full recommended days (e.g. 2 in Galle), 2 sights a day.' },
  { id: 'Moderate' as PaceType, icon: Activity, title: 'Moderate', desc: 'Balanced rhythm. Recommended days per city, 3 sights a day.' },
  { id: 'Fast' as PaceType, icon: Zap, title: 'Packed', desc: 'More cities, shortest worthwhile stays, early starts, up to 4 sights a day.' },
];

const MEAL_PLAN_OPTIONS: MealPlanType[] = [
  'Room Only',
  'Bed & Breakfast',
  'Half Board',
  'Full Board',
  'All Inclusive'
];
const CHILD_AGE_ERROR = "Child age must be 12 or smaller";

type PlanningInputs = Omit<TourPreferences, 'duration' | 'durationDays'>;

const INITIAL_PREFERENCES: PlanningInputs = {
  planningType: 'experience',
  childrenAges: [],
  tier: 'Medium',
  startDate: '',
  adults: 2,
  children: 0,
  interests: ['Cultural & Heritage', 'Nature & Scenery', 'Wildlife & Safari'],
  selectedDestinations: [],
  flightArrivalTime: '',
  arrivalDayPreference: 'decide_later',
  arrivalColomboActivities: [],
  departureDayPreference: 'decide_later',
  departureTime: '',
  departureActivities: [],
  pace: 'Moderate',
  mealPlan: 'Half Board',
  specialRequirements: '',
  user: { name: '', email: '', phone: '', country: 'Sri Lanka' }
};

function TripStudioPlanningPipelineContent({ model }: { model: 'A' | 'B' }) {
  const { cities, listings, domains, loading: catalogLoading, error: catalogError, retry: retryCatalog } = usePublicCatalog();
  const catalogIssue = catalogError ?? (!catalogLoading && !cities.some((city) => city.name === "Colombo")
    ? "The planner needs the Colombo arrival hub, which is currently unavailable." : null);
  const domainForInterest = (name: string) => /gem|jewel/i.test(name) ? 'gem_jewelleries'
    : /beach|water/i.test(name) ? 'beaches_water'
    : /food|culinary/i.test(name) ? 'food_dining'
    : /heritage|cultur/i.test(name) ? 'culture_heritage' : 'adventure_wildlife';
  const interestOptions = [...INTEREST_OPTIONS, ...[...new Set(cities.flatMap((city) => city.primaryInterests))]
    .filter((domain) => !INTEREST_OPTIONS.some((option) => option.id === domain))
    .map((domain) => ({ id: domain, label: domain, desc: `Discover ${domain} experiences in Sri Lanka`, iconName: 'Sparkles' }))]
    .filter((option) => domains.includes(domainForInterest(option.id)));
  const availableInterestIds = new Set(interestOptions.map((option) => option.id));
  const router = useRouter();
  const { user, token } = useAuth();
  const todayLocalDate = useLocalToday();
  const searchParams = useSearchParams();
  const isModelA = model === 'A';
  const requestedAgencyId = searchParams.get('agencyId');

  // 3-Phase Pipeline state: 1: Plan Itinerary, 2: Add-Ons, 3: Checkout
  const [phase, setPhase] = useState<1 | 2 | 3>(1);

  // Phase 1 Wizard Step
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [preferences, setPreferences] = useState<PlanningInputs>({
    ...INITIAL_PREFERENCES,
    user: {
      name: '',
      email: '',
      phone: '',
      country: 'Sri Lanka',
    },
  });
  const [departureDate, setDepartureDate] = useState("");
  const unavailableDestinations = !catalogLoading && !catalogIssue
    ? preferences.selectedDestinations.filter((name) => !cities.some((city) => city.name === name)) : [];
  const [childAgeInputs, setChildAgeInputs] = useState<string[]>([]);
  const [childAgeTouched, setChildAgeTouched] = useState<boolean[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const [draftFormOpen, setDraftFormOpen] = useState(false);
  const [advanceAfterSave, setAdvanceAfterSave] = useState(false);
  const [draftSaving, setDraftSaving] = useState(false);
  const [draftToast, setDraftToast] = useState(false);
  const [draftContact, setDraftContact] = useState({ fullName: '', country: '', email: '' });

  // Generated Itinerary State
  const [dailyPlan, setDailyPlan] = useState<ItineraryDayPlan[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [bookedHotels, setBookedHotels] = useState<PlannedHotel[]>([]);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [planSaveError, setPlanSaveError] = useState<string | null>(null);
  const [saveRetry, setSaveRetry] = useState(0);
  const lastSavedSignature = useRef("");

  // Phase 2: Add-Ons Workspace State
  const [selectedDayNumber, setSelectedDayNumber] = useState<number>(1);
  const [activeCategory, setActiveCategory] = useState<CategoryType>('Hotel');
  const [selectedBusinessForBooking, setSelectedBusinessForBooking] = useState<BusinessListing | null>(null);
  const [cartItems, setCartItems] = useState<CartAddOnItem[]>([]);

  // Phase 3: Checkout State
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [bookingRefCode, setBookingRefCode] = useState('');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const stayDays = tripDays(preferences.startDate, departureDate) ?? 0;
  const childAgeValues = Array.from({ length: preferences.children }, (_, index) =>
    childAgeInputs[index] ?? (preferences.childrenAges[index] == null ? "" : String(preferences.childrenAges[index])));
  const childAgeErrors = childAgeValues.map((value) => /^\d+$/.test(value) && Number(value) <= 12 ? null : CHILD_AGE_ERROR);
  const showChildAgeError = childAgeErrors.map((error, index) => Boolean(error && (childAgeTouched[index] || childAgeValues[index] !== "")));
  const hasChildAgeErrors = preferences.childrenAges.length !== preferences.children || childAgeErrors.some(Boolean);
  const planningPreferences: TourPreferences = {
    ...preferences,
    interests: preferences.interests.filter((interest) => availableInterestIds.has(interest)),
    planningType: preferences.planningType,
    durationDays: stayDays,
    duration: stayDays ? `${stayDays} Days` : '',
  };
  const cartHotels: PlannedHotel[] = cartItems.filter((item) => item.category === "Hotel").map((item) => ({
    id: item.id, listingId: item.listingId, title: item.title, city: item.city,
    tier: "Normal", stopIndex: stopIndexForDay(dailyPlan, Math.max(0, item.dayNumber - 1)), basePriceUsd: null,
  }));
  const hotelsForPlan = isModelA ? bookedHotels : cartHotels;
  const generatedPlan = dailyPlan.length ? buildGeneratedPlan(model, planningPreferences, departureDate, dailyPlan, hotelsForPlan) : null;

  useEffect(() => {
    if (!dailyPlan.length || !preferences.startDate || !departureDate) return;
    const payload = buildGeneratedPlan(model, { ...preferences,
      interests: preferences.interests.filter((interest) => availableInterestIds.has(interest)),
      durationDays: tripDays(preferences.startDate, departureDate) ?? 0,
      duration: "" }, departureDate, dailyPlan, isModelA ? bookedHotels : cartItems
      .filter((item) => item.category === "Hotel").map((item) => ({ id: item.id, listingId: item.listingId,
        title: item.title, city: item.city, tier: "Normal",
        stopIndex: stopIndexForDay(dailyPlan, Math.max(0, item.dayNumber - 1)), basePriceUsd: null })));
    const signature = JSON.stringify(payload) + (token ?? "");
    if (signature === lastSavedSignature.current) return;
    lastSavedSignature.current = signature;
    void fetch(`${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"}/api/planning/save-generated`, {
        method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(payload),
      }).then(async (response) => {
        if (!response.ok) throw new Error((await response.json().catch(() => ({}))).message || "Could not save the generated plan.");
        if (lastSavedSignature.current === signature) setPlanSaveError(null);
      }).catch((cause: unknown) => {
        if (lastSavedSignature.current === signature) {
          lastSavedSignature.current = "";
          setPlanSaveError(cause instanceof Error ? cause.message : "Could not save the generated plan.");
        }
      });
  }, [dailyPlan, bookedHotels, cartItems, departureDate, preferences, model, isModelA, token, saveRetry, domains]);

  // Restore saved choices and account details without setting travel dates.
  useEffect(() => {
    void Promise.resolve().then(() => {
      setPreferences(prev => ({
      ...prev,
      ...readArrivalDayChoice(),
      ...readDepartureDayChoice(),
      // Pre-fill traveller info from AuthContext when logged in (editable by user)
      user: {
        name: prev.user.name || user?.fullName || '',
        email: prev.user.email || user?.email || '',
        phone: prev.user.phone || '',
        country: prev.user.country || 'Sri Lanka',
      },
      }));
    });
  }, [user]);

  useEffect(() => {
    if (isModelA) return;
    const resumeId = searchParams.get('draft');
    const email = typeof window !== 'undefined' ? localStorage.getItem(SAVED_DRAFT_EMAIL_KEY) : null;
    if (!resumeId || !email) return;
    let active = true;
    void getDraft(resumeId, email).then((draft) => {
      if (!active) return;
      const savedInputs = Object.fromEntries(Object.entries(draft.tripData.preferences)
        .filter(([key]) => key in INITIAL_PREFERENCES)) as Partial<PlanningInputs>;
      setDraftId(draft.id);
      setDraftContact({ fullName: draft.fullName, country: draft.country, email: draft.email });
      setPreferences({ ...INITIAL_PREFERENCES, ...savedInputs,
        childrenAges: draft.tripData.preferences.childrenAges ?? [], tier: draft.tripData.preferences.tier ?? 'Medium',
        user: { ...INITIAL_PREFERENCES.user, ...draft.tripData.preferences.user, name: draft.fullName, email: draft.email, country: draft.country } });
      setChildAgeInputs((draft.tripData.preferences.childrenAges ?? []).map((age) => age == null ? "" : String(age)));
      setChildAgeTouched([]);
      setDepartureDate(draft.tripData.departureDate || '');
      setDailyPlan(draft.tripData.dailyPlan || []);
      setCartItems(draft.tripData.cartItems || []);
      setPhase(draft.stage === 'ADD_ONS_BOOKINGS' ? 2 : 1);
      if (draft.tripData.dailyPlan?.length) setWizardStep(4);
    }).catch((cause) => { if (active) setValidationError(cause instanceof Error ? cause.message : 'Could not load this draft.'); });
    return () => { active = false; };
  }, [isModelA, searchParams]);

  const updatePreference = (key: keyof PlanningInputs, value: PlanningInputs[keyof PlanningInputs]) => {
    if (key === 'startDate' && departureDate && departureDate < String(value)) setDepartureDate('');
    setPreferences(prev => ({ ...prev, [key]: value,
      ...(['selectedDestinations', 'interests', 'planningType'].includes(key) ? { departureActivities: [] } : {}) }));
    if (['startDate', 'selectedDestinations', 'interests', 'planningType'].includes(key)) { setDailyPlan([]); setBookedHotels([]); }
    setValidationError(null);
  };

  // --- Phase 1 Wizard Validation ---
  const validateCurrentStep = (stepNumber: number): string | null => {
    if (stepNumber === 1) {
      if (!preferences.startDate || preferences.startDate < todayLocalYYYYMMDD()) return "Choose an arrival date today or later.";
      if (!departureDate || departureDate < preferences.startDate) return "Choose a departure date on or after arrival.";
      if (preferences.adults < 1) return "Please include at least 1 adult traveler.";
      if (preferences.childrenAges.length !== preferences.children || preferences.childrenAges.some((age) => age === null || !Number.isInteger(age) || age < 0 || age > 12))
        return "Enter every child's age as a whole number from 0 to 12.";
      if (stayDays < 3 || stayDays > 31)
        return "Choose valid arrival and departure dates for a trip of 3 to 31 days.";
      if (preferences.arrivalDayPreference === 'visit' && !preferences.arrivalColomboActivities.length) return "Choose at least one Colombo place for arrival day.";
      return null;
    }
    if (stepNumber === 3) {
      if (preferences.departureDayPreference === 'visit') {
        let finalCity = 'Colombo';
        try { finalCity = generateExpertItinerary({ ...planningPreferences, departureDayPreference: 'decide_later' }, cities).at(-1)?.city ?? 'Colombo'; }
        catch (cause) { return cause instanceof Error ? cause.message : 'Choose a feasible route first.'; }
        if (!preferences.departureTime || !preferences.departureActivities.length ||
          preferences.departureActivities.length * 1.25 > sightseeingWindowHours(preferences.departureTime, finalCity))
          return "Choose departure activities that fit before the CMB airport transfer, or choose direct airport travel.";
      }
      if (preferences.planningType === 'experience' && !preferences.interests.some((interest) => availableInterestIds.has(interest))) {
        return "Please select at least 1 interest to craft your itinerary.";
      }
      if (preferences.planningType === 'destination' && preferences.selectedDestinations.length === 0) {
        return "Please select at least 1 city destination.";
      }
      if (preferences.planningType === 'destination') {
        if (unavailableDestinations.length)
          return "Remove destinations that are no longer available.";
        // Too many cities is the user's to fix; far-apart picks are fixed by the expert system adding stops.
        if (tooManyPinned(preferences.selectedDestinations, stayDays, cities))
          return assessNamedRoute(preferences.selectedDestinations, stayDays, cities).errors.join(" ");
        const expertRoute = planDestinations({ totalDays: stayDays, pace: preferences.pace, interests: planningPreferences.interests,
          pinned: preferences.selectedDestinations, mode: 'destination' }, cities);
        if (expertRoute.errors.length) return expertRoute.errors.join(" ");
      }
      return null;
    }
    return null;
  };

  const handleNextStep = () => {
    const error = validateCurrentStep(wizardStep);
    if (error) {
      setValidationError(error);
      return;
    }
    setValidationError(null);
    setWizardStep((prev) => (Math.min(prev + 1, 4) as 1 | 2 | 3 | 4));
  };

  const handlePrevStep = () => {
    setValidationError(null);
    setWizardStep((prev) => (Math.max(prev - 1, 1) as 1 | 2 | 3 | 4));
  };

  // Generate Itinerary using the Expert System
  const handleGenerateItinerary = () => {
    const error = catalogIssue || validateCurrentStep(1) || validateCurrentStep(wizardStep);
    if (error) {
      setValidationError(error);
      return;
    }
    setIsGenerating(true);
    setTimeout(() => {
      try {
        const plan = generateExpertItinerary(planningPreferences, cities);
        setDailyPlan(plan);
        setWizardStep(4); // Move to Itinerary Review
      } catch (cause) { setValidationError(cause instanceof Error ? cause.message : "This route is not feasible for the trip length."); }
      finally { setIsGenerating(false); }
    }, 700);
  };

  // Reorder days in itinerary
  const moveDay = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (index === 0 || index === dailyPlan.length - 1 || targetIndex < 1 || targetIndex >= dailyPlan.length - 1) return;
    const updated = [...dailyPlan];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;
    // Re-index day numbers and dates
    const startDateObj = preferences.startDate ? new Date(preferences.startDate) : new Date();
    const normalized = updated.map((d, idx) => {
      const currentDate = new Date(startDateObj.getTime() + idx * 86400000);
      return {
        ...d,
        dayNumber: idx + 1,
        date: currentDate.toISOString().split('T')[0]
      };
    });
    setDailyPlan(normalized);
    const oldStops = orderedStops(dailyPlan);
    const nextStops = orderedStops(normalized);
    setBookedHotels((current) => current.flatMap((hotel) => {
      const previousCity = oldStops[hotel.stopIndex]?.city;
      if (!previousCity) return [];
      const occurrence = oldStops.slice(0, hotel.stopIndex + 1).filter((stop) => stop.city === previousCity).length;
      const nextIndex = nextStops.findIndex((stop, stopNumber) => stop.city === previousCity &&
        nextStops.slice(0, stopNumber + 1).filter((entry) => entry.city === previousCity).length === occurrence);
      return nextIndex < 0 ? [] : [{ ...hotel, stopIndex: nextIndex }];
    }));
  };

  // Add-on Cart actions
  const handleAddCartItem = (item: CartAddOnItem) => {
    setCartItems(prev => [...prev, item]);
  };

  const handleRemoveCartItem = (id: string) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  const cartTotal = cartItems.reduce((sum, item) => sum + item.price, 0);
  const grandTotal = cartTotal;

  const persistDraft = async (stage: 'PLAN_FULL_TRIP' | 'ADD_ONS_BOOKINGS', contact = draftContact, planData = dailyPlan) => {
    const fullName = contact.fullName.trim();
    const country = contact.country.trim();
    const email = contact.email.trim();
    if (!fullName || !country || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setValidationError('Enter your full name, country, and a valid email address.');
      setDraftFormOpen(true);
      return false;
    }
    setDraftSaving(true);
    try {
      const saved = await saveDraft({ fullName, country, email, model: 'B', stage,
        tripData: { preferences: { ...planningPreferences, user: { ...preferences.user, name: fullName, email, country } }, departureDate, dailyPlan: planData, cartItems } }, draftId ?? undefined);
      setDraftId(saved.id);
      setDraftContact({ fullName, country, email });
      setPreferences((current) => ({ ...current, user: { ...current.user, name: fullName, email, country } }));
      localStorage.setItem(SAVED_DRAFT_EMAIL_KEY, email);
      if (!draftId) router.replace(`/plan?model=B&draft=${encodeURIComponent(saved.id)}`, { scroll: false });
      setDraftFormOpen(false);
      setDraftToast(true);
      window.setTimeout(() => setDraftToast(false), 5000);
      setValidationError(null);
      return true;
    } catch (cause) { setValidationError(cause instanceof Error ? cause.message : 'Could not save your draft.'); return false; }
    finally { setDraftSaving(false); }
  };

  const proceedToAddOns = async () => {
    const error = validateCurrentStep(1) || validateCurrentStep(3);
    if (error) { setValidationError(error); setPhase(1); return; }
    let plan = dailyPlan;
    if (!plan.length) {
      try { plan = generateExpertItinerary(planningPreferences, cities); setDailyPlan(plan); }
      catch (cause) { setValidationError(cause instanceof Error ? cause.message : 'This route is not feasible.'); return; }
    }
    if (!draftId) { setAdvanceAfterSave(true); setDraftFormOpen(true); return; }
    const saved = await persistDraft('ADD_ONS_BOOKINGS', draftContact, plan);
    if (saved) setPhase(2);
  };

  // Final Checkout Submission
  const handleCompletePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!DEMO_CHECKOUT_ENABLED) return;
    if (!/^[+\d][\d\s().-]{6,39}$/.test(preferences.user.phone.trim()) || preferences.user.phone.replace(/\D/g, '').length < 7) {
      setValidationError('Enter a valid phone number before checkout.'); return;
    }
    setIsProcessingPayment(true);
    setTimeout(() => {
      setIsProcessingPayment(false);
      const generatedRef = `LTS-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      setBookingRefCode(generatedRef);
      setPaymentSuccess(true);
    }, 1200);
  };

  // Current active day data in Phase 2
  const currentActiveDay = dailyPlan[selectedDayNumber - 1] || dailyPlan[0] || {
    dayNumber: 1,
    city: 'Colombo',
    date: preferences.startDate || '2026-12-01'
  };

  const filteredBusinesses = listings.filter(
    b => b.city.toLowerCase() === currentActiveDay.city.toLowerCase() && b.category === activeCategory
  );
  const destinationExpert = preferences.planningType === 'destination' && stayDays >= 3 && cities.length > 0
    && !tooManyPinned(preferences.selectedDestinations, stayDays, cities)
    ? planDestinations({ totalDays: stayDays, pace: preferences.pace, interests: planningPreferences.interests,
      pinned: preferences.selectedDestinations, mode: 'destination' }, cities) : null;
  const interestRouteCities = preferences.planningType === 'experience' ? (() => {
    try { return [...new Set(generateExpertItinerary(planningPreferences, cities).map((day) => day.city))]; }
    catch { return []; }
  })() : [];

  return (
    <div className="min-h-screen bg-[#d8e3e2] text-[#0c0f12] font-sans pb-24">
      {catalogLoading && <p role="status" className="mx-auto max-w-7xl px-4 py-3 text-sm">Loading trip destinations…</p>}
      {catalogIssue && (
        <div role="alert" className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm font-semibold text-red-700">
          <p>{catalogIssue}</p>
          <button type="button" onClick={() => { setValidationError(null); retryCatalog(); }} className="rounded-full border border-red-700 px-4 py-2 text-xs font-bold">
            Try again
          </button>
        </div>
      )}

      {/* --- PIPELINE GLOBAL PROGRESS HEADER --- */}
      <nav className="sticky top-16 z-30 bg-white/95 backdrop-blur-md border-b border-border/60 shadow-sm px-4 sm:px-8 py-3">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold tracking-widest text-[#0c0f12] uppercase bg-[#f6ff52] px-3 py-1 rounded-full">
              {isModelA ? 'Model A · Plan Full Trip' : 'Trip Studio Pipeline'}
            </span>
            <span className="text-xs text-muted-foreground hidden sm:inline">•</span>
            <span className="text-xs font-semibold text-[#123a4a] hidden sm:inline">
              Sri Lankan Expert Guided Journey
            </span>
          </div>

          {/* 3 Pipeline Phases Indicator */}
          <div className="flex items-center gap-2 sm:gap-4 text-xs font-bold">
            <button
              onClick={() => setPhase(1)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all ${
                phase === 1
                  ? "bg-[#0c0f12] text-[#f6ff52] shadow-sm"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">1</span>
              <span>Plan Full Trip</span>
            </button>

            {!isModelA && <><ChevronRight className="w-4 h-4 text-muted-foreground" />

            <button
              onClick={() => void proceedToAddOns()}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all ${
                phase === 2
                  ? "bg-[#0c0f12] text-[#f6ff52] shadow-sm"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">2</span>
              <span>Add-Ons & Bookings</span>
            </button></>}

            {!isModelA && <><ChevronRight className="w-4 h-4 text-muted-foreground" />

            <button
              disabled={!DEMO_CHECKOUT_ENABLED}
              onClick={() => { if (phase === 2 || phase === 3) setPhase(3); else void proceedToAddOns(); }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all disabled:opacity-50 ${
                phase === 3
                  ? "bg-[#0c0f12] text-[#f6ff52] shadow-sm"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">3</span>
              <span>{DEMO_CHECKOUT_ENABLED ? `Demo Checkout ($${grandTotal})` : "Online payments unavailable"}</span>
            </button></>}
          </div>
        </div>
      </nav>

      {!isModelA && draftFormOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
        <form onSubmit={async (event) => { event.preventDefault(); const saved = await persistDraft(advanceAfterSave ? 'ADD_ONS_BOOKINGS' : phase === 2 ? 'ADD_ONS_BOOKINGS' : 'PLAN_FULL_TRIP'); if (saved && advanceAfterSave) { setPhase(2); setAdvanceAfterSave(false); } }}
          className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
          <div className="flex items-start justify-between gap-4"><div><h2 className="font-serif text-2xl font-bold">Save as Draft</h2><p className="mt-1 text-sm text-[#46636c]">Find this trip later in History and Graph.</p></div>
            <button type="button" aria-label="Close" onClick={() => { setDraftFormOpen(false); setAdvanceAfterSave(false); }}><X className="size-5" /></button></div>
          {validationError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{validationError}</p>}
          <div className="mt-5 space-y-4">
            <label className="block text-sm font-bold">Full Name<input required autoComplete="name" value={draftContact.fullName} onChange={(e) => setDraftContact({ ...draftContact, fullName: e.target.value })} className="mt-1 block w-full rounded-xl border p-3 font-normal" /></label>
            <label className="block text-sm font-bold">Country<input required autoComplete="country-name" value={draftContact.country} onChange={(e) => setDraftContact({ ...draftContact, country: e.target.value })} className="mt-1 block w-full rounded-xl border p-3 font-normal" /></label>
            <label className="block text-sm font-bold">Email<input required type="email" autoComplete="email" value={draftContact.email} onChange={(e) => setDraftContact({ ...draftContact, email: e.target.value })} className="mt-1 block w-full rounded-xl border p-3 font-normal" /></label>
          </div>
          <button disabled={draftSaving} type="submit" className="mt-6 w-full rounded-full bg-[#0d2b2a] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{draftSaving ? 'Saving…' : advanceAfterSave ? 'Save and continue' : 'Save as Draft'}</button>
        </form>
      </div>}

      {/* ========================================================================= */}
      {/* ===================== PHASE 1: PLAN YOUR FULL TRIP ===================== */}
      {/* ========================================================================= */}
      {phase === 1 && (
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">

          {!isModelA && <div className="mb-5 flex items-center justify-end gap-3">
            {draftToast && <div role="status" className="max-w-xs rounded-xl bg-[#0d2b2a] px-4 py-2 text-center text-xs font-bold text-white shadow-lg">Your draft was saved in History and Graph.</div>}
            <button type="button" onClick={() => { setAdvanceAfterSave(false); setDraftFormOpen(true); }} className="rounded-full bg-[#0d2b2a] px-5 py-2.5 text-sm font-bold text-white">Save as Draft</button>
          </div>}

          {/* STEP 1: BASICS */}
          {wizardStep === 1 && (
            <div className="max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-[#123a4a]/15 animate-in fade-in duration-300">
              <div className="mb-8">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-700 block mb-1">
                  Phase 1 • Step 1 of 3
                </span>
                <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#0c0f12]">
                  Let&apos;s start with the basics
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Tell us about your timing, travelers, and travel style for an optimized route.
                </p>
              </div>

              {validationError && (
                <div className="mb-6 p-4 rounded-xl bg-red-50 text-red-700 text-xs font-semibold flex items-center gap-2 border border-red-200">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}

              <div className="space-y-8">
                {/* Dates & CMB Flight Arrival */}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                      Tentative Start Date
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        type="date"
                        min={todayLocalDate}
                        required
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-background border border-border text-sm font-medium text-foreground outline-none focus:border-amber-500"
                        value={preferences.startDate}
                        onChange={(e) => updatePreference('startDate', e.target.value)}
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Helps match peak weather & seasonal beach surf
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Departure date</label>
                    <input type="date" required min={preferences.startDate || todayLocalDate} value={departureDate}
                      onChange={(event) => {
                        setDepartureDate(event.target.value);
                        setPreferences((current) => ({ ...current, departureActivities: [] }));
                        setDailyPlan([]);
                        setBookedHotels([]);
                        setValidationError(null);
                      }} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm" />
                    {stayDays > 0 && <p className="mt-1 text-[10px] text-muted-foreground">{stayDays} days · {stayDays - 1} nights, calculated from your dates</p>}
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                      Flight Arrival Time (Optional, at Colombo CMB)
                    </label>
                    <div className="relative">
                      <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        type="time"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-background border border-border text-sm font-medium text-foreground outline-none focus:border-amber-500"
                        value={preferences.flightArrivalTime}
                        onChange={(e) => updatePreference('flightArrivalTime', e.target.value)}
                      />
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Helps time your arrival-day transfer and chosen activities
                    </p>
                  </div>
                </div>

                <ArrivalDaySelector value={preferences} onChange={(choice) => {
                  const next = { ...preferences, ...choice };
                  setPreferences(next);
                  if (dailyPlan.length) setDailyPlan(generateExpertItinerary({ ...next, durationDays: stayDays, duration: `${stayDays} Days` }, cities));
                  saveArrivalDayChoice(choice);
                  void updateSavedTripArrival(choice).catch(() => setValidationError("Your arrival choice is saved on this device, but could not sync to the saved trip."));
                  setValidationError(null);
                }} />

                {/* Travelers */}
                <div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                      Travelers
                    </label>
                    <div className="flex gap-3">
                      <div className="flex-1">
                        <span className="text-[11px] text-muted-foreground block mb-1">Adults (12+)</span>
                        <div className="relative">
                          <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <input
                            type="number"
                            min="1"
                            max="20"
                            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-background border border-border text-sm font-bold"
                            value={preferences.adults}
                            onChange={(e) => updatePreference('adults', parseInt(e.target.value) || 1)}
                          />
                        </div>
                      </div>
                      <div className="flex-1">
                        <span className="text-[11px] text-muted-foreground block mb-1">Children</span>
                        <div className="relative">
                          <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <input
                            type="number"
                            min="0"
                            max="10"
                            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-background border border-border text-sm font-bold"
                            value={preferences.children}
                            onChange={(e) => {
                              const count = Math.min(10, Math.max(0, parseInt(e.target.value) || 0));
                              setPreferences((current) => ({ ...current, children: count, childrenAges: Array.from({ length: count }, (_, index) => current.childrenAges[index] ?? null) }));
                              setChildAgeInputs((current) => Array.from({ length: count }, (_, index) => current[index] ??
                                (preferences.childrenAges[index] == null ? "" : String(preferences.childrenAges[index]))));
                              setChildAgeTouched((current) => Array.from({ length: count }, (_, index) => current[index] ?? false));
                              setValidationError(null);
                            }}
                          />
                        </div>
                      </div>
                    </div>
                    {preferences.children > 0 && <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {childAgeValues.map((_, index) => <div key={index}>
                        <label htmlFor={`child-age-${index}`} className="text-xs font-bold">Child {index + 1} Age</label>
                        <input id={`child-age-${index}`} type="text" inputMode="numeric" required value={childAgeValues[index]}
                          aria-invalid={showChildAgeError[index]}
                          aria-describedby={showChildAgeError[index] ? `child-age-error-${index}` : undefined}
                          onChange={(event) => {
                            const value = event.target.value;
                            setChildAgeInputs((current) => { const next = [...current]; next[index] = value; return next; });
                            setChildAgeTouched((current) => { const next = [...current]; next[index] = true; return next; });
                            const nextAges = [...preferences.childrenAges];
                            nextAges[index] = /^\d+$/.test(value) && Number(value) <= 12 ? Number(value) : null;
                            updatePreference('childrenAges', nextAges);
                          }}
                          className={`mt-1 block w-full rounded-xl border bg-background p-3 text-sm ${showChildAgeError[index] ? 'border-red-600 ring-1 ring-red-600 focus:border-red-600 focus:outline-red-600' : 'border-border'}`} />
                        {showChildAgeError[index] && <p id={`child-age-error-${index}`} role="alert" className="mt-1 text-xs font-semibold text-red-600">{CHILD_AGE_ERROR}</p>}
                      </div>)}
                    </div>}
                  </div>

                </div>

                {/* Pace of Travel */}
                <div><p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">Travel tier</p>
                  <div className="grid grid-cols-3 gap-2">{(['Budget', 'Medium', 'Luxury'] as const).map((tier) => <button key={tier} type="button" aria-pressed={preferences.tier === tier}
                    onClick={() => updatePreference('tier', tier)} className={`rounded-xl border px-3 py-3 text-sm font-bold ${preferences.tier === tier ? 'border-[#0c0f12] bg-[#0c0f12] text-[#f6ff52]' : 'border-border bg-white'}`}>{tier}</button>)}</div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                    Travel Pace
                  </label>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {PACE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updatePreference('pace', opt.id)}
                        className={`p-4 rounded-2xl border text-left transition-all ${
                          preferences.pace === opt.id
                            ? "bg-[#0c0f12] text-[#f6ff52] border-[#0c0f12] shadow-sm"
                            : "bg-background text-foreground border-border hover:bg-muted"
                        }`}
                      >
                        <opt.icon className={`w-5 h-5 mb-2 ${preferences.pace === opt.id ? "text-[#f6ff52]" : "text-amber-600"}`} />
                        <h4 className="font-bold text-sm mb-1">{opt.title}</h4>
                        <p className={`text-[11px] leading-relaxed ${preferences.pace === opt.id ? "text-white/80" : "text-muted-foreground"}`}>
                          {opt.desc}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Special Requests */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
                    Special Remarks & Preferences (Optional)
                  </label>
                  <textarea
                    rows={2}
                    className="w-full p-3 rounded-xl bg-background border border-border text-xs text-foreground outline-none focus:border-amber-500"
                    placeholder="e.g. Vegetarian cuisine, anniversary trip, need ground-floor rooms..."
                    value={preferences.specialRequirements}
                    onChange={(e) => updatePreference('specialRequirements', e.target.value)}
                  />
                </div>
              </div>

              {/* Step Navigation */}
              <div className="mt-10 flex justify-end">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="bg-[#0c0f12] text-[#f6ff52] px-8 py-3.5 rounded-full font-bold text-sm hover:bg-black transition-all shadow-md flex items-center gap-2"
                >
                  <span>Choose Planning Style</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: METHOD SELECTION */}
          {wizardStep === 2 && (
            <div className="max-w-4xl mx-auto bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-[#123a4a]/15 text-center animate-in fade-in duration-300">
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-700 block mb-1">
                Phase 1 • Step 2 of 3
              </span>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#0c0f12] mb-3">
                How do you want to plan?
              </h1>
              <p className="text-sm text-muted-foreground max-w-lg mx-auto mb-10">
                Choose cities directly or discover them through your interests and activities.
              </p>

              <div className="grid gap-6 max-w-3xl mx-auto sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    updatePreference('planningType', 'experience');
                    setWizardStep(3);
                  }}
                  className={`p-8 rounded-3xl border-2 text-left transition-all hover:scale-[1.02] duration-200 group flex flex-col justify-between ${
                    preferences.planningType === 'experience'
                      ? "border-amber-500 bg-amber-50/50 shadow-md ring-1 ring-amber-500"
                      : "border-border bg-card hover:border-amber-300"
                  }`}
                >
                  <div>
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-4 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                      <Compass className="w-7 h-7" />
                    </div>
                    <h3 className="text-xl font-bold text-foreground mb-2">{isModelA ? "I don't know the cities" : "I know activities"}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Select what you love (wildlife, tea hills, surf, ancient temples) and our system maps the perfect cities & hidden places.
                    </p>
                  </div>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 group-hover:translate-x-1 transition-transform">
                    Select by Interests →
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    updatePreference('planningType', 'destination');
                    setWizardStep(3);
                  }}
                  className={`p-8 rounded-3xl border-2 text-left transition-all hover:scale-[1.02] duration-200 group flex flex-col justify-between ${
                    preferences.planningType === 'destination'
                      ? "border-amber-500 bg-amber-50/50 shadow-md ring-1 ring-amber-500"
                      : "border-border bg-card hover:border-amber-300"
                  }`}
                >
                  <div>
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mb-4 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                      <MapPin className="w-7 h-7" />
                    </div>
                    <h3 className="text-xl font-bold text-foreground mb-2">I know cities</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Pick your dream stops (e.g. Kandy, Galle, Sigiriya) and we will automatically route, sequence, and fill the itinerary.
                    </p>
                  </div>
                  <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 group-hover:translate-x-1 transition-transform">
                    Select Destinations on Map →
                  </span>
                </button>
              </div>

              <div className="mt-10 flex justify-between items-center max-w-3xl mx-auto">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-6 py-2.5 rounded-full border border-border text-xs font-bold hover:bg-muted transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SELECTION (INTERESTS OR DESTINATIONS) */}
          {wizardStep === 3 && (
            <div className="max-w-5xl mx-auto bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-[#123a4a]/15 animate-in fade-in duration-300">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-700 block mb-1">
                    Phase 1 • Step 3 of 3
                  </span>
                  <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#0c0f12]">
                    {preferences.planningType === 'experience'
                      ? "What excites you most about Sri Lanka?"
                      : "Choose your dream destinations"}
                  </h1>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                    {preferences.planningType === 'experience'
                      ? "Select all interests that apply. We link places and cities directly to your taste."
                      : "Pick the places you wish to explore. Our engine maps and auto-completes the route."}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => updatePreference('planningType', preferences.planningType === 'experience' ? 'destination' : 'experience')}
                  className="text-xs font-bold text-amber-700 hover:underline flex items-center gap-1"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  Switch to {preferences.planningType === 'experience' ? "Cities" : "Activities"} Mode
                </button>
              </div>

              {validationError && (
                <div className="mb-6 p-4 rounded-xl bg-red-50 text-red-700 text-xs font-semibold flex items-center gap-2 border border-red-200">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}

              {/* INTERACTION: EXPERIENCE MODE */}
              {preferences.planningType === 'experience' && (
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 mb-8">
                  {interestOptions.map((item) => {
                    const isSelected = preferences.interests.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          const updated = isSelected
                            ? preferences.interests.filter(i => i !== item.id)
                            : [...preferences.interests, item.id];
                          updatePreference('interests', updated);
                        }}
                        className={`p-5 rounded-2xl border text-left transition-all relative overflow-hidden flex flex-col justify-between ${
                          isSelected
                            ? "border-amber-500 bg-amber-50/60 shadow-sm ring-1 ring-amber-500"
                            : "border-border bg-card hover:bg-muted"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Interest</span>
                            <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                              isSelected ? "bg-amber-600 border-amber-600 text-white" : "border-border"
                            }`}>
                              {isSelected && <Check className="w-3 h-3" />}
                            </div>
                          </div>
                          <h4 className="font-bold text-base text-foreground mb-1">{item.label}</h4>
                          <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* INTERACTION: DESTINATION MODE */}
              {preferences.planningType === 'destination' && (
                <div className="space-y-6 mb-8">
                  {/* Integrated OpenStreetMap showing selected stops */}
                  <SriLankaRouteMap
                    destinations={destinationExpert ? ['Colombo', ...destinationExpert.stops.map((stop) => stop.city.name)] : preferences.selectedDestinations}
                    stops={destinationExpert
                      ? [...cities.filter((city) => city.name === 'Colombo'), ...destinationExpert.stops.map((stop) => stop.city)]
                        .map((city) => ({ city: city.name, lat: city.lat, lng: city.lng }))
                      : cities.filter((city) => preferences.selectedDestinations.includes(city.name))
                        .map((city) => ({ city: city.name, lat: city.lat, lng: city.lng }))}
                    height="320px"
                    className="border border-border/80"
                  />
                  <DestinationFeasibility cities={destinationExpert ? destinationExpert.stops.map((stop) => stop.city.name)
                    : preferences.selectedDestinations} totalDays={stayDays} catalog={cities} />
                  {stayDays >= 3 && cities.length > 0 && (() => {
                    const expert = destinationExpert;
                    if (!expert || !expert.autoAdded.length) return null;
                    return (
                      <section className="rounded-2xl border border-[#0d2b2a]/15 bg-white p-4 text-[#0d2b2a]">
                        <p className="text-sm font-extrabold">
                          You picked {expert.stops.length - expert.autoAdded.length} — this {stayDays}-day {paceLabel(preferences.pace).toLowerCase()} trip works best with {expert.stops.length}. The expert system will add:
                        </p>
                        <ul className="mt-2 grid gap-1 text-xs text-[#46636c]">
                          {expert.stops.filter((stop) => !stop.pinned).map((stop) => (
                            <li key={stop.city.id}><span className="font-bold text-[#0d2b2a]">{stop.city.name}</span> · {stop.nights} day{stop.nights > 1 ? 's' : ''} · {stop.reason}</li>
                          ))}
                        </ul>
                        <p className="mt-2 text-[11px] text-[#46636c]">Chosen by your interests, distance from your cities and each place&apos;s ideal stay. Pick a city yourself to replace a suggestion.</p>
                      </section>
                    );
                  })()}

                  <div>
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                      Available Ceylon Destinations
                    </span>
                    {unavailableDestinations.length > 0 && (
                      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-red-700">
                        <p>Unavailable destinations: {unavailableDestinations.join(", ")}</p>
                        <button type="button" className="font-bold underline" onClick={() => {
                          updatePreference("selectedDestinations", preferences.selectedDestinations.filter((name) => !unavailableDestinations.includes(name)));
                        }}>Remove unavailable destinations</button>
                      </div>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                      {cities.map((city) => {
                        const isSelected = preferences.selectedDestinations.includes(city.name);
                        return (
                          <button
                            key={city.id}
                            type="button"
                            onClick={() => {
                              const updated = isSelected
                                ? preferences.selectedDestinations.filter(c => c !== city.name)
                                : [...preferences.selectedDestinations, city.name];
                              if (!isSelected && tooManyPinned(updated, stayDays, cities)) {
                                setValidationError(assessNamedRoute(updated, stayDays, cities).errors.join(" ")); return; }
                              updatePreference('selectedDestinations', updated);
                            }}
                            className={`p-3 rounded-xl border text-left transition-all flex items-center gap-2.5 ${
                              isSelected
                                ? "border-amber-500 bg-amber-100/80 font-bold text-amber-950 ring-1 ring-amber-500"
                                : "border-border bg-background hover:bg-muted text-foreground text-xs font-semibold"
                            }`}
                          >
                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                              isSelected ? "bg-amber-600 border-amber-600 text-white" : "border-border"
                            }`}>
                              {isSelected && <Check className="w-2.5 h-2.5" />}
                            </div>
                            <span className="truncate">{city.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {preferences.planningType === 'experience' &&
                <DestinationFeasibility cities={interestRouteCities} totalDays={stayDays} />}

              <DepartureDaySelector value={preferences} finalCity={(() => {
                try { return generateExpertItinerary({ ...planningPreferences, departureDayPreference: 'decide_later' }, cities).at(-1)?.city ?? 'Colombo'; }
                catch { return 'Colombo'; }
              })()} onChange={(choice) => {
                const next = { ...preferences, ...choice };
                setPreferences(next);
                if (dailyPlan.length) {
                  try { setDailyPlan(generateExpertItinerary({ ...next, durationDays: stayDays, duration: `${stayDays} Days` }, cities)); }
                  catch (cause) { setValidationError(cause instanceof Error ? cause.message : "Choose a feasible route first."); }
                }
                saveDepartureDayChoice(choice);
                void updateSavedTripDeparture(choice).catch(() => setValidationError("Departure choice saved on this device, but could not sync to the saved trip."));
              }} />

              {/* Action Nav */}
              <div className="flex items-center justify-between pt-6 border-t border-border">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="px-6 py-2.5 rounded-full border border-border text-xs font-bold hover:bg-muted transition-colors flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>

                <button
                  type="button"
                  onClick={handleGenerateItinerary}
                  disabled={isGenerating || catalogLoading || !!catalogIssue || hasChildAgeErrors}
                  className="bg-[#0c0f12] text-[#f6ff52] px-9 py-3.5 rounded-full font-bold text-sm hover:bg-black transition-all shadow-lg flex items-center gap-2 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#f6ff52]" />
                      <span>Optimizing Ceylon Route...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-[#f6ff52]" />
                      <span>Generate Itinerary Plan</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: ITINERARY REVIEW & THE "MOVE TO ADD-ONS" SHOWSTOPPER */}
          {wizardStep === 4 && (
            <div className="space-y-8 animate-in fade-in duration-500">

              {/* Itinerary Header */}
              <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-[#123a4a]/15 text-center">
                <span className="text-xs font-extrabold uppercase tracking-widest text-amber-700 block mb-1">
                  Your Tailored Island Route
                </span>
                <h1 className="font-serif text-3xl sm:text-5xl font-bold text-[#0c0f12] mb-3">
                  Sri Lanka Explorer • {dailyPlan.length} Days
                </h1>
                <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
                  Expertly sequenced based on your {paceLabel(preferences.pace)} pace and selected interests.
                  {isModelA ? ' Review your route and send an inquiry to a travel agency.' : ' Review your route, download your PDF, or proceed to add accommodation & dining.'}
                </p>

                <div className="flex flex-wrap justify-center gap-3 text-xs font-bold">
                  <span className="bg-muted px-4 py-2 rounded-full border border-border flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-amber-600" />
                    <span>{stayDays} Days · {stayDays - 1} Nights</span>
                  </span>
                  <span className="bg-muted px-4 py-2 rounded-full border border-border flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-amber-600" />
                    <span>{preferences.adults} Adults, {preferences.children} Kids</span>
                  </span>
                </div>
              </div>

              {/* Main 2-Column Display: Map Left / Days Right */}
              <div className="grid lg:grid-cols-12 gap-8 items-start">

                {/* Left: OpenStreetMap Sticky Route Visualizer */}
                <div className="lg:col-span-5 sticky top-28 space-y-4">
                  <SriLankaRouteMap
                    destinations={dailyPlan.map(d => d.city)}
                    height="460px"
                    className="shadow-md"
                  />
                  <div className="bg-white p-4 rounded-2xl border border-border text-xs text-muted-foreground flex items-center justify-between">
                    <span>{dailyPlan.length} Stops Connected</span>
                    <span className="font-semibold text-foreground">Zero Backtracking Route</span>
                  </div>
                </div>

                {/* Right: Day by Day Cards with Reorder & Linked City Attractions */}
                <div className="lg:col-span-7 space-y-5">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="font-serif text-2xl font-bold text-foreground">Day-by-Day Journey</h3>
                    <span className="text-xs text-muted-foreground">Use arrows to adjust order</span>
                  </div>

                  {dailyPlan.map((day, idx) => (
                    <div
                      key={day.dayNumber}
                      className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-border/80 hover:shadow-md transition-all flex flex-col sm:flex-row gap-5 group"
                    >
                      {/* Photo Thumbnail */}
                      <div className="w-full sm:w-44 h-48 rounded-2xl overflow-hidden relative shrink-0">
                        <img
                          src={day.imageUrl}
                          alt={day.city}
                          onError={handleImageError}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute top-2.5 left-2.5 bg-black/75 backdrop-blur-md text-[#f6ff52] text-xs font-bold px-2.5 py-1 rounded-full">
                          Day {day.dayNumber}
                        </div>
                        <div className="absolute bottom-2.5 left-2.5 bg-white/90 backdrop-blur-md text-[#0c0f12] text-[10px] font-bold px-2 py-0.5 rounded-md">
                          {day.date}
                        </div>
                      </div>

                      {/* Content */}
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          {/* Reason & badges */}
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                              <MapPin className="w-3 h-3" /> {day.city}
                            </span>
                            {day.isTransferDay && (
                              <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                                Transfer Day
                              </span>
                            )}
                          </div>

                          <h4 className="font-serif text-xl font-bold text-foreground mb-1.5">
                            {day.title}
                          </h4>
                          <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                            {day.description}
                          </p>
                          {isModelA && (idx === 0 || dailyPlan[idx - 1].city !== day.city) &&
                            bookedHotels.filter((hotel) => hotel.stopIndex === stopIndexForDay(dailyPlan, idx)).map((hotel) =>
                              <p key={hotel.id} className="mb-2 rounded-xl bg-[#b6fce1]/50 px-3 py-2 text-xs font-semibold text-[#0d2b2a]">Hotel added: {hotel.title} ({hotel.tier})</p>)}

                          {/* Linked Places inside this City */}
                          {day.places && day.places.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-border/50">
                              <span className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground block mb-1.5">
                                Included Highlights in {day.city}:
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {day.places.map((place) => (
                                  <div key={place.id} className="flex items-start gap-1.5 text-xs text-foreground bg-muted/40 p-2 rounded-xl">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                                    <div>
                                      <span className="font-semibold block leading-tight">{place.name}</span>
                                      <span className="text-[10px] text-muted-foreground">{place.category} • {place.durationHours}h</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Card Reordering Footer */}
                        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
                          <span className="text-[11px] text-muted-foreground">
                            {day.transparencyReason}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveDay(idx, 'up')}
                              disabled={idx <= 1 || idx === dailyPlan.length - 1}
                              className="p-1 rounded-md hover:bg-muted text-foreground disabled:opacity-30"
                              title="Move day earlier"
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              onClick={() => moveDay(idx, 'down')}
                              disabled={idx === 0 || idx >= dailyPlan.length - 2}
                              className="p-1 rounded-md hover:bg-muted text-foreground disabled:opacity-30"
                              title="Move day later"
                            >
                              ▼
                            </button>
                          </div>
                        </div>

                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Final action */}
              {isModelA && <section className="mx-auto mt-8 max-w-5xl rounded-3xl border border-[#0d2b2a]/15 bg-white p-5 sm:p-6">
                <h3 className="font-serif text-xl font-bold text-[#0d2b2a]">Booked Hotels</h3>
                {bookedHotels.length === 0 ? <p className="mt-2 text-sm text-[#46636c]">No hotels added yet. Choose Book Hotels to add a stay to your route.</p> :
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">{bookedHotels.map((hotel) =>
                    <div key={hotel.id} className="flex items-center justify-between gap-3 rounded-2xl border border-[#0d2b2a]/15 p-4">
                      <div><p className="text-sm font-bold text-[#0d2b2a]">{hotel.title}</p>
                        <p className="text-xs text-[#46636c]">Stop {hotel.stopIndex + 1}: {hotel.city} · {hotel.tier} · From ${hotel.basePriceUsd ?? "—"} / night</p></div>
                      <button type="button" onClick={() => setBookedHotels((current) => current.filter((item) => item.id !== hotel.id))}
                        className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50">Cancel</button>
                    </div>)}</div>}
              </section>}
              <div className="mt-12 bg-white p-5 sm:p-6 rounded-3xl border-2 border-[#123a4a]/20 shadow-xl flex flex-col md:flex-row items-center justify-between gap-5 max-w-5xl mx-auto">
                <div className="text-center md:text-left">
                  <span className="text-xs font-extrabold uppercase tracking-widest text-amber-700 block">
                    {isModelA ? 'Your finished plan' : 'Next Phase of Your Booking'}
                  </span>
                  <h3 className="font-serif text-2xl font-bold text-foreground">
                    {isModelA ? 'Send your itinerary inquiry' : 'Customize Hotels, Dining & Adventures'}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {isModelA ? 'Share your route directly with a travel agency.' : 'Select your stays and reserved tables for every stop on your schedule.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 w-full md:w-auto">
                  {/* Download PDF button */}
                  <button
                    type="button"
                    disabled={pdfLoading || !generatedPlan}
                    onClick={() => {
                      if (!generatedPlan) return;
                      setPdfLoading(true); setPdfError(null);
                      void downloadItineraryPdf(generatedPlan).catch((cause: unknown) =>
                        setPdfError(cause instanceof Error ? cause.message : "Could not download the itinerary PDF."))
                        .finally(() => setPdfLoading(false));
                    }}
                    className="px-5 py-3 rounded-full border border-border text-xs font-bold hover:bg-muted transition-colors flex items-center gap-1.5"
                  >
                    <Download className="w-4 h-4 text-foreground" />
                    <span>{pdfLoading ? "Preparing PDF..." : "Download Plan"}</span>
                  </button>

                  {isModelA && <ModelAHotelModal stops={orderedStops(dailyPlan)} bookedHotels={bookedHotels}
                    onAdd={(hotel) => setBookedHotels((current) => [...current, hotel])} />}

                  {/* Edit Plan button */}
                  <button
                    type="button"
                    onClick={() => setWizardStep(1)}
                    className="px-5 py-3 rounded-full border border-border text-xs font-bold hover:bg-muted transition-colors flex items-center gap-1.5"
                  >
                    <Sliders className="w-4 h-4 text-foreground" />
                    <span>Edit Plan</span>
                  </button>

                  {isModelA ? <BookingInquiryForm
                    label="Inquiry"
                    showContactPreference
                    agencyId={requestedAgencyId || undefined}
                    initialArrivalDate={preferences.startDate}
                    initialDepartureDate={departureDate}
                    initialFullName={preferences.user.name || user?.fullName || undefined}
                    initialEmail={preferences.user.email || user?.email || undefined}
                    initialPhone={preferences.user.phone || undefined}
                    initialTravelExperience={preferences.tier}
                    arrivalDay={preferences}
                    departureDay={preferences}
                    generatedPlan={generatedPlan ?? undefined}
                    notes={`Travelers: ${preferences.adults} adults, ${preferences.children} children. Child ages: ${preferences.childrenAges.filter((age): age is number => age !== null).join(', ') || 'none'}. ${preferences.specialRequirements}`}
                    planDetails={{
                      interests: planningPreferences.interests,
                      activities: [...new Set(dailyPlan.flatMap((day) => day.suggestedActivities))].slice(0, 30),
                      cities: [...new Set(dailyPlan.map((day) => day.city))],
                      days: dailyPlan.map((day) => ({ dayNumber: day.dayNumber, date: day.date, city: day.city,
                        morning: day.description, afternoon: day.suggestedActivities.join(', ') || 'Flexible activities', evening: day.title })),
                    }}
                    className="rounded-full bg-[#0c0f12] px-8 py-4 text-sm font-extrabold text-[#f6ff52] shadow-lg hover:bg-black" /> : <button
                    type="button"
                    onClick={() => void proceedToAddOns()}
                    className="relative group overflow-hidden px-8 py-4 rounded-full bg-gradient-to-r from-[#0c0f12] via-[#1c242b] to-[#0c0f12] text-[#f6ff52] font-extrabold text-sm tracking-wide shadow-[0_0_25px_rgba(246,255,82,0.65)] hover:shadow-[0_0_40px_rgba(246,255,82,0.9)] hover:scale-105 active:scale-95 transition-all duration-300 border border-[#f6ff52]/50 flex items-center gap-2.5 animate-pulse"
                  >
                    {/* Shimmer effect */}
                    <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out" />

                    <Sparkles className="w-4 h-4 text-[#f6ff52] animate-spin" />
                    <span className="relative z-10">Move to Add-ons & Bookings</span>
                    <ArrowRight className="w-4 h-4 text-[#f6ff52] group-hover:translate-x-1 transition-transform relative z-10" />
                  </button>}
                </div>
              </div>
              {(pdfError || planSaveError) && <div role="alert" className="mx-auto mt-3 max-w-5xl rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {pdfError && <p>{pdfError}</p>}
                {planSaveError && <p>{planSaveError} <button type="button" onClick={() => setSaveRetry((count) => count + 1)} className="font-bold underline">Retry save</button></p>}
              </div>}

            </div>
          )}

        </main>
      )}

      {/* ========================================================================= */}
      {/* ===================== PHASE 2: ADD-ONS WORKSPACE ======================= */}
      {/* ========================================================================= */}
      {!isModelA && phase === 2 && (
        <div className="pt-2">

          {/* TOP 1/4 SCREEN HEIGHT: STICKY HORIZONTAL CART RAIL & SCHEDULE TRACKER */}
          <section className="sticky top-28 z-20 bg-[#0c0f12] text-white border-b border-white/10 shadow-2xl px-4 sm:px-8 py-4">
            <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">

              {/* Left: Cart Info & Day Tracker */}
              <div className="flex-1 w-full md:w-auto overflow-hidden">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#f6ff52]" />
                    <span className="text-xs font-extrabold uppercase tracking-widest text-[#f6ff52]">
                      Your Trip Add-ons Cart ({cartItems.length} Bookings)
                    </span>
                  </div>
                  <span className="text-xs text-white/60">
                    Scroll sideways to review bookings →
                  </span>
                </div>

                {/* Horizontal Scrolling Items Rail */}
                <div className="flex gap-3 overflow-x-auto pb-1.5 custom-scrollbar">
                  {cartItems.length === 0 ? (
                    <div className="text-xs text-white/50 italic py-2 px-4 border border-white/10 rounded-xl bg-white/5 whitespace-nowrap">
                      No add-on bookings yet. Browse the schedule below to add hotels, restaurants, clubs, and adventures.
                    </div>
                  ) : (
                    cartItems.map((item) => (
                      <div
                        key={item.id}
                        className="bg-white/10 border border-white/15 px-3.5 py-2 rounded-xl flex items-center gap-3 shrink-0 relative group hover:bg-white/15 transition-colors"
                      >
                        <div className="w-7 h-7 rounded-lg overflow-hidden shrink-0">
                          <img src={item.image} alt={item.title} onError={handleImageError} className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold text-[#f6ff52] uppercase block leading-none">
                            Day {item.dayNumber} • {item.category}
                          </span>
                          <span className="text-xs font-bold text-white truncate max-w-[140px] block">
                            {item.title}
                          </span>
                          <span className="text-[10px] text-white/70">
                            ${item.price} • {item.date}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveCartItem(item.id)}
                          className="text-white/40 hover:text-red-400 ml-1 transition-colors"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Right: Running Total & Proceed to Checkout */}
              <div className="flex items-center gap-4 shrink-0 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-white/10 pt-3 md:pt-0">
                <div className="text-left md:text-right">
                  <span className="text-[10px] uppercase tracking-wider text-white/60 block">Add-ons Subtotal</span>
                  <span className="text-2xl font-serif font-bold text-[#f6ff52]">
                    ${cartTotal}
                  </span>
                </div>
                <button
                  type="button"
                  disabled={!DEMO_CHECKOUT_ENABLED}
                  onClick={() => setPhase(3)}
                  className="bg-[#f6ff52] text-[#0c0f12] hover:bg-white px-7 py-3 rounded-full font-extrabold text-xs tracking-wider uppercase transition-all shadow-md flex items-center gap-2 disabled:opacity-50"
                >
                  <span>{DEMO_CHECKOUT_ENABLED ? "Proceed to Demo Checkout" : "Online payments unavailable"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

            </div>
          </section>

          {/* BOTTOM 3/4 SCREEN HEIGHT: DAY SELECTOR & CATEGORY BOOKING ENGINE */}
          <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

            {/* Header & Back Link */}
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <button
                  type="button"
                  onClick={() => setPhase(1)}
                  className="text-xs font-bold text-amber-700 hover:underline flex items-center gap-1 mb-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Full Itinerary
                </button>
                <h2 className="font-serif text-3xl font-bold text-[#0c0f12]">
                  Select Date & Book Services
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Choose a travel day to view the hotels, dining, nightlife, and activities listed for that stop.
                </p>
              </div>

              {/* Day Schedule Progress Checklist */}
              <div className="flex flex-col items-end gap-2">
                <div className="text-xs font-semibold text-muted-foreground bg-white px-4 py-2 rounded-2xl border border-border">
                  <span>Progress: </span>
                  <span className="font-bold text-foreground">
                    {cartItems.filter(i => i.category === 'Hotel').length} / {dailyPlan.length} Stays Booked
                  </span>
                </div>
                <div className="flex items-center justify-end gap-3">
                  {draftToast && <div role="status" className="max-w-xs rounded-xl bg-[#0d2b2a] px-4 py-2 text-center text-xs font-bold text-white shadow-lg">Your draft was saved in History and Graph.</div>}
                  <button type="button" onClick={() => { setAdvanceAfterSave(false); setDraftFormOpen(true); }}
                    className="rounded-full bg-[#f6ff52] px-5 py-2 text-xs font-extrabold text-[#0c0f12]">Save as Draft</button>
                </div>
              </div>
            </div>

            {/* Travel Schedule Day Selector Tabs */}
            <div className="flex gap-2.5 overflow-x-auto pb-4 mb-8 custom-scrollbar">
              {dailyPlan.map((day) => {
                const isSelected = selectedDayNumber === day.dayNumber;
                const hasHotel = cartItems.some(i => i.dayNumber === day.dayNumber && i.category === 'Hotel');
                const hasActivity = cartItems.some(i => i.dayNumber === day.dayNumber && i.category !== 'Hotel');

                return (
                  <button
                    key={day.dayNumber}
                    type="button"
                    onClick={() => setSelectedDayNumber(day.dayNumber)}
                    className={`px-5 py-3 rounded-2xl border text-left shrink-0 transition-all ${
                      isSelected
                        ? "bg-[#0c0f12] text-[#f6ff52] border-[#0c0f12] shadow-md"
                        : "bg-white text-foreground border-border hover:bg-muted"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <span className="text-xs font-extrabold uppercase">Day {day.dayNumber}</span>
                      <div className="flex gap-1">
                        {hasHotel && <span className="w-2 h-2 rounded-full bg-emerald-400" title="Hotel booked" />}
                        {hasActivity && <span className="w-2 h-2 rounded-full bg-amber-400" title="Activity booked" />}
                      </div>
                    </div>
                    <span className="font-bold text-sm block truncate">{day.city}</span>
                    <span className={`text-[10px] ${isSelected ? "text-white/70" : "text-muted-foreground"}`}>
                      {day.date}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Category Filter Tabs (The 7 Categories) */}
            <div className="flex flex-wrap gap-2 mb-8">
              {[
                { id: "Hotel" as CategoryType, label: "Hotels & Stays", icon: Hotel },
                { id: "Restaurant" as CategoryType, label: "Restaurants (Food)", icon: Utensils },
                { id: "NightClub" as CategoryType, label: "Night Clubs", icon: Star },
                { id: "Pub" as CategoryType, label: "Pubs", icon: Anchor },
                { id: "Adventure" as CategoryType, label: "Adventures", icon: Zap },
                { id: "Show" as CategoryType, label: "Shows", icon: Music },
                { id: "Transport" as CategoryType, label: "Transport & Chauffeurs", icon: Car },
                { id: "Gem and Jewelleries" as CategoryType, label: "Gem and Jewelleries", icon: Sparkles },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all border ${
                    activeCategory === cat.id
                      ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                      : "bg-white border-border text-foreground hover:bg-muted"
                  }`}
                >
                  <cat.icon className="w-4 h-4" />
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>

            {/* Current Day & City Context Banner */}
            <div className="bg-white/80 backdrop-blur rounded-2xl p-4 border border-border mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-3 h-3 rounded-full bg-amber-600 animate-ping" />
                <span className="text-xs font-bold text-foreground">
                  Showing <span className="text-amber-700 font-extrabold">{activeCategory}</span> options in{" "}
                  <span className="font-extrabold underline">{currentActiveDay.city}</span> for Day {currentActiveDay.dayNumber} ({currentActiveDay.date})
                </span>
              </div>
              <span className="text-xs text-muted-foreground">
                {catalogLoading ? "Loading listings…" : catalogIssue ? "Listings unavailable" : `${filteredBusinesses.length} listings available`}
              </span>
            </div>

            {/* Business Cards Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredBusinesses.length === 0 ? (
                <div className="col-span-full py-16 text-center bg-white rounded-3xl border border-dashed border-border/80">
                  <p className="text-sm font-semibold text-muted-foreground">
                    No {activeCategory} options currently listed in {currentActiveDay.city}.
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Try selecting another category or day to discover partnered experiences.
                  </p>
                </div>
              ) : (
                filteredBusinesses.map((b) => (
                  <div
                    key={b.id}
                    className="bg-white rounded-3xl overflow-hidden border border-border shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col group"
                  >
                    <div className="h-48 relative overflow-hidden">
                      <img
                        src={b.image}
                        alt={b.name}
                        onError={handleImageError}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                        {b.category}
                      </div>
                      <div className="absolute top-3 right-3 bg-white/95 backdrop-blur-md text-foreground text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                        <span>{b.rating}</span>
                      </div>
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 text-amber-700 text-[11px] font-bold uppercase tracking-wider mb-1">
                          <MapPin className="w-3 h-3" /> {b.city}
                        </div>
                        <h3 className="font-bold text-lg text-foreground mb-2 group-hover:text-amber-700 transition-colors">
                          {b.name}
                        </h3>
                        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 mb-4">
                          {b.description}
                        </p>

                        <div className="flex flex-wrap gap-1.5 mb-4">
                          {b.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="text-[10px] font-medium bg-muted px-2 py-0.5 rounded-md text-muted-foreground"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="pt-4 border-t border-border flex items-center justify-between">
                        <div>
                          <span className="text-[10px] text-muted-foreground block uppercase">Starting from</span>
                          <span className="text-xl font-serif font-bold text-amber-700">
                            ${b.basePrice}
                            <span className="text-xs font-sans text-muted-foreground font-normal">
                              /{b.pricingUnit}
                            </span>
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setSelectedBusinessForBooking(b)}
                          className="bg-[#0c0f12] text-[#f6ff52] hover:bg-black px-5 py-2.5 rounded-xl font-bold text-xs tracking-wider uppercase transition-colors shadow-sm"
                        >
                          Select
                        </button>
                      </div>

                    </div>
                  </div>
                ))
              )}
            </div>

          </main>

        </div>
      )}

      {/* ========================================================================= */}
      {/* ===================== PHASE 3: CHECKOUT & PAYMENT ====================== */}
      {/* ========================================================================= */}
      {!isModelA && DEMO_CHECKOUT_ENABLED && phase === 3 && (
        <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">

          {!paymentSuccess ? (
            <div className="grid md:grid-cols-12 gap-8 items-start">

              {/* Left Column: Traveler Details & Payment Form */}
              <div className="md:col-span-7 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-[#123a4a]/15">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-amber-700 block mb-1">
                  Phase 3 • Final Step
                </span>
                <h1 className="font-serif text-3xl font-bold text-[#0c0f12] mb-2">
                  Complete Your Island Booking
                </h1>
                <p className="text-xs text-muted-foreground mb-6">
                  Review your traveler details and confirm your reservation with full voucher generation.
                </p>

                <form onSubmit={handleCompletePayment} className="space-y-5">
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Lead Traveler Information
                    </h4>
                    <div>
                      <label className="text-[11px] font-semibold text-foreground block mb-1">Full Name</label>
                      <input
                        required
                        type="text"
                        placeholder="John Doe"
                        className="w-full p-3 rounded-xl bg-background border border-border text-xs text-foreground outline-none focus:border-amber-500"
                        value={preferences.user.name}
                        onChange={(e) => updatePreference('user', { ...preferences.user, name: e.target.value })}
                      />
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold text-foreground block mb-1">Email Address</label>
                        <input
                          required
                          type="email"
                          placeholder="john@example.com"
                          className="w-full p-3 rounded-xl bg-background border border-border text-xs text-foreground outline-none focus:border-amber-500"
                          value={preferences.user.email}
                          onChange={(e) => updatePreference('user', { ...preferences.user, email: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold text-foreground block mb-1">Phone Number</label>
                        <input
                          required
                          type="tel"
                          pattern="[+0-9][0-9() .-]{6,39}"
                          title="Enter a valid phone number with at least 7 digits."
                          placeholder="+94 77 000 0000"
                          className="w-full p-3 rounded-xl bg-background border border-border text-xs text-foreground outline-none focus:border-amber-500"
                          value={preferences.user.phone}
                          onChange={(e) => updatePreference('user', { ...preferences.user, phone: e.target.value })}
                        />
                        {validationError && <p role="alert" className="mt-1 text-xs font-semibold text-red-700">{validationError}</p>}
                      </div>
                    </div>
                  </div>

                  {/* Payment Details Simulation */}
                  <div className="pt-4 border-t border-border space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-amber-600" /> Demo Payment
                      </h4>
                      <span className="text-[10px] text-muted-foreground">Test details only</span>
                    </div>

                    <div className="p-4 rounded-2xl bg-muted/50 border border-border space-y-3">
                      <div>
                        <label className="text-[11px] font-semibold text-foreground block mb-1">Card Number (Simulated)</label>
                        <div className="relative">
                          <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <input
                            type="text"
                            defaultValue="4242 •••• •••• 4242"
                            readOnly
                            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-background border border-border text-xs font-medium"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-semibold text-foreground block mb-1">Expiry</label>
                          <input
                            type="text"
                            defaultValue="12/28"
                            readOnly
                            className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-semibold text-foreground block mb-1">CVC</label>
                          <input
                            type="text"
                            defaultValue="888"
                            readOnly
                            className="w-full p-2.5 rounded-xl bg-background border border-border text-xs font-medium"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isProcessingPayment || grandTotal <= 0}
                    className="w-full py-4 rounded-xl bg-[#0c0f12] text-[#f6ff52] hover:bg-black font-extrabold text-sm tracking-wide transition-all shadow-xl flex items-center justify-center gap-2 mt-4"
                  >
                    {isProcessingPayment ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-[#f6ff52]" />
                        <span>Simulating payment…</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4 text-[#f6ff52]" />
                        <span>Simulate ${grandTotal} payment</span>
                      </>
                    )}
                  </button>
                  <p className="text-[10px] text-center text-muted-foreground">
                    {grandTotal > 0 ? "Only selected items are included in this total." : "Add a stay or activity before checkout."}
                  </p>
                </form>
              </div>

              {/* Right Column: Invoice & Booking Summary */}
              <div className="md:col-span-5 bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-[#123a4a]/15 space-y-5">
                <h3 className="font-serif text-xl font-bold text-foreground pb-3 border-b border-border">
                  Order Breakdown
                </h3>

                <div className="space-y-3 text-xs">
                  <p className="text-[11px] text-muted-foreground">Your total reflects the stays and experiences you selected.</p>

                  {/* Add-ons list */}
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex justify-between items-start pt-2 border-t border-border/40">
                      <div>
                        <span className="font-semibold block text-foreground truncate max-w-[200px]">
                          {item.title}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          Day {item.dayNumber} • {item.category} ({item.date})
                        </span>
                      </div>
                      <span className="font-semibold text-amber-700">${item.price}</span>
                    </div>
                  ))}

                  <div className="pt-4 border-t-2 border-border flex justify-between items-center text-base font-bold">
                    <span>Total Amount</span>
                    <span className="font-serif text-2xl text-amber-700">${grandTotal}</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50 text-amber-900 border border-amber-200 text-xs space-y-1">
                  <span className="font-bold block">Before booking</span>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    Confirm availability, support and cancellation terms with the provider.
                  </p>
                </div>
              </div>

            </div>
          ) : (
            /* PAYMENT CONFIRMATION SCREEN */
            <div className="bg-white rounded-3xl p-8 sm:p-12 shadow-sm border border-[#123a4a]/15 text-center max-w-2xl mx-auto space-y-6 animate-in zoom-in-95 duration-500">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>

              <div>
                <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest block mb-1">
                  Demo Complete
                </span>
                <h1 className="font-serif text-3xl sm:text-4xl font-bold text-foreground">
                  Demo checkout complete
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-2">
                  Test reference <span className="font-bold text-foreground">{bookingRefCode}</span>
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-muted/60 border border-border text-left text-xs space-y-2">
                <div className="flex justify-between font-bold text-foreground">
                  <span>Itinerary Length:</span>
                  <span>{dailyPlan.length} Days</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Start Date:</span>
                  <span>{preferences.startDate}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Add-ons selected:</span>
                  <span>{cartItems.length} Bookings</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Simulated total:</span>
                  <span className="font-bold text-foreground">${grandTotal}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <button
                  type="button"
                  onClick={() => alert(`Downloading full travel voucher packet for ${bookingRefCode}...`)}
                  className="bg-[#0c0f12] text-[#f6ff52] hover:bg-black px-7 py-3.5 rounded-full font-bold text-xs tracking-wider uppercase transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Voucher Packet (PDF)</span>
                </button>
                <Link
                  href="/bookings"
                  className="px-7 py-3.5 rounded-full border border-border text-xs font-bold hover:bg-muted transition-colors flex items-center justify-center gap-2"
                >
                  <span>View in My Trips</span>
                </Link>
              </div>
            </div>
          )}

        </main>
      )}

      {/* ========================================================================= */}
      {/* ===================== CATEGORY BOOKING MODAL ============================ */}
      {/* ========================================================================= */}
      {!isModelA && selectedBusinessForBooking && (
        <CategoryBookingModal
          business={selectedBusinessForBooking}
          defaultDate={currentActiveDay.date}
          defaultDayNumber={currentActiveDay.dayNumber}
          onClose={() => setSelectedBusinessForBooking(null)}
          onAddToCart={handleAddCartItem}
        />
      )}

    </div>
  );
}

function PlanningModelRouter() {
  const searchParams = useSearchParams();
  return <TripStudioPlanningPipelineContent model={searchParams.get("model") === "A" ? "A" : "B"} />;
}

export default function TripStudioPlanningPipeline() {
  return (
    <Suspense fallback={
      <main className="min-h-screen bg-[#d8e3e2] p-12 text-center text-[#0c0f12]">
        <h1 className="font-editorial text-3xl font-bold">Plan your Sri Lanka itinerary</h1>
        <p className="mt-3 text-sm">Build a route around your travel dates, group size and interests.</p>
        <p role="status" className="mt-3 text-sm font-bold">Loading Trip Studio Planner…</p>
      </main>
    }>
      <PlanningModelRouter />
    </Suspense>
  );
}
