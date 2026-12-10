"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";

interface Inquiry {
  id: string;
  agencyId: string | null;
  tripId: string | null;
  fullName: string | null;
  arrivalDate: string;
  departureDate: string;
  phone: string | null;
  email: string | null;
  preferredContactChannel: "whatsapp" | "email" | "social_media";
  socialMediaPlatform: string | null;
  socialMediaHandle: string | null;
  travelExperience: "Budget" | "Medium" | "Luxury";
  notes: string | null;
  status: string;
  createdAt: string;
}

export function BookingInquiryList() {
  const { token } = useAuth();
  const [items, setItems] = useState<Inquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    void fetch(`${API_BASE}/api/inquiries`, { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body.message || "Inquiries could not be loaded.");
        return body as Inquiry[];
      })
      .then((inquiries) => { setItems(inquiries); setLoading(false); })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setError(cause instanceof Error ? cause.message : "Inquiries could not be loaded.");
        setLoading(false);
      });
    return () => controller.abort();
  }, [token]);

  if (!token) return <p className="text-sm text-[#46636c]">Sign in to review inquiries.</p>;
  if (loading) return <p className="text-sm text-[#46636c]">Loading inquiries…</p>;
  if (error) return <p role="alert" className="text-sm text-red-700">{error}</p>;

  return (
    <section className="mt-6 rounded-3xl border border-[#0d2b2a]/10 bg-white p-5 shadow-sm sm:p-7">
      <h2 className="font-editorial text-2xl font-bold text-[#0d2b2a]">Booking inquiries ({items.length})</h2>
      {items.length === 0 ? <p className="mt-4 text-sm text-[#46636c]">No inquiries have arrived yet.</p> : (
        <div className="mt-4 divide-y divide-[#0d2b2a]/10">
          {items.map((item) => (
            <article key={item.id} className="py-5 first:pt-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-extrabold text-[#0d2b2a]">{item.fullName || item.socialMediaHandle || "Traveler"}</h3>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${item.travelExperience === "Luxury" ? "bg-amber-100 text-amber-900" : item.travelExperience === "Medium" ? "bg-[#b6fce1] text-[#0d2b2a]" : "bg-[#d8e3e2] text-[#0d2b2a]"}`}>{item.travelExperience}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-[#46636c]">{item.status}</span>
              </div>
              <p className="mt-2 text-xs text-[#46636c]">{item.arrivalDate} to {item.departureDate} · Submitted {new Date(item.createdAt).toLocaleDateString()}</p>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#0d2b2a]">
                {item.email && <a href={`mailto:${item.email}`} className="underline underline-offset-2">{item.email}</a>}
                {item.phone && <a href={`tel:${item.phone}`} className="underline underline-offset-2">{item.phone}</a>}
                {item.socialMediaPlatform && item.socialMediaHandle && <span>{item.socialMediaPlatform}: {item.socialMediaHandle}</span>}
              </div>
              {item.agencyId && <p className="mt-2 text-xs text-[#46636c]">Agency: {item.agencyId}</p>}
              {item.tripId && <p className="mt-1 text-xs text-[#46636c]">Trip: {item.tripId}</p>}
              {item.notes && <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#46636c]">{item.notes}</p>}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
