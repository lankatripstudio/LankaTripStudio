"use client";
import { useState, useRef, type FormEvent } from "react";
import Link from "next/link";
import { useLocalToday } from "@/lib/useLocalToday";

const airports = [
  "Colombo (CMB)",
  "Mattala (HRI)",
  "Jaffna (JAF)",
  "Dubai (DXB)",
  "Abu Dhabi (AUH)",
  "Sharjah (SHJ)",
  "Doha (DOH)",
  "Muscat (MCT)",
  "Kuwait (KWI)",
  "Riyadh (RUH)",
  "Jeddah (JED)",
  "Delhi (DEL)",
  "Mumbai (BOM)",
  "Chennai (MAA)",
  "Bengaluru (BLR)",
  "Hyderabad (HYD)",
  "Kochi (COK)",
  "Trivandrum (TRV)",
  "Tiruchirappalli (TRZ)",
  "Male (MLE)",
  "Singapore (SIN)",
  "Kuala Lumpur (KUL)",
  "Bangkok (BKK)",
  "Hong Kong (HKG)",
  "Guangzhou (CAN)",
  "Shanghai (PVG)",
  "Beijing (PEK)",
  "Tokyo (NRT)",
  "Seoul (ICN)",
  "London (LHR)",
  "Paris (CDG)",
  "Frankfurt (FRA)",
  "Zurich (ZRH)",
  "Rome (FCO)",
  "Milan (MXP)",
  "Moscow (SVO)",
  "Istanbul (IST)",
  "Melbourne (MEL)",
  "Sydney (SYD)",
  "New York (JFK)",
  "Toronto (YYZ)",
];
type Leg = { from: string; to: string; date: string };
type Passenger = { name: string; nationality: string };
export function FlightRequest() {
  const todayLocal = useLocalToday();
  const [step, setStep] = useState(0);
  const [reference, setReference] = useState("");
  const [tripType, setTripType] = useState("Return");
  const [legs, setLegs] = useState<Leg[]>([
    { from: "", to: "Colombo (CMB)", date: "" },
    { from: "Colombo (CMB)", to: "", date: "" },
  ]);
  const [counts, setCounts] = useState({ adults: 1, children: 0, infants: 0 });
  const [cabin, setCabin] = useState("Economy");
  const [flexible, setFlexible] = useState(false);
  const [airline, setAirline] = useState("");
  const [preferences, setPreferences] = useState<string[]>([]);
  const [passengers, setPassengers] = useState<Passenger[]>([]);
  const [contact, setContact] = useState({ name: "", email: "", phone: "" });
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  const total = counts.adults + counts.children + counts.infants;
  const activeLegs =
    tripType === "One way"
      ? legs.slice(0, 1)
      : tripType === "Return"
        ? [
            legs[0],
            { from: legs[0].to, to: legs[0].from, date: legs[1]?.date || "" },
          ]
        : legs;
  function fail(message: string) {
    setError(message);
    requestAnimationFrame(() => errorRef.current?.focus());
  }
  function updateLeg(index: number, key: keyof Leg, value: string) {
    setLegs((previous) =>
      previous.map((leg, i) => (i === index ? { ...leg, [key]: value } : leg)),
    );
  }
  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (step === 0) {
      const today = new Intl.DateTimeFormat("en-CA").format(new Date());
      for (let i = 0; i < activeLegs.length; i++) {
        const leg = activeLegs[i];
        if (!airports.includes(leg.from) || !airports.includes(leg.to))
          return fail(`Leg ${i + 1}: choose a listed airport for both ends.`);
        if (leg.from === leg.to)
          return fail(`Leg ${i + 1}: departure and destination must differ.`);
        if (
          !leg.date ||
          leg.date < today ||
          (i > 0 && leg.date < activeLegs[i - 1].date)
        )
          return fail(
            `Leg ${i + 1}: choose a date today or later, in journey order.`,
          );
      }
      if (
        counts.adults < 1 ||
        counts.infants > counts.adults ||
        total > 9 ||
        Object.values(counts).some((x) => !Number.isInteger(x) || x < 0)
      )
        return fail(
          "Choose at least one adult, no more infants than adults, and no more than 9 passengers.",
        );
      setPassengers((previous) =>
        Array.from(
          { length: total },
          (_, i) => previous[i] || { name: "", nationality: "" },
        ),
      );
    }
    setStep(step + 1);
  }
  return (
    <div className="mt-8 rounded-3xl bg-white p-5 shadow-sm sm:p-9">
      <ol
        aria-label="Request progress"
        className="mb-8 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4"
      >
        {["Search", "Details", "Review", "Confirmation"].map((label, index) => (
          <li
            key={label}
            aria-current={index === step ? "step" : undefined}
            className={`rounded-full px-4 py-2 ${index === step ? "bg-[#123a4a] text-white" : "bg-[#d8e3e2]"}`}
          >
            {index + 1}. {label}
          </li>
        ))}
      </ol>
      <p className="mb-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
        Flight request preview. No live schedules, fares or availability are
        displayed. This preview sends nothing and does not issue a ticket.
      </p>
      {error && (
        <p
          role="alert"
          ref={errorRef}
          tabIndex={-1}
          className="mb-5 rounded-xl border border-red-700 p-4 text-red-800"
        >
          {error}
        </p>
      )}
      <form onSubmit={next}>
        <div hidden={step !== 0}>
          <fieldset>
            <legend className="font-bold">Your journey</legend>
            <div className="my-4 flex flex-wrap gap-6">
              {["Return", "One way", "Multi-city"].map((type) => (
                <label key={type} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="tripType"
                    checked={tripType === type}
                    onChange={() => {
                      setTripType(type);
                      setError("");
                    }}
                  />
                  {type}
                </label>
              ))}
            </div>
          </fieldset>
          <datalist id="airports">
            {airports.map((airport) => (
              <option key={airport} value={airport} />
            ))}
          </datalist>
          {activeLegs.map((leg, index) => (
            <fieldset
              key={index}
              className="mb-5 rounded-xl border border-[#123a4a]/20 p-4"
            >
              <legend className="px-2 font-bold">
                {tripType === "Return" && index === 1
                  ? "Return journey"
                  : `Leg ${index + 1}`}
              </legend>
              <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label>
                  From
                  <input
                    list="airports"
                    value={leg.from}
                    disabled={tripType === "Return" && index === 1}
                    onChange={(e) => updateLeg(index, "from", e.target.value)}
                    className="lts-input"
                    required={step === 0}
                  />
                </label>
                <button
                  type="button"
                  className="lts-button"
                  disabled={tripType === "Return" && index === 1}
                  onClick={() =>
                    setLegs((previous) =>
                      previous.map((item, i) =>
                        i === index
                          ? { ...item, from: item.to, to: item.from }
                          : item,
                      ),
                    )
                  }
                  aria-label={`Swap airports for leg ${index + 1}`}
                >
                  Swap ⇄
                </button>
                <label>
                  To
                  <input
                    list="airports"
                    value={leg.to}
                    disabled={tripType === "Return" && index === 1}
                    onChange={(e) => updateLeg(index, "to", e.target.value)}
                    className="lts-input"
                    required={step === 0}
                  />
                </label>
                <label>
                  Date
                  <input
                    type="date"
                    value={leg.date}
                    onChange={(e) => updateLeg(index, "date", e.target.value)}
                    min={
                      index > 0
                        ? activeLegs[index - 1].date || todayLocal
                        : todayLocal
                    }
                    required={step === 0}
                    className="lts-input"
                  />
                </label>
              </div>
            </fieldset>
          ))}
          {tripType === "Multi-city" && (
            <div className="mb-6 flex gap-4">
              <button
                type="button"
                className="underline"
                disabled={legs.length >= 4}
                onClick={() =>
                  setLegs([
                    ...legs,
                    { from: legs.at(-1)?.to || "", to: "", date: "" },
                  ])
                }
              >
                Add leg (maximum 4)
              </button>
              {legs.length > 2 && (
                <button
                  type="button"
                  className="underline"
                  onClick={() => setLegs(legs.slice(0, -1))}
                >
                  Remove last leg
                </button>
              )}
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(
              [
                ["adults", "Adults (12+)"],
                ["children", "Children (2–11)"],
                ["infants", "Infants (under 2)"],
              ] as const
            ).map(([key, label]) => (
              <label key={key}>
                {label}
                <input
                  type="number"
                  min={key === "adults" ? 1 : 0}
                  max={9}
                  className="lts-input"
                  value={counts[key]}
                  onChange={(e) =>
                    setCounts({ ...counts, [key]: Number(e.target.value) })
                  }
                  required={step === 0}
                />
              </label>
            ))}
            <label>
              Cabin
              <select
                className="lts-input"
                value={cabin}
                onChange={(e) => setCabin(e.target.value)}
              >
                {["Economy", "Premium economy", "Business", "First"].map(
                  (x) => (
                    <option key={x}>{x}</option>
                  ),
                )}
              </select>
            </label>
          </div>
          <label className="my-5 flex items-center gap-3">
            <input
              type="checkbox"
              checked={flexible}
              onChange={(e) => setFlexible(e.target.checked)}
            />
            Flexible by 3 days
          </label>
          <label>
            Preferred airline (optional)
            <input
              className="lts-input"
              value={airline}
              onChange={(e) => setAirline(e.target.value)}
              maxLength={120}
            />
          </label>
          <fieldset className="my-6">
            <legend className="font-bold">Preferences & extras</legend>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {[
                "Direct flights preferred",
                "Extra baggage",
                "Meal preference — discuss options",
                "Special assistance — discuss privately",
                "Airport pickup",
                "Hotel",
                "Package",
              ].map((value) => (
                <label key={value} className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={preferences.includes(value)}
                    onChange={(e) =>
                      setPreferences(
                        e.target.checked
                          ? [...preferences, value]
                          : preferences.filter((x) => x !== value),
                      )
                    }
                  />
                  {value}
                </label>
              ))}
            </div>
          </fieldset>
          <button type="submit" className="lts-button">
            Continue to details
          </button>
          <div className="mt-8 border-t pt-6">
            <h2 className="font-bold">Start with a popular route</h2>
            <p className="my-3 text-sm">
              Shortcuts select airports only; they do not imply direct service.
            </p>
            <div className="flex flex-wrap gap-3">
              {[
                "Dubai (DXB)",
                "London (LHR)",
                "Chennai (MAA)",
                "Singapore (SIN)",
              ].map((from) => (
                <button
                  type="button"
                  key={from}
                  className="rounded-full border px-4 py-2 text-sm"
                  onClick={() => updateLeg(0, "from", from)}
                >
                  {from} → Colombo
                </button>
              ))}
            </div>
          </div>
        </div>
        {step > 0 && step < 3 && (
          <section className="mb-7 rounded-xl bg-[#d8e3e2]/50 p-5">
            <h2 className="font-bold">Trip summary</h2>
            {activeLegs.map((leg, i) => (
              <p key={i} className="mt-2 text-sm">
                {leg.from} → {leg.to} · {leg.date}
              </p>
            ))}
            <p className="my-3 text-sm">
              {counts.adults} adults · {counts.children} children ·{" "}
              {counts.infants} infants · {cabin}
              {flexible ? " · Flexible ±3 days" : ""}
            </p>
            <p className="text-sm">
              Preferred airline: {airline || "No preference"} ·{" "}
              {preferences.join(", ") || "No extras selected"}
            </p>
            <button
              type="button"
              className="mt-3 underline"
              onClick={() => {
                setStep(0);
                setError("");
              }}
            >
              Modify search
            </button>
          </section>
        )}
        {step === 1 && (
          <div className="space-y-6">
            {passengers.map((passenger, index) => (
              <fieldset key={index} className="rounded-xl border p-5">
                <legend className="font-bold">
                  Passenger {index + 1} ·{" "}
                  {index < counts.adults
                    ? "Adult"
                    : index < counts.adults + counts.children
                      ? "Child"
                      : "Infant"}
                </legend>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label>
                    Full name as in passport
                    <input
                      required
                      minLength={2}
                      maxLength={150}
                      className="lts-input"
                      value={passenger.name}
                      onChange={(e) =>
                        setPassengers(
                          passengers.map((p, i) =>
                            i === index ? { ...p, name: e.target.value } : p,
                          ),
                        )
                      }
                    />
                  </label>
                  <label>
                    Nationality
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      className="lts-input"
                      value={passenger.nationality}
                      onChange={(e) =>
                        setPassengers(
                          passengers.map((p, i) =>
                            i === index
                              ? { ...p, nationality: e.target.value }
                              : p,
                          ),
                        )
                      }
                    />
                  </label>
                </div>
              </fieldset>
            ))}
            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["name", "Contact name", "text"],
                  ["email", "Email", "email"],
                  ["phone", "Phone / WhatsApp", "tel"],
                ] as const
              ).map(([key, label, type]) => (
                <label key={key}>
                  {label}
                  <input
                    required
                    type={type}
                    className="lts-input"
                    value={contact[key]}
                    onChange={(e) =>
                      setContact({ ...contact, [key]: e.target.value })
                    }
                  />
                </label>
              ))}
            </div>
            <p className="text-sm">
              Do not provide passport numbers or payment card details. Discuss
              sensitive assistance needs through an agreed private channel.
            </p>
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1"
              />
              <span>
                I am an adult authorised to provide these traveller details and
                have read the{" "}
                <Link className="underline" href="/privacy-policy">
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
            <button type="submit" className="lts-button">
              Review request
            </button>
          </div>
        )}
        {step === 2 && (
          <section>
            <h2 className="font-editorial text-2xl">
              Review passenger and contact details
            </h2>
            {passengers.map((p, i) => (
              <p className="my-4" key={i}>
                {i + 1}. {p.name} · {p.nationality}
              </p>
            ))}
            <p className="break-words">
              {contact.name} · {contact.email} · {contact.phone}
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <button
                type="button"
                className="lts-button"
                onClick={() => setStep(1)}
              >
                Edit details
              </button>
              <button
                type="button"
                className="lts-button"
                onClick={() => {
                  setReference(
                    `LTS-${new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()).replaceAll("-", "")}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
                  );
                  setStep(3);
                }}
              >
                Finish preview
              </button>
            </div>
          </section>
        )}
        {step === 3 && (
          <section role="status">
            <h2 className="font-editorial text-2xl">
              Preview only: your details were not sent.
            </h2>
            <p className="mt-4 text-sm">Preview reference: {reference}</p>
            <p className="my-5">
              No flight request was delivered and no booking or ticket was
              created. Please contact us by email to discuss your journey.
            </p>
            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                className="lts-button"
                onClick={() => setStep(2)}
              >
                Back to review
              </button>
              <Link className="underline" href="/contact">
                Contact us
              </Link>
              <Link className="underline" href="/travel-guide">
                Travel guides
              </Link>
              <Link className="underline" href="/">
                Home
              </Link>
            </div>
          </section>
        )}
      </form>
    </div>
  );
}
