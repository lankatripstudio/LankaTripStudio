"use client";

import { useEffect, useState } from "react";
import { Check, ImagePlus, MapPin, Search, X } from "lucide-react";
import { fetchGoogle, googleMatchAll, googleSearch, saveGoogleKey, setGooglePlace, type AdminHotel, type GoogleCandidate, type GoogleStatus } from "@/lib/adminTravelApi";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";

/** Admin → Affiliate links: the Google key and matching every hotel to its Google Maps listing. */
export function GooglePhotosSettings() {
  const [status, setStatus] = useState<GoogleStatus | null>(null);
  const [key, setKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () => fetchGoogle().then(setStatus).catch((e: Error) => setError(e.message));
  useEffect(() => { void load(); }, []);
  useEffect(() => {
    if (!status?.job.running) return;
    const timer = window.setInterval(() => void load(), 2000);
    return () => window.clearInterval(timer);
  }, [status?.job.running]);

  const save = async () => {
    setBusy(true); setError(null);
    try { await saveGoogleKey(key.trim()); setKey(""); await load(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const run = async (redo: boolean) => {
    setError(null);
    try { await googleMatchAll(redo); await load(); } catch (e) { setError((e as Error).message); }
  };
  const job = status?.job;

  return (
    <section className="card p-6">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><ImagePlus size={18} className="text-lagoon" /> Hotel photos from Google Maps</h2>
      <p className="mt-1 text-sm text-ink-soft">Uses the official Google Places API. Each hotel is matched to its Google Maps listing once; its photos are then shown on the hotel page with the photographer’s credit, as Google requires.</p>
      {error && <Alert className="mt-4">{error}</Alert>}
      <div className="mt-4 flex items-end gap-2">
        <div className="flex-1"><Field label={status?.hasKey ? `API key saved (…${status.keyEnd})` : "Google Places API key"}>
          <Input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={status?.hasKey ? "Paste a new key to replace it" : "AIza…"} autoComplete="off" />
        </Field></div>
        <Button onClick={save} disabled={busy || !key.trim()}>{busy && <Spinner />} Save</Button>
      </div>
      <p className="mt-2 text-xs text-ink-faint">In Google Cloud: enable “Places API (New)”, create an API key and restrict it to that API. Google charges per request after the free monthly allowance.</p>
      {status && (
        <div className="mt-5 grid grid-cols-4 gap-2 text-center text-sm">
          {[["Matched", status.matched, "text-ok"], ["To check", status.check, "text-warn"], ["Not found", status.none, "text-ink-faint"], ["Hotels", status.total, "text-ink"]].map(([label, value, tone]) => (
            <div key={label as string} className="rounded-xl bg-mist py-3"><p className={`text-xl font-bold ${tone}`}>{value}</p><p className="text-xs text-ink-faint">{label}</p></div>
          ))}
        </div>
      )}
      {job?.running ? (
        <div className="mt-5">
          <div className="h-2 overflow-hidden rounded-full bg-mist"><div className="h-full bg-lagoon transition-all" style={{ width: `${(job.done / Math.max(1, job.total)) * 100}%` }} /></div>
          <p className="mt-2 text-xs text-ink-faint">Matching {job.done} of {job.total}…</p>
        </div>
      ) : (
        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={() => run(false)} disabled={!status?.hasKey}>Match all hotels</Button>
          <Button variant="secondary" onClick={() => run(true)} disabled={!status?.hasKey}>Try again for unmatched</Button>
        </div>
      )}
      {job && !job.running && job.errors > 0 && <p className="mt-3 text-xs text-bad">{job.errors} failed. Last error: {job.lastError}</p>}
      <p className="mt-3 text-xs text-ink-faint">Hotels marked “To check” are not shown with photos until you confirm the match in Hotels → edit → Google photos.</p>
    </section>
  );
}

/** Inside the hotel editor: see, search and confirm the Google Maps listing. */
export function HotelGoogleMatch({ hotel, onChange }: { hotel: AdminHotel; onChange: (hotel: AdminHotel) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GoogleCandidate[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const search = async () => {
    setBusy(true); setError(null);
    try { setResults(await googleSearch(hotel.id, query.trim() || undefined)); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const choose = async (placeId: string, name: string) => {
    setBusy(true); setError(null);
    try { onChange(await setGooglePlace(hotel.id, placeId, name)); setResults(null); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const tone = hotel.googleStatus === "matched" ? "text-ok" : hotel.googleStatus === "check" ? "text-warn" : "text-ink-faint";
  return (
    <div className="space-y-3">
      <p className={`text-sm font-semibold ${tone}`}>
        {hotel.googleStatus === "matched" ? `Showing photos from “${hotel.googleName}”` : hotel.googleStatus === "check" ? `Possible match: “${hotel.googleName}” — confirm or search again` : "Not matched yet"}
      </p>
      <div className="flex flex-wrap gap-2">
        {hotel.googleStatus === "check" && hotel.googlePlaceId && <Button size="sm" onClick={() => choose(hotel.googlePlaceId, hotel.googleName)} disabled={busy}><Check size={15} /> Confirm</Button>}
        {hotel.googlePlaceId && <Button size="sm" variant="ghost" onClick={() => choose("", "")} disabled={busy}><X size={15} /> Remove</Button>}
      </div>
      <div className="flex gap-2">
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`${hotel.name}, Sri Lanka`} className="py-2.5 text-sm" />
        <Button size="sm" variant="secondary" onClick={search} disabled={busy}>{busy ? <Spinner /> : <Search size={15} />} Find on Google</Button>
      </div>
      {error && <Alert>{error}</Alert>}
      {results && (results.length ? (
        <ul className="divide-y divide-line rounded-xl border border-line bg-white">
          {results.map((r) => (
            <li key={r.id} className="flex items-center gap-3 p-3 text-sm">
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{r.name}</p>
                <p className="truncate text-xs text-ink-faint"><MapPin size={11} className="inline" /> {r.address}</p>
                <p className="text-xs text-ink-faint">{r.photoCount} photos · name match {r.nameScore}%{r.distanceKm != null ? ` · ${r.distanceKm} km from destination` : ""}</p>
              </div>
              <Button size="sm" onClick={() => choose(r.id, r.name)} disabled={busy}>Use this</Button>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-ink-faint">No results. Try a shorter name or add the town.</p>)}
    </div>
  );
}
