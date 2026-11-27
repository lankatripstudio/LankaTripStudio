"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { StatusBadge } from "@/components/StatusBadge";
import { SidebarNavItem, WorkspaceSidebar } from "@/components/WorkspaceSidebar";
import { useTimeGreeting } from "@/lib/greeting";
import { fetchTripDraft, TripDraft } from "@/lib/planningApi";
import {
  claimPlannerTrip,
  fetchPlannerTrips,
  PlannerTripSummary,
} from "@/lib/partnerApi";
import { PartnerAgreementPanel } from "@/components/PartnerAgreementPanel";
import { BookingInquiryList } from "@/components/BookingInquiryList";

export default function AgencyPortalPage() {
  const { user, isLoading: authLoading } = useAuth();
  const greeting = useTimeGreeting(undefined, user?.email);
  const [section, setSection] = useState("trips");
  const [trips, setTrips] = useState<PlannerTripSummary[]>([]);
  const [selected, setSelected] = useState<TripDraft | null>(null);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [proposalVersion, setProposalVersion] = useState(3);

  const [meetings, setMeetings] = useState([
    {
      id: "m1",
      time: "09:30",
      traveller: "Jamie Lee • TL-20481",
      topic: "Plan review online",
      owner: "Ravi",
      status: "Done",
    },
    {
      id: "m2",
      time: "11:00",
      traveller: "Amelia Carter • AG-00184",
      topic: "Itinerary review online",
      owner: "Maya",
      status: "Upcoming",
    },
    {
      id: "m3",
      time: "13:30",
      traveller: "Hana Sato • AG-00190",
      topic: "Welcome call & driver intro",
      owner: "Ravi",
      status: "Confirmed",
    },
  ]);

  const isAuthorized = Boolean(
    user?.roles.includes("Agency") || user?.roles.includes("Admin")
  );
  const loading = authLoading || (isAuthorized && loadedUserId !== user?.userId);

  useEffect(() => {
    if (!isAuthorized) return;

    fetchPlannerTrips()
      .then(async (list) => {
        setTrips(list);
        if (list.length > 0) {
          const detail = await fetchTripDraft(list[0].id);
          setSelected(detail);
        }
      })
      .finally(() => setLoadedUserId(user?.userId ?? null));
  }, [isAuthorized, user?.userId]);

  if (loading) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12">
        <p className="text-sm text-[#46636c]">Loading Agency Portal...</p>
      </main>
    );
  }

  if (!isAuthorized) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-10 shadow-sm">
          <h1 className="font-editorial text-2xl font-bold text-[#0c0f12]">
            Verified Agency Role Required
          </h1>
          <p className="mt-2 text-xs text-[#46636c]">
            Sign in with an <strong>Agency</strong> or <strong>Admin</strong>{" "}
            account to manage chauffeur-guided Sri Lanka itineraries, deposits,
            and partner delivery milestones.
          </p>
          <Link
            href="/register"
            className="mt-6 inline-block rounded-full bg-[#f6ff52] px-6 py-3 text-xs font-extrabold text-[#0c0f12]"
          >
            Register as a Partner Agency
          </Link>
        </div>
      </main>
    );
  }

  const tripTotal = selected?.estimatedTotalUsd ?? 2480;
  const deposit30 = tripTotal * 0.3;
  const balance70 = tripTotal * 0.7;

  const navItems: SidebarNavItem[] = [
    { id: "trips", label: "Assigned trips", badge: trips.length },
    { id: "inquiries", label: "Booking inquiries" },
    { id: "meetings", label: "Meeting calendar", badge: meetings.length },
    { id: "plans", label: "Trip plans" },
    { id: "suppliers", label: "Suppliers" },
    { id: "deposits", label: "Deposits and balance" },
    { id: "agreement", label: "Agreement" },
    { id: "reviews", label: "Reviews" },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#d8e3e2] lg:flex-row">
      <WorkspaceSidebar
        workspaceLabel="Agency Portal"
        items={navItems}
        activeId={section}
        onSelect={setSection}
      />

      <main className="flex-1 px-4 py-8 sm:px-8 lg:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-extrabold tracking-widest text-[#46636c] uppercase">
              Verified Licensed Partner • SLTDA Active
            </span>
            <h1 className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
              {section === "trips" &&
                `${greeting} Matched trip delivery`}
              {section === "inquiries" && "Booking inquiries"}
              {section === "meetings" &&
                "Meeting calendar • March (Colombo UTC+5:30)"}
              {section === "plans" && "Trip plans proposal workbench"}
              {section === "suppliers" && "Suppliers confirm each trip service"}
              {section === "deposits" && "Deposits & balance milestones"}
              {section === "reviews" && "Reviews & trip feedback"}
              {section === "agreement" && "Agency Agreement"}
            </h1>
          </div>

          {selected && (
            <button
              type="button"
              onClick={async () => {
                await claimPlannerTrip(selected.id);
                setMessage(
                  `Agency ownership confirmed for ${selected.referenceCode}.`
                );
              }}
              className="rounded-full bg-[#f6ff52] px-5 py-2.5 text-xs font-extrabold text-[#0c0f12]"
            >
              Accept Agency Brief
            </button>
          )}
        </div>

        {message && (
          <div className="mt-5 rounded-2xl bg-[#0c0f12] px-5 py-3 text-xs text-[#b6fce1]">
            {message}
          </div>
        )}

        {section === "inquiries" && <BookingInquiryList />}

        {/* Active Trip Selector Pills */}
        {trips.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-extrabold text-[#46636c] uppercase">
              Active Brief:
            </span>
            {trips.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={async () => {
                  const detail = await fetchTripDraft(t.id);
                  setSelected(detail);
                }}
                className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                  selected?.id === t.id
                    ? "bg-[#0c0f12] text-[#f6ff52]"
                    : "bg-white text-[#123a4a]"
                }`}
              >
                {t.referenceCode} • {t.leadFullName}
              </button>
            ))}
          </div>
        )}

        {/* 1. ASSIGNED TRIPS & DELIVERY MILESTONES */}
        {section === "trips" && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              {[
                {
                  step: "1. Deposit received",
                  sub: `$${deposit30.toFixed(0)} (30%)`,
                  done: true,
                },
                {
                  step: "2. Plan approved",
                  sub: "Traveller signed off",
                  done: true,
                },
                {
                  step: "3. Confirm suppliers",
                  sub: `${selected?.items.length ?? 4} services`,
                  done: false,
                },
                {
                  step: "4. Operate trip",
                  sub: "Driver & guide assigned",
                  done: false,
                },
              ].map((m) => (
                <div
                  key={m.step}
                  className={`rounded-2xl border p-4 ${
                    m.done
                      ? "border-[#0c0f12] bg-[#b6fce1]/55 text-[#0c0f12]"
                      : "border-[#123a4a]/10 bg-white text-[#123a4a]"
                  }`}
                >
                  <p className="text-[10px] font-extrabold uppercase">
                    {m.done ? "✓ Complete" : "In progress"}
                  </p>
                  <p className="mt-1 text-sm font-bold text-[#0c0f12]">
                    {m.step}
                  </p>
                  <p className="text-xs text-[#46636c]">{m.sub}</p>
                </div>
              ))}
            </div>

            <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm">
              <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                Active Trip Delivery Roster ({trips.length})
              </h2>
              <div className="mt-4 divide-y divide-[#123a4a]/10 text-xs">
                {trips.map((t) => (
                  <div
                    key={t.id}
                    onClick={async () => {
                      const detail = await fetchTripDraft(t.id);
                      setSelected(detail);
                    }}
                    className="flex cursor-pointer flex-wrap items-center justify-between gap-3 py-4 hover:bg-[#d8e3e2]/25"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#0c0f12]">
                        {t.referenceCode}
                      </span>{" "}
                      • <strong>{t.leadFullName}</strong> ({t.destinationsCsv} •{" "}
                      {t.nights} nights)
                    </div>
                    <div className="flex items-center gap-3">
                      <StatusBadge status={t.status} />
                      <span className="font-extrabold text-[#0c0f12]">
                        ${t.estimatedTotalUsd.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. MEETING CALENDAR */}
        {section === "meetings" && (
          <div className="mt-6 space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Traveller calls</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
                  {meetings.length}
                </p>
              </div>
              <div className="rounded-2xl border border-[#123a4a]/10 bg-white p-5">
                <p className="text-xs text-[#46636c]">Trip departures</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#123a4a]">
                  {trips.length}
                </p>
              </div>
              <div className="rounded-2xl bg-[#0c0f12] p-5 text-white">
                <p className="text-xs text-[#d8e3e2]/70">Next meeting</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#f6ff52]">
                  11:00
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between border-b border-[#123a4a]/10 pb-4">
                <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">
                  Scheduled Traveller & Driver Briefings
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setMeetings((prev) => [
                      ...prev,
                      {
                        id: `m-${Date.now()}`,
                        time: "16:00",
                        traveller: `${selected?.leadFullName ?? "New Guest"} • ${
                          selected?.referenceCode ?? "AG-NEW"
                        }`,
                        topic: "Driver & route handover",
                        owner: "Maya",
                        status: "Confirmed",
                      },
                    ]);
                    setMessage("Online briefing added to Agency calendar.");
                  }}
                  className="rounded-full bg-[#f6ff52] px-4 py-2 text-xs font-extrabold text-[#0c0f12]"
                >
                  + Schedule meeting
                </button>
              </div>
              <div className="mt-4 divide-y divide-[#123a4a]/10 text-xs">
                {meetings.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                  >
                    <div className="flex items-center gap-4">
                      <span className="rounded-full bg-[#0c0f12] px-3 py-1 font-mono font-bold text-[#f6ff52]">
                        {m.time}
                      </span>
                      <div>
                        <p className="font-bold text-[#0c0f12]">{m.traveller}</p>
                        <p className="text-[#46636c]">
                          {m.topic} • Owner: {m.owner}
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full bg-[#b6fce1] px-3 py-1 font-bold text-[#0c0f12]">
                      {m.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 3. TRIP PLANS PROPOSAL WORKBENCH */}
        {section === "plans" && selected && (
          <div className="mt-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#123a4a]/10 pb-5">
              <div>
                <span className="rounded-full bg-[#b6fce1] px-3 py-0.5 text-xs font-extrabold text-[#0c0f12]">
                  Proposal v{proposalVersion} • {selected.referenceCode}
                </span>
                <h2 className="font-editorial mt-2 text-2xl font-bold text-[#0c0f12]">
                  {selected.leadFullName} — Chauffeur-Guided Itinerary Outline
                </h2>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setProposalVersion((v) => v + 1);
                    setMessage(
                      `Saved proposal v${proposalVersion + 1} for ${
                        selected.referenceCode
                      }.`
                    );
                  }}
                  className="rounded-full border border-[#0c0f12] px-4 py-2 text-xs font-bold text-[#0c0f12]"
                >
                  Save proposal
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setMessage(
                      `Shared proposal v${proposalVersion} with ${selected.leadEmail} for sign-off.`
                    )
                  }
                  className="rounded-full bg-[#f6ff52] px-5 py-2 text-xs font-extrabold text-[#0c0f12]"
                >
                  Share v{proposalVersion} →
                </button>
              </div>
            </div>

            <div className="mt-5 divide-y divide-[#123a4a]/10 text-xs">
              {selected.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <span className="font-extrabold text-[#123a4a] uppercase">
                      Day {item.dayNumber} • {item.destination}
                    </span>
                    <p className="mt-0.5 text-sm font-bold text-[#0c0f12]">
                      {item.title}
                    </p>
                    <p className="text-[#46636c]">{item.policySnapshot}</p>
                  </div>
                  <span className="text-sm font-extrabold text-[#0c0f12]">
                    ${item.lineTotalUsd.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. SUPPLIERS ASSIGNED TO TRIP */}
        {section === "suppliers" && selected && (
          <div className="mt-6 overflow-x-auto rounded-3xl border border-[#123a4a]/10 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-[#123a4a]/10 text-left text-xs">
              <thead className="bg-[#0c0f12] text-[#d8e3e2]">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">
                    Supplier / Service
                  </th>
                  <th className="px-4 py-3.5 font-semibold">Category</th>
                  <th className="px-4 py-3.5 font-semibold">Trip Date</th>
                  <th className="px-4 py-3.5 font-semibold">Price / Terms</th>
                  <th className="px-4 py-3.5 font-semibold">Response</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#123a4a]/10">
                {selected.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3.5 font-bold text-[#0c0f12]">
                      {item.title} ({item.destination})
                    </td>
                    <td className="px-4 py-3.5 text-[#123a4a]">
                      {item.category}
                    </td>
                    <td className="px-4 py-3.5">{item.serviceDate}</td>
                    <td className="px-4 py-3.5">
                      <strong>${item.lineTotalUsd.toFixed(2)}</strong> •{" "}
                      <span className="text-[#46636c]">
                        {item.policySnapshot}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={item.supplierStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 5. DEPOSITS & BALANCE */}
        {section === "deposits" && (
          <div className="mt-6 rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm sm:p-8">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-[#0c0f12] p-5 text-white">
                <p className="text-xs text-[#d8e3e2]/70">Trip total</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#f6ff52]">
                  ${tripTotal.toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#b6fce1]/40 p-5">
                <p className="text-xs text-[#123a4a]">Booking deposit (30%)</p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
                  ${deposit30.toFixed(2)}
                </p>
              </div>
              <div className="rounded-2xl border border-[#123a4a]/15 p-5">
                <p className="text-xs text-[#46636c]">
                  Trip balance (70% due before arrival)
                </p>
                <p className="font-editorial mt-1 text-3xl font-bold text-[#0c0f12]">
                  ${balance70.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 6. REVIEWS & FEEDBACK */}
        {section === "reviews" && (
          <div className="mt-6 space-y-4">
            <div className="rounded-3xl border border-[#123a4a]/10 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#b6fce1] px-3 py-0.5 text-xs font-extrabold text-[#0c0f12]">
                  4.8 / 5 Average Rating
                </span>
                <span className="text-xs text-[#46636c]">
                  Verified Traveller Feedback
                </span>
              </div>
              <p className="mt-3 text-sm font-bold text-[#0c0f12]">
                Amelia Carter • 5★
              </p>
              <p className="mt-1 text-xs text-[#46636c]">
                &ldquo;The driver and guide made the highlands easy to explore.
                Every transfer was clear.&rdquo;
              </p>

              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a public agency response..."
                  className="flex-1 rounded-xl border border-[#46636c]/30 px-3.5 py-2 text-xs text-[#0c0f12]"
                />
                <button
                  type="button"
                  onClick={() => {
                    setMessage("Public agency reply published.");
                    setReplyText("");
                  }}
                  className="rounded-full bg-[#f6ff52] px-5 py-2 text-xs font-extrabold text-[#0c0f12]"
                >
                  Post response
                </button>
              </div>
            </div>
          </div>
        )}

        {section === "agreement" && (
            <PartnerAgreementPanel
                partnerRole="Agency"
                defaultEmail={user?.email || ""}
            />
        )}
      </main>
    </div>
  );
}
