"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DEFAULT_ARRIVAL_DAY, readArrivalDayChoice, saveArrivalDayChoice, type ArrivalDayChoice } from "@/lib/arrivalDay";
import { DEFAULT_DEPARTURE_DAY, readDepartureDayChoice, saveDepartureDayChoice, type DepartureDayChoice } from "@/lib/departureDay";
import { ArrivalDaySelector } from "@/components/ArrivalDaySelector";
import { DepartureDaySelector } from "@/components/DepartureDaySelector";
import { sightseeingWindowHours } from "@/lib/departureDay";
import { todayLocalYYYYMMDD, tripDays } from "@/lib/tripDates";
import { useLocalToday } from "@/lib/useLocalToday";
import type { GeneratedPlanPayload } from "@/lib/generatedItinerary";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const TIERS = [
  { value: "Budget", description: "Value-focused stays, shared or standard transfers, and essential local experiences." },
  { value: "Medium", description: "Comfortable 3–4 star hotels, a private driver-guide, and curated excursions." },
  { value: "Luxury", description: "5-star boutique resorts, a private luxury vehicle, and bespoke VIP arrangements." },
] as const;
type TravelExperience = typeof TIERS[number]["value"];

export interface InquiryPlanDetails {
  interests: string[];
  activities: string[];
  cities: string[];
  days: { dayNumber: number; date: string; city: string; morning: string; afternoon: string; evening: string }[];
}

interface Props {
  label: string;
  className?: string;
  inline?: boolean;
  agencyId?: string;
  agencyName?: string;
  tripId?: string;
  notes?: string;
  planDetails?: InquiryPlanDetails;
  generatedPlan?: GeneratedPlanPayload;
  arrivalDay?: ArrivalDayChoice;
  departureDay?: DepartureDayChoice;
  initialArrivalDate?: string;
  initialDepartureDate?: string;
  initialFullName?: string;
  initialEmail?: string;
  initialPhone?: string;
  initialTravelExperience?: TravelExperience;
  finalCity?: string;
  showContactPreference?: boolean;
}

const inputClass = "mt-1.5 w-full rounded-xl border border-[#0d2b2a]/20 bg-white px-3.5 py-2.5 text-sm text-[#0d2b2a] outline-none focus:border-[#0d2b2a] focus:ring-2 focus:ring-[#b6fce1]";

export function BookingInquiryForm({ label, className, inline = false, agencyId, agencyName, tripId, notes,
  planDetails, generatedPlan, arrivalDay, departureDay, initialArrivalDate, initialDepartureDate, initialFullName, initialEmail, initialPhone, initialTravelExperience, finalCity, showContactPreference = false }: Props) {
  const { user } = useAuth();
  const todayLocalDate = useLocalToday();
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [arrivalDate, setArrivalDate] = useState<string | null>(null);
  const [departureDate, setDepartureDate] = useState<string | null>(null);
  const [travelExperience, setTravelExperience] = useState<TravelExperience | "">(
    initialTravelExperience ?? (showContactPreference ? "Medium" : ""),
  );
  const [preferredContactChannel, setPreferredContactChannel] = useState<"whatsapp" | "email" | "social_media">("whatsapp");
  const [socialMediaPlatform, setSocialMediaPlatform] = useState<"Instagram" | "LinkedIn" | "Facebook" | "">("");
  const [socialMediaHandle, setSocialMediaHandle] = useState("");
  const [additionalNotes, setAdditionalNotes] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationId, setConfirmationId] = useState<string | null>(null);
  const [deliveryConfirmed, setDeliveryConfirmed] = useState(false);
  const [ownArrivalDay, setOwnArrivalDay] = useState<ArrivalDayChoice>(DEFAULT_ARRIVAL_DAY);
  const [ownDepartureDay, setOwnDepartureDay] = useState<DepartureDayChoice>(DEFAULT_DEPARTURE_DAY);
  useEffect(() => { void Promise.resolve().then(() => {
    setOwnArrivalDay(readArrivalDayChoice()); setOwnDepartureDay(readDepartureDayChoice());
  }); }, []);
  const selectedArrivalDay = arrivalDay ?? ownArrivalDay;
  const selectedDepartureDay = departureDay ?? ownDepartureDay;

  const nameValue = fullName ?? user?.fullName ?? initialFullName ?? "";
  const emailValue = email ?? user?.email ?? initialEmail ?? "";
  const phoneValue = phone ?? initialPhone ?? "";
  const arrivalValue = arrivalDate ?? initialArrivalDate ?? "";
  const departureValue = departureDate ?? initialDepartureDate ?? "";
  const notesValue = additionalNotes ?? (showContactPreference ? "" : notes ?? "");
  const description = agencyName ? `Send your preferences to ${agencyName}.` :
    agencyId ? "Send your preferences to the travel agency you selected." :
      "Tell us what you need and our agency desk will review your request.";

  function changeOpen(next: boolean) {
    setOpen(next);
    if (next) setConfirmationId(null);
    else setError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (showContactPreference && preferredContactChannel === "whatsapp" && (nameValue.trim().length < 2 || phoneValue.trim().length < 5)) {
      setError("Enter your name and WhatsApp phone number."); return;
    }
    if (showContactPreference && preferredContactChannel === "email" && (nameValue.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue))) {
      setError("Enter your name and a valid email address."); return;
    }
    if (!showContactPreference && !travelExperience) { setError("Choose a travel experience."); return; }
    if (!arrivalValue || arrivalValue < todayLocalYYYYMMDD()) { setError("Choose an arrival date today or later."); return; }
    if (!departureValue || departureValue < arrivalValue) { setError("Choose a departure date on or after arrival."); return; }
    if (showContactPreference && preferredContactChannel === "social_media" &&
      (nameValue.trim().length < 2 || !socialMediaPlatform || !socialMediaHandle.trim())) {
      setError("Enter your name, choose a social media platform, and provide your username or profile link."); return;
    }
    const totalDays = tripDays(arrivalValue, departureValue);
    if (!totalDays || totalDays > 31) { setError("Choose valid arrival and departure dates for up to 31 days."); return; }
    if (planDetails && (planDetails.days.length !== totalDays || planDetails.days[0]?.date !== arrivalValue ||
      planDetails.days.at(-1)?.date !== departureValue)) {
      setError("Update your trip dates in the planner to regenerate this itinerary before sending it."); return;
    }
    if (selectedArrivalDay.arrivalDayPreference === "visit" && !selectedArrivalDay.arrivalColomboActivities.length) {
      setError("Choose at least one Colombo attraction for arrival day."); return;
    }
    if (selectedDepartureDay.departureDayPreference === "visit" && (!selectedDepartureDay.departureTime || !selectedDepartureDay.departureActivities.length ||
      selectedDepartureDay.departureActivities.length * 1.25 > sightseeingWindowHours(selectedDepartureDay.departureTime,
        finalCity ?? planDetails?.days.at(-1)?.city ?? "Colombo"))) {
      setError("Choose departure activities that fit before your airport transfer."); return;
    }
    setSending(true);
    try {
      const response = await fetch(`${API_BASE}/api/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agencyId, tripId,
          fullName: nameValue.trim(),
          arrivalDate: arrivalValue, departureDate: departureValue,
          phone: showContactPreference && preferredContactChannel !== "whatsapp" ? null : phoneValue.trim(),
          email: showContactPreference && preferredContactChannel !== "email" ? null : emailValue.trim(),
          travelExperience, preferredContactChannel,
          socialMediaPlatform: preferredContactChannel === "social_media" ? socialMediaPlatform : null,
          socialMediaHandle: preferredContactChannel === "social_media" ? socialMediaHandle.trim() : null,
          notes: [showContactPreference ? notes : null, notesValue].filter(Boolean).join("\n\n") || undefined,
          planDetails, generatedPlan, finalCity, ...selectedArrivalDay, ...selectedDepartureDay }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "We could not send your inquiry. Please try again.");
      setDeliveryConfirmed(body.operationsEmailSent === true || (Boolean(agencyId) && body.agencyEmailSent === true));
      setConfirmationId(body.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The inquiry service is unavailable. Please try again.");
    } finally {
      setSending(false);
    }
  }

  const confirmation = (
    <div role="status" className="px-5 py-7 sm:px-7">
      <CheckCircle2 aria-hidden="true" className="size-10 text-[#0d7a59]" />
      <h3 className="font-editorial mt-3 text-2xl font-bold text-[#0d2b2a]">{deliveryConfirmed ? "Successfully submitted" : "Request saved; email delivery not confirmed"}</h3>
      <p className="mt-2 text-sm text-[#46636c]">{deliveryConfirmed ? "The email service accepted your request. We will contact you soon. This is not a confirmed booking." : "Your request was saved, but email delivery was not confirmed. Contact support with this reference before sending another request."} Reference: {confirmationId}</p>
      {!deliveryConfirmed && <a href="/contact" className="mt-4 inline-block text-sm font-semibold underline">Contact support</a>}
      {inline ? <button type="button" onClick={() => { setConfirmationId(null); setTravelExperience(""); }}
        className="mt-5 rounded-full bg-[#0d2b2a] px-5 py-2.5 text-sm font-bold text-white">Send another inquiry</button>
        : <DialogClose className="mt-5 rounded-full bg-[#0d2b2a] px-5 py-2.5 text-sm font-bold text-white">Done</DialogClose>}
    </div>
  );
  const form = (
    <form onSubmit={submit} className="space-y-5 px-5 py-6 sm:px-7">
      {!showContactPreference && <><div className="grid gap-4 sm:grid-cols-2">
        <label className="text-xs font-bold text-[#0d2b2a]">Full name
          <input className={inputClass} autoComplete="name" value={nameValue} onChange={(event) => setFullName(event.target.value)} required minLength={2} maxLength={120} />
        </label>
        <label className="text-xs font-bold text-[#0d2b2a]">Email address
          <input className={inputClass} type="email" autoComplete="email" value={emailValue} onChange={(event) => setEmail(event.target.value)} required />
        </label>
        <label className="text-xs font-bold text-[#0d2b2a]">Phone number
          <input className={inputClass} type="tel" autoComplete="tel" value={phoneValue} onChange={(event) => setPhone(event.target.value)} required minLength={5} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs font-bold text-[#0d2b2a]">Arrival date
            <input className={inputClass} type="date" value={arrivalValue} onChange={(event) => {
              setArrivalDate(event.target.value);
              if (departureValue && departureValue < event.target.value) setDepartureDate("");
            }} min={todayLocalDate} required />
          </label>
          <label className="text-xs font-bold text-[#0d2b2a]">Departure date
            <input className={inputClass} type="date" min={arrivalValue || todayLocalDate} value={departureValue} onChange={(event) => setDepartureDate(event.target.value)} required />
          </label>
        </div>
      </div>
      {!arrivalDay && <ArrivalDaySelector value={selectedArrivalDay} onChange={(choice) => {
        setOwnArrivalDay(choice); saveArrivalDayChoice(choice);
      }} />}
      {!departureDay && <DepartureDaySelector value={selectedDepartureDay} finalCity={finalCity ?? "Colombo"} onChange={(choice) => {
        setOwnDepartureDay(choice); saveDepartureDayChoice(choice);
      }} />}
      <fieldset>
        <legend className="text-sm font-bold text-[#0d2b2a]">Type of travel experience required</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {TIERS.map((tier) => (
            <label key={tier.value} className={`cursor-pointer rounded-xl border p-3 text-[#0d2b2a] ${travelExperience === tier.value ? "border-[#0d2b2a] bg-[#b6fce1]" : "border-[#0d2b2a]/20 bg-white hover:border-[#0d2b2a]/50"}`}>
              <input type="radio" name="travelExperience" value={tier.value} checked={travelExperience === tier.value} onChange={() => setTravelExperience(tier.value)} required className="mr-2 accent-[#0d2b2a]" />
              <span className="text-sm font-extrabold">{tier.value}</span>
              <span className="mt-1 block text-xs leading-relaxed text-[#46636c]">{tier.description}</span>
            </label>
          ))}
        </div>
      </fieldset></>}
      {showContactPreference && <fieldset>
        <legend className="text-sm font-bold text-[#0d2b2a]">How do we reach you:</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {([ ["whatsapp", "WhatsApp (Recommended)"], ["email", "Email"], ["social_media", "Social Media (Instagram, LinkedIn, Facebook)"] ] as const).map(([value, label]) =>
            <label key={value} className={`cursor-pointer rounded-xl border p-3 text-sm ${preferredContactChannel === value ? "border-[#0d2b2a] bg-[#b6fce1]" : "border-[#0d2b2a]/20 bg-white"}`}>
              <input type="radio" name="preferredContactChannel" value={value} checked={preferredContactChannel === value} onChange={() => setPreferredContactChannel(value)} className="mr-2 accent-[#0d2b2a]" />{label}
            </label>)}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-bold text-[#0d2b2a]">Full name
            <input className={inputClass} autoComplete="name" value={nameValue} onChange={(event) => setFullName(event.target.value)} required minLength={2} maxLength={120} />
          </label>
          {preferredContactChannel === "whatsapp" && <label className="text-xs font-bold text-[#0d2b2a]">WhatsApp phone number
            <input className={inputClass} type="tel" autoComplete="tel" value={phoneValue} onChange={(event) => setPhone(event.target.value)} required minLength={5} maxLength={40} />
          </label>}
          {preferredContactChannel === "email" && <label className="text-xs font-bold text-[#0d2b2a]">Email address
            <input className={inputClass} type="email" autoComplete="email" value={emailValue} onChange={(event) => setEmail(event.target.value)} required />
          </label>}
        </div>
        {preferredContactChannel === "social_media" && <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-bold text-[#0d2b2a]">Social Media Type
            <select className={inputClass} value={socialMediaPlatform} onChange={(event) => setSocialMediaPlatform(event.target.value as typeof socialMediaPlatform)} required>
              <option value="">Choose a platform</option>
              <option value="Instagram">Instagram</option><option value="LinkedIn">LinkedIn</option><option value="Facebook">Facebook</option>
            </select>
          </label>
          <label className="text-xs font-bold text-[#0d2b2a]">Username or Profile Link
            <input className={inputClass} value={socialMediaHandle} onChange={(event) => setSocialMediaHandle(event.target.value)} placeholder="@username or https://..." maxLength={320} required />
          </label>
        </div>}
      </fieldset>}
      {showContactPreference && (!initialArrivalDate || !initialDepartureDate) && <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-xs font-bold text-[#0d2b2a]">Arrival date
          <input className={inputClass} type="date" min={todayLocalDate} value={arrivalValue} onChange={(event) => {
            setArrivalDate(event.target.value);
            if (departureValue && departureValue < event.target.value) setDepartureDate("");
          }} required />
        </label>
        <label className="text-xs font-bold text-[#0d2b2a]">Departure date
          <input className={inputClass} type="date" min={arrivalValue || todayLocalDate} value={departureValue}
            onChange={(event) => setDepartureDate(event.target.value)} required />
        </label>
      </div>}
      {showContactPreference && <label className="block text-xs font-bold text-[#0d2b2a]">Notes <span className="font-normal">(optional)</span>
        <textarea className={inputClass} rows={3} maxLength={2500} value={notesValue} onChange={(event) => setAdditionalNotes(event.target.value)}
          placeholder="Add any special requests, dietary needs, accessibility notes, or preferences..." />
      </label>}
      {!showContactPreference && planDetails && <p className="rounded-xl bg-[#b6fce1]/50 px-3 py-2 text-xs text-[#0d2b2a]">
        Your {planDetails.days.length}-day itinerary, interests, and route will be included with this inquiry.
      </p>}
      {!showContactPreference && <label className="block text-xs font-bold text-[#0d2b2a]">Trip notes <span className="font-normal">(optional)</span>
        <textarea className={inputClass} rows={2} maxLength={2500} value={notesValue} onChange={(event) => setAdditionalNotes(event.target.value)} placeholder="Places, interests, or package details" />
      </label>}
      {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={sending} className="w-full rounded-full bg-[#0d2b2a] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#16403e] disabled:opacity-50">
        {sending ? "Sending inquiry…" : "Send booking inquiry"}
      </button>
    </form>
  );

  if (inline) return (
    <section className={className ?? "overflow-hidden rounded-3xl border border-[#0d2b2a]/15 bg-[#f7fbf9]"}>
      <div className="bg-[#0d2b2a] px-5 py-5 text-white sm:px-7">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#b6fce1]">Travel agency inquiry</p>
        <h2 className="font-editorial mt-1 text-2xl font-bold">{label}</h2>
        <p className="mt-1 text-sm text-[#d8e3e2]">{description}</p>
      </div>
      {confirmationId ? confirmation : form}
    </section>
  );

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger className={className ?? "rounded-full bg-[#0d2b2a] px-5 py-3 text-sm font-bold text-[#b6fce1] hover:bg-[#16403e]"}>{label}</DialogTrigger>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto border border-[#0d2b2a]/15 bg-[#f7fbf9] p-0 sm:max-w-2xl">
        <DialogHeader className="relative bg-[#0d2b2a] px-5 py-5 text-white sm:px-7">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#b6fce1]">Travel agency inquiry</p>
          <DialogTitle className="font-editorial text-2xl font-bold">Find your Sri Lanka package</DialogTitle>
          <DialogDescription className="text-sm text-[#d8e3e2]">{description}</DialogDescription>
          <DialogClose aria-label="Close inquiry form" className="absolute right-4 top-4 rounded-full p-1.5 text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#b6fce1]"><X aria-hidden="true" className="size-5" /></DialogClose>
        </DialogHeader>
        {confirmationId ? confirmation : form}
      </DialogContent>
    </Dialog>
  );
}
