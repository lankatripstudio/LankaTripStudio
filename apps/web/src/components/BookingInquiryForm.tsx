"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5158";
const TIERS = [
  { value: "Budget", description: "Value-focused stays, shared or standard transfers, and essential local experiences." },
  { value: "Medium", description: "Comfortable 3–4 star hotels, a private driver-guide, and curated excursions." },
  { value: "Luxury", description: "5-star boutique resorts, a private luxury vehicle, and bespoke VIP arrangements." },
] as const;
type TravelExperience = typeof TIERS[number]["value"];

interface Props {
  label: string;
  className?: string;
  agencyId?: string;
  agencyName?: string;
  tripId?: string;
  notes?: string;
  initialArrivalDate?: string;
  initialDepartureDate?: string;
  initialFullName?: string;
  initialEmail?: string;
  initialPhone?: string;
}

const inputClass = "mt-1.5 w-full rounded-xl border border-[#0d2b2a]/20 bg-white px-3.5 py-2.5 text-sm text-[#0d2b2a] outline-none focus:border-[#0d2b2a] focus:ring-2 focus:ring-[#b6fce1]";

export function BookingInquiryForm({ label, className, agencyId, agencyName, tripId, notes,
  initialArrivalDate, initialDepartureDate, initialFullName, initialEmail, initialPhone }: Props) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [arrivalDate, setArrivalDate] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [travelExperience, setTravelExperience] = useState<TravelExperience | "">("");
  const [additionalNotes, setAdditionalNotes] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationId, setConfirmationId] = useState<string | null>(null);

  function changeOpen(next: boolean) {
    setOpen(next);
    if (next) {
      setConfirmationId(null);
      setFullName((current) => current || user?.fullName || initialFullName || "");
      setEmail((current) => current || user?.email || initialEmail || "");
      setPhone((current) => current || initialPhone || "");
      setArrivalDate((current) => current || initialArrivalDate || "");
      setDepartureDate((current) => current || initialDepartureDate || "");
      setAdditionalNotes(notes || "");
    } else {
      setError(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!travelExperience) { setError("Choose a travel experience."); return; }
    if (departureDate < arrivalDate) { setError("Departure must be on or after arrival."); return; }
    setSending(true);
    try {
      const response = await fetch(`${API_BASE}/api/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agencyId, tripId, fullName, arrivalDate, departureDate, phone, email,
          travelExperience, notes: additionalNotes || undefined }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message || "We could not send your inquiry. Please try again.");
      setConfirmationId(body.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The inquiry service is unavailable. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger className={className ?? "rounded-full bg-[#0d2b2a] px-5 py-3 text-sm font-bold text-[#b6fce1] hover:bg-[#16403e]"}>{label}</DialogTrigger>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto border border-[#0d2b2a]/15 bg-[#f7fbf9] p-0 sm:max-w-2xl">
        <DialogHeader className="relative bg-[#0d2b2a] px-5 py-5 text-white sm:px-7">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#b6fce1]">Travel agency inquiry</p>
          <DialogTitle className="font-editorial text-2xl font-bold">Find your Sri Lanka package</DialogTitle>
          <DialogDescription className="text-sm text-[#d8e3e2]">
            {agencyName ? `Send your preferences to ${agencyName}.` : "Tell us what you need and our agency desk will match your request."}
          </DialogDescription>
          <DialogClose aria-label="Close inquiry form" className="absolute right-4 top-4 rounded-full p-1.5 text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#b6fce1]"><X aria-hidden="true" className="size-5" /></DialogClose>
        </DialogHeader>

        {confirmationId ? (
          <div role="status" className="px-5 py-7 sm:px-7">
            <CheckCircle2 aria-hidden="true" className="size-10 text-[#0d7a59]" />
            <h3 className="font-editorial mt-3 text-2xl font-bold text-[#0d2b2a]">Inquiry received</h3>
            <p className="mt-2 text-sm text-[#46636c]">We have saved your {travelExperience} package request. Reference: {confirmationId}</p>
            <DialogClose className="mt-5 rounded-full bg-[#0d2b2a] px-5 py-2.5 text-sm font-bold text-white">Done</DialogClose>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-5 px-5 py-6 sm:px-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold text-[#0d2b2a]">Full name
                <input className={inputClass} autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} required minLength={2} maxLength={120} />
              </label>
              <label className="text-xs font-bold text-[#0d2b2a]">Email address
                <input className={inputClass} type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
              </label>
              <label className="text-xs font-bold text-[#0d2b2a]">Phone number
                <input className={inputClass} type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} required minLength={5} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-bold text-[#0d2b2a]">Arrival date
                  <input className={inputClass} type="date" value={arrivalDate} onChange={(event) => { setArrivalDate(event.target.value); if (departureDate && departureDate < event.target.value) setDepartureDate(""); }} required />
                </label>
                <label className="text-xs font-bold text-[#0d2b2a]">Departure date
                  <input className={inputClass} type="date" min={arrivalDate} value={departureDate} onChange={(event) => setDepartureDate(event.target.value)} required />
                </label>
              </div>
            </div>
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
            </fieldset>
            <label className="block text-xs font-bold text-[#0d2b2a]">Trip notes <span className="font-normal">(optional)</span>
              <textarea className={inputClass} rows={2} maxLength={2500} value={additionalNotes} onChange={(event) => setAdditionalNotes(event.target.value)} placeholder="Places, interests, or package details" />
            </label>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={sending} className="w-full rounded-full bg-[#0d2b2a] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#16403e] disabled:opacity-50">
              {sending ? "Sending inquiry…" : "Send booking inquiry"}
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
