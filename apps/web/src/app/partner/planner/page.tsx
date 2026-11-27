"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { SriLankaRouteMap } from "@/components/SriLankaRouteMap";
import { SidebarNavItem, WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { fetchTripDraft, TripDraft } from "@/lib/planningApi";
import { generateQuote } from "@/lib/checkoutApi";
import {
  claimPlannerTrip,
  dispatchSlaChecks,
  fetchPlannerTrips,
  PlannerTripSummary,
  updatePlannerItem,
} from "@/lib/partnerApi";

interface ScheduledCall {
  id: string;
  time: string;
  traveller: string;
  brief: string;
  status: "Confirmed" | "Needs reply" | "Due today";
}

interface CustomerNoteEntry {
  id: string;
  timestamp: string;
  author: string;
  category: "Trip preference" | "Call summary" | "Supplier need";
  text: string;
}

function formatInterests(interestsJson: string): string {
  try {
    const parsed: unknown = JSON.parse(interestsJson);
    if (Array.isArray(parsed)) {
      const interests = parsed.filter(
        (item): item is string => typeof item === "string"
      );
      if (interests.length > 0) return interests.join(", ");
    }
  } catch {
    // Older drafts may not contain valid JSON.
  }
  return "Not specified";
}

export default function PlannerWorkbenchPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [section, setSection] = useState("inbox");
  const [trips, setTrips] = useState<PlannerTripSummary[]>([]);
  const [selectedTrip, setSelectedTrip] = useState<TripDraft | null>(null);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rateEdits, setRateEdits] = useState<Record<string, string>>({});
  const [planningFee, setPlanningFee] = useState(25);

  const [calls, setCalls] = useState<ScheduledCall[]>([
    {
      id: "c1",
      time: "09:30",
      traveller: "New enquiry",
      brief: "Hill country 6 nights",
      status: "Needs reply",
    },
    {
      id: "c2",
      time: "11:00",
      traveller: "Jamie Lee",
      brief: "Ella + Kandy 6 nights • 15 min",
      status: "Confirmed",
    },
    {
      id: "c3",
      time: "13:30",
      traveller: "K. Fernando",
      brief: "Family coast 8 nights • 30 min",
      status: "Confirmed",
    },
    {
      id: "c4",
      time: "15:00",
      traveller: "Supplier follow-up",
      brief: "Hill Country Rail reserved seats",
      status: "Due today",
    },
  ]);
  const [newCallTime, setNewCallTime] = useState("16:30");
  const [newCallTraveller, setNewCallTraveller] = useState("");

  const [notes, setNotes] = useState<CustomerNoteEntry[]>([
    {
      id: "n1",
      timestamp: "Today 09:18",
      author: "Maya (Planner)",
      category: "Trip preference",
      text: "Anniversary trip. Prefers quiet rooms; one guest is vegetarian.",
    },
    {
      id: "n2",
      timestamp: "Yesterday 15:42",
      author: "Ravi (Planner)",
      category: "Call summary",
      text: "Call: flexible by one day. Wants the scenic train if 2nd-class reserved seats are available.",
    },
  ]);
  const [noteCategory, setNoteCategory] =
    useState<CustomerNoteEntry["category"]>("Trip preference");
  const [noteInput, setNoteInput] = useState("");

  const isAuthorized = Boolean(
    user?.roles.includes("Planner") || user?.roles.includes("Admin")
  );
  const loading = authLoading || (isAuthorized && loadedUserId !== user?.userId);

  const loadQueue = async () => {
    const queue = await fetchPlannerTrips();
    setTrips(queue);
    if (queue.length > 0 && !selectedTrip) {
      const detail = await fetchTripDraft(queue[0].id);
      setSelectedTrip(detail);
    }
  };

  useEffect(() => {
    if (!isAuthorized) return;

    fetchPlannerTrips()
      .then(async (queue) => {
        setTrips(queue);
        if (queue.length > 0) {
          const detail = await fetchTripDraft(queue[0].id);
          setSelectedTrip((current) => current ?? detail);
        }
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load queue.")
      )
      .finally(() => setLoadedUserId(user?.userId ?? null));
  }, [isAuthorized, user?.userId]);

  const handleSelectTrip = async (draftId: string) => {
    setBusy(true);
    setMessage(null);
    try {
      const detail = await fetchTripDraft(draftId);
      setSelectedTrip(detail);
    } finally {
      setBusy(false);
    }
  };

  const handleClaim = async (draftId: string) => {
    setBusy(true);
    setError(null);
    try {
      await claimPlannerTrip(draftId);
      await loadQueue();
      const detail = await fetchTripDraft(draftId);
      setSelectedTrip(detail);
      setMessage("Trip assigned to your Planner workspace.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Claim failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleDispatchSla = async (draftId: string) => {
    setBusy(true);
    setError(null);
    try {
      await dispatchSlaChecks(draftId);
      await loadQueue();
      const detail = await fetchTripDraft(draftId);
      setSelectedTrip(detail);
      setMessage("4-hour SLA availability checks dispatched to suppliers.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Dispatch failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmItemRate = async (
    itemId: string,
    defaultRate: number,
    status: string
  ) => {
    if (!selectedTrip) return;
    setBusy(true);
    setError(null);
    try {
      const rate = rateEdits[itemId] ? Number(rateEdits[itemId]) : defaultRate;
      await updatePlannerItem(itemId, rate, status);
      const detail = await fetchTripDraft(selectedTrip.id);
      setSelectedTrip(detail);
      await loadQueue();
      setMessage("Item rate locked and status updated.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleIssueQuote = async () => {
    if (!selectedTrip) return;
    setBusy(true);
    setError(null);
    try {
      const quote = await generateQuote(selectedTrip.id);
      const detail = await fetchTripDraft(selectedTrip.id);
      setSelectedTrip(detail);
      await loadQueue();
      setMessage(
        `Quote v${quote.version} generated ($${quote.totalUsd.toFixed(
          2
        )} USD) — traveler is now ReadyToBook.`
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Quote failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleAddCall = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCallTraveller.trim()) return;
    setCalls((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        time: newCallTime,
        traveller: newCallTraveller.trim(),
        brief: selectedTrip
          ? `${selectedTrip.destinationsCsv} (${selectedTrip.referenceCode})`
          : "15-min consultation",
        status: "Confirmed",
      },
    ]);
    setNewCallTraveller("");
    setMessage("Consultation slot added and calendar invite queued.");
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    setNotes((prev) => [
      {
        id: `n-${Date.now()}`,
        timestamp: "Just now",
        author: user?.email ?? "Planner",
        category: noteCategory,
        text: noteInput.trim(),
      },
      ...prev,
    ]);
    setNoteInput("");
    setMessage("Traveller note saved to trip record.");
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm text-[#46636c]">Loading Planner Workspace...</p>
      </main>
    );
  }

  if (!isAuthorized) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-10 shadow-sm">
          <h1 className="font-editorial text-2xl font-bold text-[#0c0f12]">
            Planner Role Required
          </h1>
          <p className="mt-2 text-xs text-[#46636c]">
            Sign in with a <strong>Planner</strong> or <strong>Admin</strong>{" "}
            account to manage traveler itineraries and issue versioned quotes.
          </p>
          <Link
            href="/register"
            className="mt-6 inline-block rounded-full bg-[#f6ff52] px-6 py-3 text-xs font-extrabold text-[#0c0f12]"
          >
            Register as a Planner
          </Link>
        </div>
      </main>
    );
  }

  const navItems: SidebarNavItem[] = [
    { id: "inbox", label: "Enquiry inbox", badge: trips.length },
    { id: "calendar", label: "Call calendar", badge: calls.length },
    { id: "itineraries", label: "Itineraries" },
    { id: "checks", label: "Supplier checks" },
    { id: "quotes", label: "Quotes" },
    { id: "notes", label: "Customer notes", badge: notes.length },
    { id: "map", label: "Route map (OSM)" },
  ];

  const itemsSubtotal = selectedTrip?.estimatedTotalUsd ?? 0;
  const taxesAndFee = Math.round(itemsSubtotal * 0.062 * 100) / 100;
  const quoteGrandTotal = itemsSubtotal + taxesAndFee;

  return (
    <div className="flex min-h-screen flex-col bg-[#d8e3e2] lg:flex-row">
      <WorkspaceSidebar
        workspaceLabel="Planner Workspace"
        items={navItems}
        activeId={section}
        onSelect={setSection}
      />

      <main className="flex-1 px-4 py-8 sm:px-8 lg:py-10">
        <div>
          <span className="text-[11px] font-extrabold tracking-widest text-[#46636c] uppercase">
            Planner Workspace • Sri Lanka Time (UTC+5:30)
          </span>
          <h1 className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
            {section === "inbox" && "Enquiry inbox & assigned traveller briefs"}
            {section === "calendar" && "Call calendar • 15-min consultations"}
            {section === "itineraries" &&
              `Itinerary builder • ${selectedTrip?.referenceCode ?? "Draft"}`}
            {section === "checks" &&
              "Supplier checks • 4-hour SLA response queue"}
            {section === "quotes" && "Build and share a clear quote"}
            {section === "notes" && "Traveller profile & customer notes"}
            {section === "map" && "Route overview • Sri Lanka OpenStreetMap"}
          </h1>
        </div>

        {message && (
          <div className="mt-5 rounded-2xl bg-[#0c0f12] px-5 py-3 text-xs text-[#b6fce1]">
            {message}
          </div>
        )}
        {error && (
          <div className="mt-5 rounded-2xl border border-red-300 bg-red-50 px-5 py-3 text-xs text-red-800">
            {error}
          </div>
        )}

        {/* Active Trip Selector Bar for Itineraries / Checks / Quotes / Map */}
        {["itineraries", "checks", "quotes", "map"].includes(section) &&
          trips.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold text-[#46636c] uppercase">
                Active Trip:
              </span>
              {trips.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTrip(t.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                    selectedTrip?.id === t.id
                      ? "bg-[#0c0f12] text-[#f6ff52]"
                      : "bg-white text-[#123a4a] hover:bg-[#b6fce1]/50"
                  }`}
                >
                  {t.referenceCode} • {t.leadFullName} ({t.destinationsCsv})
                </button>
              ))}
            </div>
          )}

        {/* 1. ENQUIRY INBOX (Screen 11) */}
        {section === "inbox" && (
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              <p className="text-[11px] font-extrabold tracking-wider text-[#46636c] uppercase">
                Assigned & Open Enquiries ({trips.length})
              </p>
              {trips.map((t) => {
                const isSelected = selectedTrip?.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleSelectTrip(t.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? "border-[#0c0f12] bg-[#0c0f12] text-white"
                        : "border-[#123a4a]/10 bg-white text-[#0c0f12] hover:border-[#123a4a]/40"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                          isSelected
                            ? "bg-[#f6ff52] text-[#0c0f12]"
                            : "bg-[#d8e3e2] text-[#123a4a]"
                        }`}
                      >
                        {t.referenceCode}
                      </span>
                      <StatusBadge status={t.status} />
                    </div>
                    <p className="mt-2 text-sm font-bold">
                      {t.destinationsCsv}
                    </p>
                    <p
                      className={`mt-1 text-xs ${
                        isSelected ? "text-[#d8e3e2]/80" : "text-[#46636c]"
                      }`}
                    >
                      {t.leadFullName} • {t.nights}N • {t.itemsCount} items ($
                      {t.estimatedTotalUsd.toFixed(2)})
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7">
              {selectedTrip && (
                <div className="rounded-3xl border border-[#123a4a]/15 bg-white p-6 shadow-sm sm:p-8">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="rounded-full bg-[#b6fce1] px-3 py-1 text-xs font-extrabold text-[#0c0f12]">
                      ENQUIRY {selectedTrip.referenceCode}
                    </span>
                    <StatusBadge status={selectedTrip.status} />
                  </div>
                  <h2 className="font-editorial mt-3 text-2xl font-bold text-[#0c0f12]">
                    {selectedTrip.leadFullName} — {selectedTrip.destinationsCsv}
                  </h2>
                  <p className="mt-1 text-xs text-[#46636c]">
                    {selectedTrip.leadEmail} • {selectedTrip.leadPhone} •{" "}
                    {selectedTrip.nights} nights • {selectedTrip.adults} adults
                    • Path: <strong>{selectedTrip.selectedPath}</strong>
                  </p>

                  <div className="mt-5 rounded-2xl bg-[#d8e3e2]/45 p-4 text-xs text-[#0c0f12]">
                    <p className="font-bold">Traveller Brief & Interests</p>
                    <p className="mt-1 text-[#46636c]">
                      Interests: {formatInterests(selectedTrip.interestsJson)}{" "}
                      • Pace: {selectedTrip.pace}
                    </p>
                    {selectedTrip.specialRequests && (
                      <p className="mt-1 text-[#46636c]">
                        Notes: {selectedTrip.specialRequests}
                      </p>
                    )}
                  </div>

                  <div className="mt-6 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleClaim(selectedTrip.id)}
                      className="rounded-full bg-[#0c0f12] px-5 py-2.5 text-xs font-extrabold text-[#f6ff52]"
                    >
                      Claim Enquiry
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection("itineraries")}
                      className="rounded-full border border-[#0c0f12] px-4 py-2.5 text-xs font-bold text-[#0c0f12]"
                    >
                      Open Itinerary Builder →
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection("checks")}
                      className="rounded-full border border-[#123a4a]/25 px-4 py-2.5 text-xs font-bold text-[#123a4a]"
                    >
                      Supplier Checks →
                    </button>
                    <button
                      type="button"
                      onClick={() => setSection("quotes")}
                      className="rounded-full bg-[#b6fce1] px-4 py-2.5 text-xs font-extrabold text-[#0c0f12]"
                    >
                      Build Quote →
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. CALL CALENDAR (Screen 24) */}
        {section === "calendar" && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Calls today</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
                  {calls.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Unconfirmed</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#123a4a]">
                  {calls.filter((c) => c.status !== "Confirmed").length}
                </p>
              </div>
              <div className="rounded-2xl bg-[#0c0f12] p-5 text-white">
                <p className="text-xs text-[#d8e3e2]/70">Next call</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#f6ff52]">
                  {calls[0]?.time ?? "11:00"}
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm">
              <form
                onSubmit={handleAddCall}
                className="flex flex-wrap items-center gap-3 border-b border-[#123a4a]/10 pb-5"
              >
                <input
                  type="time"
                  value={newCallTime}
                  onChange={(e) => setNewCallTime(e.target.value)}
                  className="rounded-xl border border-[#46636c]/30 px-3 py-2 text-xs font-bold text-[#0c0f12]"
                />
                <input
                  type="text"
                  value={newCallTraveller}
                  onChange={(e) => setNewCallTraveller(e.target.value)}
                  placeholder="Traveller name (e.g. A. Perera)"
                  className="rounded-xl border border-[#46636c]/30 px-3.5 py-2 text-xs text-[#0c0f12]"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#f6ff52] px-5 py-2 text-xs font-extrabold text-[#0c0f12]"
                >
                  + Schedule a call
                </button>
              </form>

              <div className="mt-4 divide-y divide-[#123a4a]/10 text-xs">
                {calls.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                  >
                    <div className="flex items-center gap-4">
                      <span className="rounded-full bg-[#0c0f12] px-3 py-1 font-mono font-bold text-[#f6ff52]">
                        {c.time}
                      </span>
                      <div>
                        <p className="font-bold text-[#0c0f12]">{c.traveller}</p>
                        <p className="text-[#46636c]">{c.brief}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#b6fce1] px-3 py-1 font-bold text-[#0c0f12]">
                      {c.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 3. ITINERARIES BUILDER (Screen 25) */}
        {section === "itineraries" && selectedTrip && (
          <div className="mt-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#123a4a]/10 pb-5">
              <div>
                <span className="rounded-full bg-[#b6fce1] px-3 py-0.5 text-[11px] font-extrabold text-[#0c0f12]">
                  Draft Version History • {selectedTrip.nights} Nights •{" "}
                  {selectedTrip.adults} Adults
                </span>
                <h2 className="font-editorial mt-2 text-2xl font-bold text-[#0c0f12]">
                  Day-by-Day Route Plan — {selectedTrip.destinationsCsv}
                </h2>
              </div>
              <div className="flex gap-2">
                <Link
                  href="/explore"
                  className="rounded-full border border-[#0c0f12] px-4 py-2 text-xs font-bold text-[#0c0f12]"
                >
                  + Add stop from catalog
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    setMessage(
                      `Saved itinerary revision for ${selectedTrip.referenceCode}.`
                    )
                  }
                  className="rounded-full bg-[#f6ff52] px-5 py-2 text-xs font-extrabold text-[#0c0f12]"
                >
                  Save itinerary →
                </button>
              </div>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="min-w-full divide-y divide-[#123a4a]/10 text-left text-xs">
                <thead className="bg-[#0c0f12] text-[#d8e3e2]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Day</th>
                    <th className="px-4 py-3 font-semibold">
                      Place / Activity
                    </th>
                    <th className="px-4 py-3 font-semibold">Destination</th>
                    <th className="px-4 py-3 font-semibold">Category</th>
                    <th className="px-4 py-3 font-semibold">Estimate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#123a4a]/10">
                  {selectedTrip.items.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-3.5 font-extrabold text-[#0c0f12]">
                        Day {item.dayNumber} ({item.serviceDate})
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#0c0f12]">
                        {item.title}
                      </td>
                      <td className="px-4 py-3.5 text-[#123a4a]">
                        {item.destination}
                      </td>
                      <td className="px-4 py-3.5 text-[#46636c]">
                        {item.category}
                      </td>
                      <td className="px-4 py-3.5 font-extrabold text-[#0c0f12]">
                        ${item.lineTotalUsd.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. SUPPLIER CHECKS (Screen 26) */}
        {section === "checks" && selectedTrip && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Services on plan</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
                  {selectedTrip.items.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Confirmed</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#123a4a]">
                  {
                    selectedTrip.items.filter(
                      (i) => i.supplierStatus === "Confirmed"
                    ).length
                  }
                </p>
              </div>
              <div className="rounded-2xl bg-[#0c0f12] p-5 text-white">
                <p className="text-xs text-[#d8e3e2]/70">Supplier SLA</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#f6ff52]">
                  4 Hours
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#123a4a]/10 pb-4">
                <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                  Manual Confirmation & Rate Lock Queue
                </h2>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleDispatchSla(selectedTrip.id)}
                  className="rounded-full bg-[#123a4a] px-4 py-2 text-xs font-bold text-[#b6fce1]"
                >
                  Dispatch 4h SLA Checks
                </button>
              </div>

              <div className="mt-4 space-y-3">
                {selectedTrip.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#123a4a]/10 p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0c0f12]">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#46636c]">
                        {item.destination} • {item.serviceDate} • Qty{" "}
                        {item.quantity}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={item.supplierStatus} />
                      <input
                        type="number"
                        step="0.01"
                        placeholder={item.unitPriceUsd.toFixed(2)}
                        value={rateEdits[item.id] ?? ""}
                        onChange={(e) =>
                          setRateEdits((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        className="w-24 rounded-xl border border-[#46636c]/30 px-2.5 py-1.5 text-xs font-bold text-[#0c0f12]"
                      />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleConfirmItemRate(
                            item.id,
                            item.unitPriceUsd,
                            "Confirmed"
                          )
                        }
                        className="rounded-full bg-[#0c0f12] px-3.5 py-1.5 text-xs font-extrabold text-[#f6ff52]"
                      >
                        Record Reply & Lock
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 5. QUOTES & DISCLOSURE (Screen 27) */}
        {section === "quotes" && selectedTrip && (
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm lg:col-span-8">
              <div className="flex items-center justify-between border-b border-[#123a4a]/10 pb-4">
                <div>
                  <span className="text-[11px] font-extrabold text-[#46636c] uppercase">
                    Traveller Quote Preview • {selectedTrip.referenceCode}
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-[#0c0f12]">
                    Cost & Policy Disclosure
                  </h2>
                </div>
                <StatusBadge status={selectedTrip.status} />
              </div>

              <div className="mt-4 divide-y divide-[#123a4a]/10 text-xs">
                {selectedTrip.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3.5"
                  >
                    <div>
                      <p className="font-bold text-[#0c0f12]">{item.title}</p>
                      <p className="text-[#46636c]">{item.policySnapshot}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[#46636c]">
                        Net Cost: ${(item.lineTotalUsd * 0.88).toFixed(2)}
                      </p>
                      <p className="font-extrabold text-[#0c0f12]">
                        Sell: ${item.lineTotalUsd.toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#d8e3e2]/45 p-4 text-xs">
                <span className="font-bold text-[#0c0f12]">
                  Optional planning fee (credited on booking)
                </span>
                <input
                  type="number"
                  value={planningFee}
                  onChange={(e) => setPlanningFee(Number(e.target.value))}
                  className="w-24 rounded-xl border border-[#46636c]/30 bg-white px-3 py-1.5 text-right font-bold text-[#0c0f12]"
                />
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-3xl bg-[#0c0f12] p-6 text-white shadow-lg">
                <span className="text-[11px] font-bold tracking-widest text-[#b6fce1] uppercase">
                  One Clear Total
                </span>
                <div className="mt-4 space-y-2 border-y border-white/10 py-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#d8e3e2]/70">Items subtotal</span>
                    <span>${itemsSubtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#d8e3e2]/70">
                      Taxes + service fee
                    </span>
                    <span>${taxesAndFee.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between pt-2 text-sm font-extrabold">
                    <span>Total USD</span>
                    <span className="text-[#f6ff52]">
                      ${quoteGrandTotal.toFixed(2)}
                    </span>
                  </div>
                </div>
                <p className="mt-4 text-[11px] text-[#d8e3e2]/75">
                  Price, platform fee, supplier availability and cancellation
                  policies appear before traveller acceptance.
                </p>
                <button
                  type="button"
                  disabled={busy || selectedTrip.items.length === 0}
                  onClick={handleIssueQuote}
                  className="mt-5 w-full rounded-full bg-[#f6ff52] py-3 text-xs font-extrabold text-[#0c0f12] disabled:opacity-50"
                >
                  Send secure quote link →
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 6. CUSTOMER NOTES (Screen 28) */}
        {section === "notes" && (
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleAddNote}
              className="space-y-4 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm lg:col-span-5"
            >
              <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                Add Staff & Traveller Note
              </h2>
              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Note Category
                </label>
                <select
                  value={noteCategory}
                  onChange={(e) =>
                    setNoteCategory(
                      e.target.value as CustomerNoteEntry["category"]
                    )
                  }
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 bg-white px-3 py-2 text-xs font-bold text-[#0c0f12]"
                >
                  <option>Trip preference</option>
                  <option>Call summary</option>
                  <option>Supplier need</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#123a4a]">
                  Details
                </label>
                <textarea
                  rows={3}
                  required
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Dietary requirements, room requests, train flexibility..."
                  className="mt-1 w-full rounded-xl border border-[#46636c]/30 p-3 text-xs text-[#0c0f12]"
                />
              </div>
              <button
                type="submit"
                className="w-full rounded-full bg-[#f6ff52] py-2.5 text-xs font-extrabold text-[#0c0f12]"
              >
                + Add note
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {notes.map((n) => (
                <div
                  key={n.id}
                  className="rounded-3xl border border-[#123a4a]/10 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="rounded-full bg-[#b6fce1] px-3 py-0.5 font-extrabold text-[#0c0f12]">
                      {n.category}
                    </span>
                    <span className="text-[#46636c]">
                      {n.timestamp} • {n.author}
                    </span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#0c0f12]">
                    {n.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 7. ROUTE MAP (OSM) */}
        {section === "map" && selectedTrip && (
          <div className="mt-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm">
            <h2 className="font-editorial mb-4 text-xl font-bold text-[#0c0f12]">
              Route Map • {selectedTrip.referenceCode} (
              {selectedTrip.destinationsCsv})
            </h2>
            <SriLankaRouteMap
              destinationsCsv={selectedTrip.destinationsCsv}
              heightClass="h-[420px]"
            />
          </div>
        )}
      </main>
    </div>
  );
}
