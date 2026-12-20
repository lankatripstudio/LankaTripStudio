"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CarFront, CheckCircle2, ExternalLink, Link2, Plus, TriangleAlert } from "lucide-react";
import { deleteCar, fetchCars, readCarLink, saveCar, saveCarLinkMode, setCarVisibility, testCarLink, type AdminCar, type CarAdminData } from "@/lib/adminCarsApi";
import { AdminHeader, DataList, Drawer, SearchBox, StatCard, Switch, Tabs } from "@/components/admin/AdminUI";
import { ConfirmDelete, FormSection, ImagePicker, Pill, RowActions, Thumb } from "@/components/admin/CatalogKit";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";
import { cx } from "@/lib/cx";
import { useNotice } from "@/components/ui/Toast";

const EMPTY = { cityId: "", link: "", name: "", slug: "", category: "Car", carClass: "", seats: "", bags: "", transmission: "Automatic",
  supplier: "", pickupPoint: "", imageUrl: "", note: "", rank: "0", isVisible: true };
type Form = typeof EMPTY;
const s = (v: number | null) => v == null ? "" : String(v);
const toForm = (c: AdminCar): Form => ({ cityId: c.cityId, link: "", name: c.name, slug: c.slug, category: c.category, carClass: c.carClass, seats: s(c.seats),
  bags: s(c.bags), transmission: c.transmission, supplier: c.supplier, pickupPoint: c.pickupPoint, imageUrl: c.imageUrl, note: c.note, rank: String(c.rank), isVisible: c.isVisible });
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

export default function AdminCarsPage() {
  const [data, setData] = useState<CarAdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useNotice<{ tone: "ok" | "bad"; text: string }>();
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState("");
  const [filter, setFilter] = useState<"all" | "shown" | "hidden">("all");
  const [editing, setEditing] = useState<{ id: string | null; form: Form; read?: string } | null>(null);
  const [deleting, setDeleting] = useState<AdminCar | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    fetchCars().then(setData).catch((caught: Error) => setNotice({ tone: "bad", text: caught.message })).finally(() => setLoading(false));
  }, [setNotice]);

  const cars = useMemo(() => data?.cars ?? [], [data]);
  const places = data?.destinations ?? [];
  const usedPlaces = places.filter((p) => cars.some((c) => c.cityId === p.id));
  const scoped = cars.filter((c) => !place || c.cityId === place);
  const rows = scoped.filter((c) => filter === "all" || (filter === "shown" ? c.isVisible : !c.isVisible))
    .filter((c) => `${c.name} ${c.cityName} ${c.category} ${c.supplier} ${c.pickupPoint}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.cityName.localeCompare(b.cityName) || a.rank - b.rank);

  const set = (patch: Partial<Form>) => setEditing((c) => c && { ...c, form: { ...c.form, ...patch } });
  const open = (item?: AdminCar) => { setFormError(null); setEditing({ id: item?.id ?? null, form: item ? toForm(item) : { ...EMPTY, cityId: place } }); };
  const replace = (saved: AdminCar) => setData((d) => d && { ...d, cars: d.cars.some((c) => c.id === saved.id) ? d.cars.map((c) => c.id === saved.id ? saved : c) : [...d.cars, saved] });

  const readLink = async (link: string) => {
    if (!link.trim()) return;
    try {
      const found = await readCarLink(link);
      setEditing((c) => c && { ...c, read: `Pick-up place: ${found.name}${found.vehicleId ? ` · car offer ${found.vehicleId}` : " · all cars (no single car in this link)"}`,
        form: { ...c.form, cityId: c.form.cityId || found.suggestedCityId || "" } });
      setFormError(null);
    } catch (caught) { setFormError((caught as Error).message); setEditing((c) => c && { ...c, read: undefined }); }
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true); setFormError(null);
    try {
      const saved = await saveCar(editing.id, editing.form);
      replace(saved);
      setNotice({ tone: "ok", text: editing.id ? `${saved.name} saved.` : `${saved.name} added to ${saved.cityName}.` });
      setEditing(null);
    } catch (caught) { setFormError((caught as Error).message); } finally { setSaving(false); }
  };
  const toggle = async (c: AdminCar, isVisible: boolean) => {
    try { await setCarVisibility(c.id, isVisible); setData((d) => d && { ...d, cars: d.cars.map((x) => x.id === c.id ? { ...x, isVisible } : x) }); }
    catch (caught) { setNotice({ tone: "bad", text: (caught as Error).message }); }
  };

  const form = editing?.form;
  const current = editing?.id ? cars.find((c) => c.id === editing.id) : null;

  return (
    <>
      <AdminHeader title="Car rental" description="Cars, vans and 4x4s on the Car rental page and on each destination page. Visitors choose their dates; the Booking.com link is built when they click."
        actions={<>
          <SearchBox value={query} onChange={setQuery} placeholder="Search cars" />
          <Select value={place} onChange={(e) => setPlace(e.target.value)} aria-label="Destination" className="py-2.5 text-sm sm:w-56!">
            <option value="">All destinations</option>
            {usedPlaces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          <Button onClick={() => open()} className="sm:ml-auto"><Plus size={17} /> Add car</Button>
        </>} />

      {notice && <Alert tone={notice.tone} className="mb-4">{notice.text}</Alert>}

      {data && <>
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <StatCard label="Cars on the website" value={cars.filter((c) => c.isVisible).length} note={`${usedPlaces.length} destinations`} />
          <StatCard label="“Check price” clicks (30 days)" value={data.clicks30d} note="Visitors sent to Booking.com" tone="clay" />
          <StatCard label="Booking.com AID" value={data.settings.aid || "Missing"} note={data.settings.aid && data.settings.bookingEnabled ? "Added to every car link" : "Add it in Affiliate links"} tone={data.settings.aid && data.settings.bookingEnabled ? "palm" : "warn"} />
        </div>
        <LinkSettings data={data} onSaved={(linkMode) => setData((d) => d && { ...d, settings: { ...d.settings, linkMode } })} onError={(text) => setNotice({ tone: "bad", text })} />
      </>}

      <div className="mt-8"><Tabs value={filter} onChange={setFilter} items={[
        { id: "all", label: "All", count: scoped.length },
        { id: "shown", label: "On website", count: scoped.filter((c) => c.isVisible).length },
        { id: "hidden", label: "Hidden", count: scoped.filter((c) => !c.isVisible).length },
      ]} /></div>

      <DataList loading={loading} rows={rows} rowKey={(r) => r.id} empty="No cars match."
        columns={[
          { header: "Car", mobileLabel: false, cell: (r) => (
            <div className="flex items-center gap-3"><Thumb src={r.imageUrl} />
              <div className="min-w-0"><p className="font-semibold">{r.name}</p>
                <p className="max-w-[20rem] truncate text-xs text-ink-faint">{[r.carClass, r.seats ? `${r.seats} seats` : "", r.supplier].filter(Boolean).join(" · ")}</p></div></div>) },
          { header: "Destination", cell: (r) => <span className="text-sm">{r.cityName}</span> },
          { header: "Type", className: "hidden xl:table-cell", cell: (r) => <Pill>{r.category}</Pill> },
          { header: "Order", className: "hidden md:table-cell", cell: (r) => <span className="text-sm">{r.rank}</span> },
          { header: "On website", cell: (r) => <Switch checked={r.isVisible} label={`Show ${r.name}`} onChange={(v) => void toggle(r, v)} /> },
          { header: "Actions", mobileLabel: false, cell: (r) => <RowActions onEdit={() => open(r)} onDelete={() => setDeleting(r)} /> },
        ]} />

      <Drawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${editing.form.name || "car"}` : "Add a car"}>
        {form && (
          <form onSubmit={submit} className="grid gap-6" noValidate>
            <FormSection title="1 · Booking.com link">
              <Field label={editing?.id ? "Replace the Booking.com link (optional)" : "Booking.com car link"} hint="From cars.booking.com — the dates in it are not used">
                <div className="relative"><Link2 size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
                  <Input value={form.link} onChange={(e) => set({ link: e.target.value })} onBlur={(e) => void readLink(e.target.value)} placeholder="https://cars.booking.com/package/deal/…" className="py-2.5 pl-9 text-sm" /></div>
              </Field>
              {editing?.read && <p className="flex items-center gap-1.5 text-xs font-semibold text-ok"><CheckCircle2 size={14} /> {editing.read}</p>}
              {current && !form.link && <p className="text-xs text-ink-faint">Current pick-up place: {current.pickupName}{current.vehicleId ? ` · car offer ${current.vehicleId}` : ""}</p>}
              <Field label="Destination" hint="The car shows on this destination's page">
                <Select value={form.cityId} onChange={(e) => set({ cityId: e.target.value })}>
                  <option value="">Choose…</option>
                  {places.map((p) => <option key={p.id} value={p.id}>{p.name}{p.isVisible ? "" : " (hidden)"}</option>)}
                </Select>
              </Field>
            </FormSection>

            <FormSection title="2 · The car (as shown on Booking.com)">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Car name"><Input value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Toyota Axio" /></Field>
                <Field label="Type"><Select value={form.category} onChange={(e) => set({ category: e.target.value })}>{(data?.categories ?? []).map((c) => <option key={c}>{c}</option>)}</Select></Field>
              </div>
              <Field label="Size" hint="Shown as “or similar …”"><Input value={form.carClass} onChange={(e) => set({ carClass: e.target.value })} placeholder="small car, SUV, people carrier…" /></Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Seats"><Input inputMode="numeric" value={form.seats} onChange={(e) => set({ seats: e.target.value })} /></Field>
                <Field label="Bags"><Input inputMode="numeric" value={form.bags} onChange={(e) => set({ bags: e.target.value })} /></Field>
                <Field label="Gearbox"><Select value={form.transmission} onChange={(e) => set({ transmission: e.target.value })}><option value="">—</option><option>Automatic</option><option>Manual</option></Select></Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Rental company"><Input value={form.supplier} onChange={(e) => set({ supplier: e.target.value })} placeholder="Europcar" /></Field>
                <Field label="Pick-up point"><Input value={form.pickupPoint} onChange={(e) => set({ pickupPoint: e.target.value })} placeholder="Colombo Downtown" /></Field>
              </div>
              <ImagePicker label="Car photo" value={form.imageUrl} onChange={(imageUrl) => set({ imageUrl })} />
            </FormSection>

            <FormSection title="3 · Website">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Order" hint="Lower comes first"><Input type="number" min={0} value={form.rank} onChange={(e) => set({ rank: e.target.value })} /></Field>
                <Field label="Page address" hint="Leave empty to create"><Input value={form.slug} onChange={(e) => set({ slug: e.target.value })} /></Field>
              </div>
              <Field label="Note for admins" hint="Not shown on the website"><Textarea value={form.note} onChange={(e) => set({ note: e.target.value })} /></Field>
              <label className="flex items-center gap-3 text-sm font-semibold"><Switch checked={form.isVisible} label="Show on website" onChange={(isVisible) => set({ isVisible })} /> Show on the website</label>
              {current && <TestLink car={current} />}
            </FormSection>

            {formError && <Alert>{formError}</Alert>}
            <div className="sticky bottom-0 -mx-6 flex gap-2 border-t border-line bg-mist px-6 py-4 md:-mx-8 md:px-8">
              <Button type="submit" size="lg" disabled={saving} className="flex-1">{saving && <Spinner />} {editing?.id ? "Save changes" : "Add car"}</Button>
              <Button type="button" variant="ghost" size="lg" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        )}
      </Drawer>

      {deleting && (
        <ConfirmDelete name={`${deleting.name} (${deleting.cityName})`} detail="It will be removed from the website. To keep it for later, hide it instead."
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try { await deleteCar(deleting.id); setData((d) => d && { ...d, cars: d.cars.filter((c) => c.id !== deleting.id) }); setNotice({ tone: "ok", text: `${deleting.name} deleted.` }); }
            catch (caught) { setNotice({ tone: "bad", text: (caught as Error).message }); }
            setDeleting(null);
          }} />
      )}
    </>
  );
}

function TestLink({ car }: { car: AdminCar }) {
  const [result, setResult] = useState<{ url: string; tracked: boolean; missing: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setError(null);
    try { setResult(await testCarLink(car.id, `${day(30)}T10:00`, `${day(33)}T10:00`)); } catch (caught) { setError((caught as Error).message); }
  };
  return (
    <div className="rounded-xl bg-white p-3 ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">Test the link (3 days, a month from now)</p>
        <Button type="button" variant="secondary" size="sm" onClick={() => void run()}>Test</Button>
      </div>
      {error && <p className="mt-2 text-xs font-semibold text-bad">{error}</p>}
      {result && <>
        <a href={result.url} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-lagoon hover:underline"><ExternalLink size={13} /> Open on Booking.com{result.tracked ? " (tracked)" : ` (not tracked: ${result.missing.join(", ")})`}</a>
        <p className="mt-1 text-[0.7rem] text-ink-faint">Opening a page doesn&apos;t prove commission — check a test click in your Booking.com / CJ dashboard.</p>
      </>}
    </div>
  );
}

function LinkSettings({ data, onSaved, onError }: { data: CarAdminData; onSaved: (mode: "cj" | "direct") => void; onError: (text: string) => void }) {
  const [mode, setMode] = useState(data.settings.linkMode);
  const [busy, setBusy] = useState(false);
  const ready = Boolean(data.settings.aid) && data.settings.bookingEnabled && (mode === "direct" || data.settings.pidSet);
  const save = async (next: "cj" | "direct") => {
    setBusy(true);
    try { await saveCarLinkMode(next); setMode(next); onSaved(next); } catch (caught) { onError((caught as Error).message); } finally { setBusy(false); }
  };
  return (
    <section className="rounded-2xl border border-line bg-white p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold"><CarFront size={18} className="text-lagoon" /> Booking.com car links</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-soft">Each car keeps the pick-up place and car offer from its Booking.com link. When a visitor clicks “Check price”, we add their dates and our tracking.</p>
        </div>
        {ready
          ? <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-soft px-3 py-1.5 text-xs font-bold text-ok"><CheckCircle2 size={14} /> Tracking on</span>
          : <Link href="/admin/affiliate" className="inline-flex items-center gap-1.5 rounded-full bg-bad-soft px-3 py-1.5 text-xs font-bold text-bad"><TriangleAlert size={14} /> Check PID / AID</Link>}
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-2" role="radiogroup" aria-label="Link format">
        {([
          { id: "cj", title: "CJ link — PID + AID (recommended)", text: "The car link wrapped in our CJ link, the same way hotel links work." },
          { id: "direct", title: "Direct link — AID only", text: "cars.booking.com with aid= added. Use only if Booking.com asks you to." },
        ] as const).map((option) => (
          <button key={option.id} type="button" role="radio" aria-checked={mode === option.id} disabled={busy || mode === option.id} onClick={() => void save(option.id)}
            className={cx("rounded-xl border p-4 text-left transition", mode === option.id ? "border-lagoon bg-lagoon-soft ring-2 ring-lagoon/20" : "border-line hover:border-lagoon/50")}>
            <p className="flex items-center gap-2 text-sm font-bold"><span className={cx("grid size-4 place-items-center rounded-full border-2", mode === option.id ? "border-lagoon" : "border-line")}>{mode === option.id && <span className="size-2 rounded-full bg-lagoon" />}</span>{option.title}</p>
            <p className="mt-1.5 text-xs text-ink-soft">{option.text}</p>
          </button>
        ))}
      </div>
    </section>
  );
}
