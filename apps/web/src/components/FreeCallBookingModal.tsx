"use client";

import { useEffect, useState, type FormEvent } from "react";
import { todayLocalYYYYMMDD } from "@/lib/tripDates";
import { useLocalToday } from "@/lib/useLocalToday";
import { CalendarDays, CheckCircle2, Clock3, X } from "lucide-react";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";

const API_BASE = process.env.NEXT_PUBLIC_CONSULTATIONS_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

const TIME_ZONE_GROUPS = [
  { label: "Americas", zones: ["America/Los_Angeles", "America/Denver", "America/Chicago", "America/New_York", "America/Toronto", "America/Sao_Paulo"] },
  { label: "Europe", zones: ["Europe/London", "Europe/Dublin", "Europe/Paris", "Europe/Berlin", "Europe/Rome"] },
  { label: "Middle East & Africa", zones: ["Asia/Dubai", "Asia/Riyadh", "Asia/Qatar", "Africa/Johannesburg"] },
  { label: "Asia", zones: ["Asia/Colombo", "Asia/Kolkata", "Asia/Singapore", "Asia/Bangkok", "Asia/Tokyo"] },
  { label: "Australia & Pacific", zones: ["Australia/Perth", "Australia/Adelaide", "Australia/Sydney", "Australia/Melbourne", "Pacific/Auckland"] },
] as const;

interface ConsultationSlot {
  slotStartUtc: string;
  localDate: string;
  localTimeLabel: string;
  colomboTimeLabel: string;
}
interface BookingConfirmation extends ConsultationSlot {
  id: string;
  status: string;
  emailSent: boolean;
}
interface SlotState {
  key: string;
  slots: ConsultationSlot[];
  error: string | null;
}

function detectedTimeZone(): string {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Colombo"; }
  catch { return "Asia/Colombo"; }
}

function colomboToday(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function zoneLabel(zone: string): string { return zone.replaceAll("_", " "); }

const fieldClass = "mt-1.5 w-full rounded-xl border border-[#0d2b2a]/20 bg-white px-3.5 py-2.5 text-sm text-[#0d2b2a] outline-none focus:border-[#0d2b2a] focus:ring-2 focus:ring-[#b6fce1]";

export function FreeCallBookingModal({ label, className }: { label: string; className: string }) {
  const todayLocalDate = useLocalToday();
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [arrivalDate, setArrivalDate] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [timeZone, setTimeZone] = useState("Asia/Colombo");
  const [zoneSearch, setZoneSearch] = useState("");
  const [consultationDate, setConsultationDate] = useState("");
  const [selectedSlotUtc, setSelectedSlotUtc] = useState("");
  const [slotState, setSlotState] = useState<SlotState>({ key: "", slots: [], error: null });
  const [refreshCount, setRefreshCount] = useState(0);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);
  const [today, setToday] = useState("");

  const slotKey = `${consultationDate}|${timeZone}`;
  const slots = slotState.key === slotKey ? slotState.slots : [];
  const slotsLoading = Boolean(consultationDate) && slotState.key !== slotKey;
  const search = zoneSearch.trim().toLowerCase();
  const visibleGroups = TIME_ZONE_GROUPS.map((group) => ({
    ...group,
    zones: group.zones.filter((zone) => zone.toLowerCase().includes(search) || zoneLabel(zone).toLowerCase().includes(search)),
  })).filter((group) => group.zones.length > 0);
  const selectedZoneVisible = visibleGroups.some((group) => group.zones.some((zone) => zone === timeZone));

  useEffect(() => {
    if (!open || !consultationDate || !timeZone || confirmation) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ date: consultationDate, timeZone });
    void fetch(`${API_BASE}/api/consultations/slots?${params}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Available times could not be loaded.");
        return body as ConsultationSlot[];
      })
      .then((available) => setSlotState({ key: slotKey, slots: available, error: null }))
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setSlotState({ key: slotKey, slots: [], error: cause instanceof Error ? cause.message : "Available times could not be loaded." });
      });
    return () => controller.abort();
  }, [open, consultationDate, timeZone, slotKey, refreshCount, confirmation]);

  async function submitBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!selectedSlotUtc) { setError("Choose an available consultation time."); return; }
    if (!arrivalDate || arrivalDate < todayLocalYYYYMMDD()) { setError("Arrival must be today or later."); return; }
    if (!departureDate || departureDate < arrivalDate) { setError("Departure must be on or after arrival."); return; }
    setBooking(true);
    try {
      const response = await fetch(`${API_BASE}/api/consultations/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, phone, arrivalDate, departureDate, timeZone, consultationDate, slotStartUtc: selectedSlotUtc }),
      });
      const body = await response.json();
      if (!response.ok) {
        setError(body.message || "The booking could not be completed. Please try again.");
        if (response.status === 409) {
          setSlotState((previous) => ({ ...previous, slots: previous.slots.filter((slot) => slot.slotStartUtc !== selectedSlotUtc) }));
          setSelectedSlotUtc("");
          setRefreshCount((count) => count + 1);
        }
        return;
      }
      setConfirmation(body as BookingConfirmation);
      setSlotState((previous) => ({ ...previous, slots: previous.slots.filter((slot) => slot.slotStartUtc !== selectedSlotUtc) }));
      setSelectedSlotUtc("");
    } catch {
      setError("The booking service is unavailable right now. Please try again shortly.");
    } finally {
      setBooking(false);
    }
  }

  function changeOpen(nextOpen: boolean) {
    if (nextOpen) {
      if (!today) setTimeZone(detectedTimeZone());
      setToday(colomboToday());
    }
    setOpen(nextOpen);
    if (!nextOpen) {
      setError(null);
      setConfirmation(null);
      setSelectedSlotUtc("");
    }
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger className={className}>{label}</DialogTrigger>
      <DialogContent showCloseButton={false} className="max-h-[90vh] overflow-y-auto border border-[#0d2b2a]/15 bg-[#f7fbf9] p-0 sm:max-w-2xl">
        <DialogHeader className="relative bg-[#0d2b2a] px-5 py-5 text-white sm:px-7">
          <div className="flex items-center gap-2 text-[11px] font-extrabold tracking-[0.15em] text-[#b6fce1] uppercase">
            <CalendarDays aria-hidden="true" className="size-4" /> Free 30-minute call
          </div>
          <DialogTitle className="font-editorial mt-1 text-2xl font-bold">Plan your Sri Lanka trip together</DialogTitle>
          <DialogDescription className="max-w-lg text-sm text-[#d8e3e2]">
            Pick a Sri Lanka team time. We will show it in your time zone before you confirm.
          </DialogDescription>
          <DialogClose aria-label="Close booking form" className="absolute right-4 top-4 rounded-full p-1.5 text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-[#b6fce1]">
            <X aria-hidden="true" className="size-5" />
          </DialogClose>
        </DialogHeader>

        {confirmation ? (
          <div className="px-5 pb-6 pt-3 sm:px-7" role="status">
            <CheckCircle2 aria-hidden="true" className="size-10 text-[#0d7a59]" />
            <h3 className="font-editorial mt-3 text-2xl font-bold text-[#0d2b2a]">Your call is confirmed</h3>
            <p className="mt-2 text-sm text-[#46636c]">{confirmation.localDate} at {confirmation.localTimeLabel} ({zoneLabel(timeZone)})</p>
            <p className="mt-1 text-sm text-[#46636c]">Sri Lanka team: {confirmation.colomboTimeLabel} on {consultationDate}</p>
            <p className="mt-3 text-sm text-[#46636c]">{confirmation.emailSent ? "A confirmation email is on its way." : "Please keep this time for your records."}</p>
            <DialogClose className="mt-5 rounded-full bg-[#0d2b2a] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#16403e]">Done</DialogClose>
          </div>
        ) : (
          <form onSubmit={submitBooking} className="space-y-5 px-5 pb-6 pt-3 sm:px-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-bold text-[#0d2b2a]">Full name
                <input className={fieldClass} value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" required minLength={2} maxLength={120} />
              </label>
              <label className="block text-xs font-bold text-[#0d2b2a]">Email address
                <input className={fieldClass} type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
              </label>
              <label className="block text-xs font-bold text-[#0d2b2a]">Phone number
                <input className={fieldClass} type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" required minLength={5} />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-[#0d2b2a]">Arrival date
                  <input className={fieldClass} type="date" min={todayLocalDate} value={arrivalDate} onChange={(event) => {
                    setArrivalDate(event.target.value);
                    if (departureDate && departureDate < event.target.value) setDepartureDate("");
                  }} required />
                </label>
                <label className="block text-xs font-bold text-[#0d2b2a]">Departure date
                  <input className={fieldClass} type="date" min={arrivalDate || todayLocalDate} value={departureDate} onChange={(event) => setDepartureDate(event.target.value)} required />
                </label>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="consultation-zone-search" className="block text-xs font-bold text-[#0d2b2a]">Preferred time zone</label>
                <input id="consultation-zone-search" type="search" value={zoneSearch} onChange={(event) => setZoneSearch(event.target.value)} placeholder="Search city or region" className={fieldClass} />
                <select aria-label="Preferred time zone" value={timeZone} onChange={(event) => { setTimeZone(event.target.value); setSelectedSlotUtc(""); }} className={fieldClass} required>
                  {!selectedZoneVisible && <optgroup label="Current selection"><option value={timeZone}>{zoneLabel(timeZone)}</option></optgroup>}
                  {visibleGroups.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.zones.map((zone) => <option key={zone} value={zone}>{zoneLabel(zone)}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>
              <label className="block text-xs font-bold text-[#0d2b2a]">Consultation date <span className="font-normal text-[#46636c]">(Sri Lanka time)</span>
                <input className={fieldClass} type="date" min={today} value={consultationDate} onChange={(event) => { setConsultationDate(event.target.value); setSelectedSlotUtc(""); }} required />
              </label>
            </div>

            <div>
              <div className="flex items-center gap-2 text-xs font-bold text-[#0d2b2a]"><Clock3 aria-hidden="true" className="size-4" /> Available 30-minute slots</div>
              <p className="mt-1 text-xs text-[#46636c]">Times are shown in {zoneLabel(timeZone)}. Sri Lanka team hours are 9:00 AM–9:00 PM.</p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3" aria-live="polite">
                {!consultationDate && <p className="col-span-full text-sm text-[#46636c]">Choose a consultation date to see available times.</p>}
                {slotsLoading && <p className="col-span-full text-sm text-[#46636c]">Loading available times…</p>}
                {slotState.key === slotKey && slotState.error && <p className="col-span-full text-sm text-red-700">{slotState.error}</p>}
                {consultationDate && !slotsLoading && !slotState.error && slots.length === 0 && <p className="col-span-full text-sm text-[#46636c]">No times remain on this date. Choose another day.</p>}
                {slots.map((slot) => (
                  <button key={slot.slotStartUtc} type="button" aria-pressed={selectedSlotUtc === slot.slotStartUtc} onClick={() => { setSelectedSlotUtc(slot.slotStartUtc); setError(null); }}
                    className={`rounded-xl border px-3 py-2.5 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d2b2a] ${selectedSlotUtc === slot.slotStartUtc ? "border-[#0d2b2a] bg-[#b6fce1]" : "border-[#0d2b2a]/15 bg-white hover:border-[#0d2b2a]/50"}`}>
                    <span className="block text-sm font-extrabold text-[#0d2b2a]">{slot.localTimeLabel}</span>
                    <span className="block text-[11px] text-[#46636c]">{slot.localDate}</span>
                    <span className="mt-1 block text-[10px] text-[#46636c]">Sri Lanka {slot.colomboTimeLabel}</span>
                  </button>
                ))}
              </div>
            </div>

            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button type="submit" disabled={booking || !selectedSlotUtc} className="w-full rounded-full bg-[#0d2b2a] px-6 py-3 text-sm font-extrabold text-white transition hover:bg-[#16403e] disabled:cursor-not-allowed disabled:opacity-50">
              {booking ? "Confirming…" : "Confirm my free call"}
            </button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
