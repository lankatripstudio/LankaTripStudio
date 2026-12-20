"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ExternalLink, Link2, Plane, PlaneLanding, PlaneTakeoff, Plus, TriangleAlert } from "lucide-react";
import { deleteFlightRoute, fetchFlights, readFlightLink, saveFlightRoute, saveFlightSettings, testFlightLink,
  type AdminFlightRoute, type FlightAdminData, type FlightRouteInput } from "@/lib/adminFlightsApi";
import type { AirportOption } from "@/lib/flightsShared";
import { localDay } from "@/lib/flightsShared";
import { AdminHeader, DataList, Drawer, SearchBox, StatCard, Switch } from "@/components/admin/AdminUI";
import { ConfirmDelete, FormSection, ImagePicker, RowActions, Thumb } from "@/components/admin/CatalogKit";
import { AirportField } from "@/components/flights/AirportField";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";
import { cx } from "@/lib/cx";
import { useNotice } from "@/components/ui/Toast";
import { ConfirmDialog } from "@/components/ui/Dialog";

interface Form { origin: AirportOption | null; destination: AirportOption | null; title: string; slug: string; summary: string; description: string; tips: string; imageUrl: string; rank: string; isVisible: boolean }
const EMPTY: Form = { origin: null, destination: null, title: "", slug: "", summary: "", description: "", tips: "", imageUrl: "", rank: "0", isVisible: true };
const toForm = (r: AdminFlightRoute): Form => ({ origin: r.origin, destination: r.destination, title: r.title, slug: r.slug, summary: r.summary,
  description: r.description, tips: r.tips, imageUrl: r.imageUrl, rank: String(r.rank), isVisible: r.isVisible });
const toInput = (f: Form): FlightRouteInput => ({ originIata: f.origin?.code ?? "", destinationIata: f.destination?.code ?? "", title: f.title, slug: f.slug,
  summary: f.summary, description: f.description, tips: f.tips, imageUrl: f.imageUrl, rank: Number(f.rank) || 0, isVisible: f.isVisible });

export default function AdminFlightsPage() {
  const [data, setData] = useState<FlightAdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useNotice<{ tone: "ok" | "bad"; text: string }>();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);
  const [deleting, setDeleting] = useState<AdminFlightRoute | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [paste, setPaste] = useState("");

  useEffect(() => {
    fetchFlights().then(setData).catch((caught: Error) => setNotice({ tone: "bad", text: caught.message })).finally(() => setLoading(false));
  }, [setNotice]);

  const routes = useMemo(() => data?.routes ?? [], [data]);
  const rows = routes.filter((r) => `${r.title} ${r.originIata} ${r.destinationIata} ${r.destination.country}`.toLowerCase().includes(query.toLowerCase()));
  const set = (patch: Partial<Form>) => setEditing((c) => c && { ...c, form: { ...c.form, ...patch } });
  const open = (item?: AdminFlightRoute) => {
    setFormError(null); setPaste("");
    setEditing({ id: item?.id ?? null, form: item ? toForm(item) : { ...EMPTY, rank: String((routes.at(-1)?.rank ?? 0) + 1) } });
  };
  const replace = (saved: AdminFlightRoute) => setData((d) => d && { ...d, routes: d.routes.some((r) => r.id === saved.id) ? d.routes.map((r) => r.id === saved.id ? saved : r) : [...d.routes, saved] });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    const f = editing.form;
    if (!f.origin || !f.destination) { setFormError("Choose both airports."); return; }
    if (f.origin.code === f.destination.code) { setFormError("From and To must be different airports."); return; }
    setSaving(true); setFormError(null);
    try {
      const saved = await saveFlightRoute(editing.id, toInput(f));
      replace(saved);
      setNotice({ tone: "ok", text: editing.id ? `${saved.title} saved.` : `${saved.title} added.` });
      setEditing(null);
    } catch (caught) { setFormError((caught as Error).message); } finally { setSaving(false); }
  };
  const toggle = async (r: AdminFlightRoute, isVisible: boolean) => {
    try { replace(await saveFlightRoute(r.id, { ...toInput(toForm(r)), isVisible })); }
    catch (caught) { setNotice({ tone: "bad", text: (caught as Error).message }); }
  };
  const readPasted = async () => {
    setFormError(null);
    try {
      const found = await readFlightLink(paste);
      set({ origin: found.origin, destination: found.destination, title: editing?.form.title || found.suggestedTitle });
      setPaste("");
    } catch (caught) { setFormError((caught as Error).message); }
  };

  const form = editing?.form;
  const viewSlug = editing?.id ? routes.find((r) => r.id === editing.id)?.slug : null;

  return (
    <>
      <AdminHeader title="Flights" description="Popular routes on the Flights page, and how flight searches are sent to Booking.com. Visitors pick their own date; links are built when they click."
        actions={<>
          <SearchBox value={query} onChange={setQuery} placeholder="Search routes" />
          <a href="/flights" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2.5 text-sm font-semibold hover:border-lagoon"><ExternalLink size={15} /> View page</a>
          <Button onClick={() => open()} className="sm:ml-auto"><Plus size={17} /> Add route</Button>
        </>} />

      {notice && <Alert tone={notice.tone} className="mb-4">{notice.text}</Alert>}

      {data && <>
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <StatCard label="Routes on the website" value={routes.filter((r) => r.isVisible).length} note={`${routes.length} in total`} />
          <StatCard label="Flight searches sent (30 days)" value={data.clicks30d} note="Clicks on Continue to Booking.com" tone="clay" />
          <StatCard label="Booking.com AID" value={data.settings.aid || "Missing"} note={data.settings.aid && data.settings.bookingEnabled ? "Added to every flight search" : "Add it in Affiliate links"} tone={data.settings.aid && data.settings.bookingEnabled ? "palm" : "warn"} />
        </div>
        <LinkSettings data={data} onSaved={(linkMode) => setData((d) => d && { ...d, settings: { ...d.settings, linkMode } })} onError={(text) => setNotice({ tone: "bad", text })} />
      </>}

      <h2 className="mb-3 mt-8 text-lg font-bold">Popular routes</h2>
      <DataList loading={loading} rows={rows} rowKey={(r) => r.id} empty="No routes yet. Add one to show it on the Flights page."
        columns={[
          { header: "Route", mobileLabel: false, cell: (r) => (
            <div className="flex items-center gap-3"><Thumb src={r.imageUrl} />
              <div className="min-w-0"><p className="font-semibold">{r.title}</p>
                <p className="truncate font-mono text-xs text-ink-faint">{r.originIata} → {r.destinationIata} · {r.destination.country}</p></div></div>) },
          { header: "Order", className: "hidden md:table-cell", cell: (r) => <span className="text-sm">{r.rank}</span> },
          { header: "On website", cell: (r) => <Switch checked={r.isVisible} label={`Show ${r.title}`} onChange={(v) => void toggle(r, v)} /> },
          { header: "Actions", mobileLabel: false, cell: (r) => <RowActions onEdit={() => open(r)} onDelete={() => setDeleting(r)} /> },
        ]} />

      <Drawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${editing.form.title || "route"}` : "Add a flight route"}>
        {form && (
          <form onSubmit={submit} className="grid gap-6" noValidate>
            <FormSection title="1 · Airports">
              {!editing?.id && (
                <Field label="Have a Booking.com flights link?" hint="Paste it and we fill in the airports. The date in the link is not used — visitors choose their own.">
                  <div className="flex gap-2">
                    <div className="relative flex-1"><Link2 size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                      <Input value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="https://booking.kayak.com/flights/CMB-BOM/…" className="py-2.5 pl-9 text-sm" /></div>
                    <Button type="button" variant="secondary" onClick={() => void readPasted()} disabled={!paste.trim()}>Use link</Button>
                  </div>
                </Field>
              )}
              <AirportField label="From" icon={<PlaneTakeoff size={17} />} value={form.origin} onChange={(origin) => set({ origin })} placeholder="City, airport or code" />
              <AirportField label="To" icon={<PlaneLanding size={17} />} value={form.destination} onChange={(destination) => set({ destination })} placeholder="City, airport or code" />
            </FormSection>

            <FormSection title="2 · What visitors see">
              <Field label="Title" hint="Leave empty to use “City to City”"><Input value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Colombo to Mumbai" /></Field>
              <Field label="Short line" hint="Shown on the route card (one sentence)"><Input value={form.summary} onChange={(e) => set({ summary: e.target.value })} maxLength={240} /></Field>
              <Field label="About the destination" hint="No prices, airlines or “direct flight” claims — those come from Booking.com"><Textarea rows={5} value={form.description} onChange={(e) => set({ description: e.target.value })} maxLength={3000} /></Field>
              <Field label="Good to know" hint="One tip per line, e.g. visa reminders"><Textarea rows={4} value={form.tips} onChange={(e) => set({ tips: e.target.value })} maxLength={1500} /></Field>
              <ImagePicker label="Destination photo" value={form.imageUrl} onChange={(imageUrl) => set({ imageUrl })} />
            </FormSection>

            <FormSection title="3 · Website">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Order" hint="Lower comes first"><Input type="number" min={0} value={form.rank} onChange={(e) => set({ rank: e.target.value })} /></Field>
                <Field label="Page address" hint="Leave empty to create from the title"><Input value={form.slug} onChange={(e) => set({ slug: e.target.value })} placeholder="colombo-to-mumbai" /></Field>
              </div>
              <label className="flex items-center gap-3 text-sm font-semibold"><Switch checked={form.isVisible} label="Show on website" onChange={(isVisible) => set({ isVisible })} /> Show on the website</label>
              {viewSlug && <a href={`/flights/${viewSlug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline"><ExternalLink size={14} /> View page</a>}
            </FormSection>

            {formError && <Alert>{formError}</Alert>}
            <div className="sticky bottom-0 -mx-6 flex gap-2 border-t border-line bg-mist px-6 py-4 md:-mx-8 md:px-8">
              <Button type="submit" size="lg" disabled={saving} className="flex-1">{saving && <Spinner />} {editing?.id ? "Save changes" : "Add route"}</Button>
              <Button type="button" variant="ghost" size="lg" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        )}
      </Drawer>

      {deleting && (
        <ConfirmDelete name={deleting.title} detail="It will be removed from the Flights page. To keep it for later, hide it instead."
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try { await deleteFlightRoute(deleting.id); setData((d) => d && { ...d, routes: d.routes.filter((r) => r.id !== deleting.id) }); setNotice({ tone: "ok", text: `${deleting.title} deleted.` }); }
            catch (caught) { setNotice({ tone: "bad", text: (caught as Error).message }); }
            setDeleting(null);
          }} />
      )}
    </>
  );
}

/** How a flight search carries our tracking, plus a test to see the exact link. */
function LinkSettings({ data, onSaved, onError }: { data: FlightAdminData; onSaved: (mode: "direct" | "cj") => void; onError: (text: string) => void }) {
  const [mode, setMode] = useState(data.settings.linkMode);
  const [busy, setBusy] = useState(false);
  const [test, setTest] = useState({ from: "LON", to: "CMB", date: localDay(30) });
  const [result, setResult] = useState<{ url: string; tracked: boolean; missing: string[] } | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const ready = Boolean(data.settings.aid) && data.settings.bookingEnabled;

  const [asking, setAsking] = useState(false);
  const save = async (next: "direct" | "cj", confirmed = false) => {
    if (next === "cj" && !confirmed) { setAsking(true); return; }
    setAsking(false);
    setBusy(true);
    try { await saveFlightSettings(next); setMode(next); onSaved(next); setResult(null); } catch (caught) { onError((caught as Error).message); } finally { setBusy(false); }
  };
  const run = async (event: React.FormEvent) => {
    event.preventDefault(); setTestError(null); setResult(null);
    try { setResult(await testFlightLink(test.from.trim().toUpperCase(), test.to.trim().toUpperCase(), test.date)); } catch (caught) { setTestError((caught as Error).message); }
  };

  return (
    <section className="rounded-2xl border border-line bg-white p-5 md:p-6">
      <ConfirmDialog open={asking} title="Switch flight links to the CJ deep link?" confirmLabel="Switch to CJ link" onCancel={() => setAsking(false)} onConfirm={() => void save("cj", true)}>
        Only do this after Booking.com or CJ confirm that CJ deep links work for booking.kayak.com flight searches, and a test click shows in your dashboard. Otherwise flight clicks may not earn commission.
      </ConfirmDialog>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold"><Plane size={18} className="text-lagoon" /> Booking.com flight links</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-soft">One-way, 1 adult, Economy — the format tested by Booking.com. Return trips and passenger options stay off until Booking.com confirms them.</p>
        </div>
        {ready
          ? <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-3 py-1.5 text-xs font-bold text-ok"><CheckCircle2 size={14} /> Tracking on</span>
          : <Link href="/admin/affiliate" className="inline-flex items-center gap-1.5 rounded-full bg-bad-soft px-3 py-1.5 text-xs font-bold text-bad"><TriangleAlert size={14} /> Add the Booking.com AID</Link>}
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2" role="radiogroup" aria-label="Link format">
        {([
          { id: "direct", title: "Guide format — AID only (recommended)", text: "booking.kayak.com/flights/…&aid=…  This is the tested format from the engineer guide. The PID is not added." },
          { id: "cj", title: "CJ deep link — PID + AID", text: "The same search wrapped in our CJ link. Use only after Booking.com/CJ confirm it for flights and a test booking shows in your dashboard." },
        ] as const).map((option) => (
          <button key={option.id} type="button" role="radio" aria-checked={mode === option.id} disabled={busy || mode === option.id} onClick={() => void save(option.id)}
            className={cx("rounded-xl border p-4 text-left transition", mode === option.id ? "border-lagoon bg-lagoon-soft ring-2 ring-lagoon/20" : "border-line hover:border-lagoon/50")}>
            <p className="flex items-center gap-2 text-sm font-bold"><span className={cx("grid size-4 place-items-center rounded-full border-2", mode === option.id ? "border-lagoon" : "border-line")}>{mode === option.id && <span className="size-2 rounded-full bg-lagoon" />}</span>{option.title}</p>
            <p className="mt-1.5 text-xs text-ink-soft">{option.text}</p>
          </button>
        ))}
      </div>

      <form onSubmit={run} className="mt-5 grid gap-3 rounded-xl bg-mist p-4 sm:grid-cols-[6rem_6rem_10rem_auto] sm:items-end">
        <Field label="From"><Input value={test.from} maxLength={3} onChange={(e) => setTest({ ...test, from: e.target.value })} className="py-2.5 font-mono uppercase" /></Field>
        <Field label="To"><Input value={test.to} maxLength={3} onChange={(e) => setTest({ ...test, to: e.target.value })} className="py-2.5 font-mono uppercase" /></Field>
        <Field label="Date"><Input type="date" value={test.date} onChange={(e) => setTest({ ...test, date: e.target.value })} className="py-2.5" /></Field>
        <Button type="submit" variant="secondary" className="sm:justify-self-start">Test a search</Button>
        {testError && <p className="text-sm font-semibold text-bad sm:col-span-4">{testError}</p>}
        {result && (
          <div className="min-w-0 sm:col-span-4">
            <p className="text-xs font-semibold text-ink-faint">Visitors with this search are sent to{result.tracked ? "" : " (not tracked: " + result.missing.join(", ") + ")"}:</p>
            <a href={result.url} target="_blank" rel="noreferrer" className="mt-1 block break-all rounded-lg bg-white p-3 font-mono text-xs text-lagoon-deep ring-1 ring-line hover:underline">{result.url}</a>
            <p className="mt-2 text-xs text-ink-faint">Opening a page doesn&apos;t prove commission. Check a test click in your Booking.com / CJ dashboard.</p>
          </div>
        )}
      </form>
    </section>
  );
}
