"use client";

import { Suspense, useMemo, useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ExternalLink, Plus } from "lucide-react";
import { deleteTravelItem, saveHotel, setTravelVisibility, type AdminHotel } from "@/lib/adminTravelApi";
import { AdminHeader, DataList, Drawer, SearchBox, Switch, Tabs } from "@/components/admin/AdminUI";
import { ConfirmDelete, FormSection, Pill, RowActions, Thumb } from "@/components/admin/CatalogKit";
import { DestinationPicker, ImageListField, PartnerLinkField, useTravelCatalog } from "@/components/admin/TravelKit";
import { HotelGoogleMatch } from "@/components/admin/GooglePhotos";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";

const EMPTY = { name: "", slug: "", destinationIds: [] as string[], area: "", description: "", whySelected: "", stars: "", tier: "",
  bookingScore: "", bookingReviews: "", agodaScore: "", agodaReviews: "", bookingUrl: "", agodaUrl: "", websiteUrl: "",
  images: [] as string[], latitude: "", longitude: "", rank: "0", isVisible: true, reviewNote: "", lastCheckedAt: "" };
type Form = typeof EMPTY;
type Filter = "all" | "shown" | "hidden" | "review" | "nophoto" | "google";
const s = (v: number | null | undefined) => v == null ? "" : String(v);
const toForm = (h: AdminHotel): Form => ({ name: h.name, slug: h.slug, destinationIds: h.destinationIds, area: h.area, description: h.description,
  whySelected: h.whySelected, stars: s(h.stars), tier: h.tier, bookingScore: s(h.bookingScore), bookingReviews: s(h.bookingReviews),
  agodaScore: s(h.agodaScore), agodaReviews: s(h.agodaReviews), bookingUrl: h.bookingUrl, agodaUrl: h.agodaUrl, websiteUrl: h.websiteUrl,
  images: h.images, latitude: s(h.latitude), longitude: s(h.longitude), rank: String(h.rank), isVisible: h.isVisible, reviewNote: h.reviewNote,
  lastCheckedAt: h.lastCheckedAt ? h.lastCheckedAt.slice(0, 10) : "" });
const PAGE = 50;

export default function AdminHotelsPage() {
  return <Suspense><AdminHotels /></Suspense>;
}

function AdminHotels() {
  const params = useSearchParams();
  const catalog = useTravelCatalog();
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState(params.get("destination") ?? "");
  const [filter, setFilter] = useState<Filter>(() => (["all", "shown", "hidden", "review", "nophoto", "google"] as string[]).includes(params.get("filter") ?? "") ? params.get("filter") as Filter : "all");
  const [limit, setLimit] = useState(PAGE);
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);
  const [deleting, setDeleting] = useState<AdminHotel | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const all = useMemo(() => catalog.data?.hotels ?? [], [catalog.data]);
  const places = catalog.data?.destinations ?? [];
  const placeName = (id: string) => places.find((p) => p.id === id)?.name ?? "—";
  const scoped = all.filter((h) => !place || h.destinationIds.includes(place));
  const rows = scoped
    .filter((h) => `${h.name} ${h.area} ${h.tier} ${h.destinationIds.map(placeName).join(" ")}`.toLowerCase().includes(query.toLowerCase()))
    .filter((h) => filter === "all" || (filter === "shown" ? h.isVisible : filter === "hidden" ? !h.isVisible : filter === "review" ? Boolean(h.reviewNote) : filter === "google" ? h.googleStatus === "check" : h.images.length === 0 && h.googleStatus !== "matched"));

  const set = (patch: Partial<Form>) => setEditing((c) => c && { ...c, form: { ...c.form, ...patch } });
  const open = (item?: AdminHotel) => { setFormError(null); setEditing({ id: item?.id ?? null, form: item ? toForm(item) : { ...EMPTY, destinationIds: place ? [place] : [] } }); };

  // Overview → "Add …" opens the empty form straight away.
  const openedNew = useRef(false);
  useEffect(() => {
    if (openedNew.current || params.get("new") !== "1" || !catalog.data) return;
    openedNew.current = true;
    open();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog.data, params]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true); setFormError(null);
    try {
      const saved = await saveHotel(editing.id, { ...editing.form, lastCheckedAt: editing.form.lastCheckedAt || null });
      catalog.setData((d) => d && { ...d, hotels: editing.id ? d.hotels.map((h) => h.id === saved.id ? saved : h) : [saved, ...d.hotels] });
      catalog.setNotice({ tone: "ok", text: editing.id ? `${saved.name} saved.` : `${saved.name} added.` });
      setEditing(null);
    } catch (caught) { setFormError((caught as Error).message); } finally { setSaving(false); }
  };
  const toggle = async (h: AdminHotel, isVisible: boolean) => {
    try { await setTravelVisibility("hotels", h.id, isVisible); catalog.setData((d) => d && { ...d, hotels: d.hotels.map((x) => x.id === h.id ? { ...x, isVisible } : x) }); }
    catch (caught) { catalog.setNotice({ tone: "bad", text: (caught as Error).message }); }
  };

  const form = editing?.form;
  const chosen = Boolean(form?.destinationIds.length);
  const viewSlug = editing?.id ? all.find((h) => h.id === editing.id)?.slug : null;

  return (
    <>
      <AdminHeader title="Hotels" description="Stays shown on the Hotels pages and inside each destination. Booking buttons use our commission links automatically."
        actions={<>
          <SearchBox value={query} onChange={(v) => { setQuery(v); setLimit(PAGE); }} placeholder="Search hotels" />
          <Select value={place} onChange={(e) => { setPlace(e.target.value); setLimit(PAGE); }} aria-label="Destination" className="py-2.5 text-sm sm:w-60!">
            <option value="">All destinations</option>
            {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          <Button onClick={() => open()} className="sm:ml-auto"><Plus size={17} /> Add hotel</Button>
        </>} />

      <Tabs value={filter} onChange={(f) => { setFilter(f); setLimit(PAGE); }} items={[
        { id: "all", label: "All", count: scoped.length },
        { id: "shown", label: "On website", count: scoped.filter((h) => h.isVisible).length },
        { id: "hidden", label: "Hidden", count: scoped.filter((h) => !h.isVisible).length },
        { id: "review", label: "Needs checking", count: scoped.filter((h) => h.reviewNote).length },
        { id: "nophoto", label: "No photos", count: scoped.filter((h) => !h.images.length && h.googleStatus !== "matched").length },
        { id: "google", label: "Google match to check", count: scoped.filter((h) => h.googleStatus === "check").length },
      ]} />

      {catalog.error && <Alert className="mb-4">{catalog.error}</Alert>}
      {catalog.notice && <Alert tone={catalog.notice.tone} className="mb-4">{catalog.notice.text}</Alert>}

      <DataList loading={catalog.loading} rows={rows.slice(0, limit)} rowKey={(r) => r.id} empty="No hotels match."
        columns={[
          { header: "Hotel", mobileLabel: false, cell: (r) => (
            <div className="flex items-center gap-3"><Thumb src={r.images[0] ?? ""} />
              <div className="min-w-0"><p className="font-semibold">{r.name}</p><p className="max-w-[20rem] truncate text-xs text-ink-faint">{[r.area, r.tier, r.stars ? `${r.stars}★` : ""].filter(Boolean).join(" · ")}</p>
                {r.reviewNote && <p className="mt-0.5 line-clamp-1 max-w-sm text-xs text-warn" title={r.reviewNote}>⚠ {r.reviewNote}</p>}</div></div>) },
          { header: "Destination", cell: (r) => <span className="text-sm">{r.destinationIds.map(placeName).join(", ")}</span> },
          { header: "Score", className: "hidden xl:table-cell", cell: (r) => <span className="whitespace-nowrap text-sm">{r.bookingScore ?? r.agodaScore ?? "—"}</span> },
          { header: "Links", cell: (r) => <div className="flex gap-1">{r.bookingUrl && <Pill tone="ok">Booking</Pill>}{r.agodaUrl && <Pill tone="ok">Agoda</Pill>}{r.websiteUrl && <Pill>Website</Pill>}{!r.bookingUrl && !r.agodaUrl && !r.websiteUrl && <Pill tone="warn">None</Pill>}</div> },
          { header: "On website", cell: (r) => <Switch checked={r.isVisible} label={`Show ${r.name}`} onChange={(v) => void toggle(r, v)} /> },
          { header: "Actions", mobileLabel: false, cell: (r) => <RowActions onEdit={() => open(r)} onDelete={() => setDeleting(r)} /> },
        ]} />
      {rows.length > limit && <div className="mt-4 text-center"><Button variant="secondary" onClick={() => setLimit((n) => n + PAGE)}>Show more ({rows.length - limit} left)</Button></div>}

      <Drawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${editing.form.name || "hotel"}` : "Add a hotel"}>
        {form && (
          <form onSubmit={submit} className="grid gap-6" noValidate>
            <FormSection title="1 · Destination">
              <DestinationPicker options={places} value={form.destinationIds} onChange={(destinationIds) => set({ destinationIds })} />
              {!chosen && <p className="text-xs text-ink-faint">Choose where this hotel is first.</p>}
            </FormSection>

            {chosen && <>
              <FormSection title="2 · Booking links">
                <PartnerLinkField label="Booking.com link" kind="hotel" value={form.bookingUrl} exceptId={editing?.id} onChange={(bookingUrl) => set({ bookingUrl })}
                  onSuggest={(sg) => set({ name: form.name || sg.name, destinationIds: form.destinationIds.length ? form.destinationIds : sg.destinationId ? [sg.destinationId] : [] })} />
                <PartnerLinkField label="Agoda link" kind="hotel" value={form.agodaUrl} exceptId={editing?.id} onChange={(agodaUrl) => set({ agodaUrl })}
                  onSuggest={(sg) => set({ name: form.name || sg.name })} />
                <Field label="Official website" hint="Only for places not on Booking.com or Agoda (no commission)">
                  <Input value={form.websiteUrl} onChange={(e) => set({ websiteUrl: e.target.value })} placeholder="https://…" />
                </Field>
              </FormSection>

              <FormSection title="3 · Details">
                <Field label="Hotel name"><Input value={form.name} onChange={(e) => set({ name: e.target.value })} required /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Area / location"><Input value={form.area} onChange={(e) => set({ area: e.target.value })} placeholder="Near Sigiriya Rock" /></Field>
                  <Field label="Style">
                    <Select value={form.tier} onChange={(e) => set({ tier: e.target.value })}>
                      <option value="">Not set</option>{["Luxury", "Boutique", "Mid-range", "Budget"].map((t) => <option key={t}>{t}</option>)}
                    </Select>
                  </Field>
                </div>
                <Field label="Stars"><Select value={form.stars} onChange={(e) => set({ stars: e.target.value })}><option value="">Not rated</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} stars</option>)}</Select></Field>
                <Field label="Why we picked it" hint="Shown on the page — one or two sentences for travellers"><Textarea value={form.whySelected} onChange={(e) => set({ whySelected: e.target.value })} /></Field>
                <Field label="About the stay"><Textarea rows={5} value={form.description} onChange={(e) => set({ description: e.target.value })} /></Field>
              </FormSection>

              <FormSection title="4 · Guest scores (from the partner pages)">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Booking.com score /10"><Input inputMode="decimal" value={form.bookingScore} onChange={(e) => set({ bookingScore: e.target.value })} /></Field>
                  <Field label="Booking.com reviews"><Input inputMode="numeric" value={form.bookingReviews} onChange={(e) => set({ bookingReviews: e.target.value })} /></Field>
                  <Field label="Agoda score /10"><Input inputMode="decimal" value={form.agodaScore} onChange={(e) => set({ agodaScore: e.target.value })} /></Field>
                  <Field label="Agoda reviews"><Input inputMode="numeric" value={form.agodaReviews} onChange={(e) => set({ agodaReviews: e.target.value })} /></Field>
                </div>
                <Field label="Last checked"><Input type="date" value={form.lastCheckedAt} onChange={(e) => set({ lastCheckedAt: e.target.value })} /></Field>
              </FormSection>

              <FormSection title="5 · Photos">
                <ImageListField value={form.images} onChange={(images) => set({ images })} />
                {editing?.id && (() => {
                  const current = all.find((h) => h.id === editing.id);
                  return current ? (
                    <Field label="Google Maps photos" hint="Shown when no photos are added above">
                      <HotelGoogleMatch hotel={current} onChange={(updated) => catalog.setData((d) => d && { ...d, hotels: d.hotels.map((h) => h.id === updated.id ? updated : h) })} />
                    </Field>
                  ) : null;
                })()}
              </FormSection>

              <FormSection title="6 · Website">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Map latitude" hint="e.g. 7.9570 — used for the map and for what is nearby"><Input inputMode="decimal" value={form.latitude} onChange={(e) => set({ latitude: e.target.value })} placeholder="7.9570" /></Field>
                  <Field label="Map longitude" hint="e.g. 80.7603 — leave both empty to use the destination"><Input inputMode="decimal" value={form.longitude} onChange={(e) => set({ longitude: e.target.value })} placeholder="80.7603" /></Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Order in destination" hint="Lower comes first"><Input type="number" min={0} value={form.rank} onChange={(e) => set({ rank: e.target.value })} /></Field>
                  <Field label="Page address" hint="Leave empty to create from the name"><Input value={form.slug} onChange={(e) => set({ slug: e.target.value })} placeholder="cinnamon-lodge" /></Field>
                </div>
                <Field label="Note for admins" hint="Not shown on the website"><Textarea value={form.reviewNote} onChange={(e) => set({ reviewNote: e.target.value })} /></Field>
                <label className="flex items-center gap-3 text-sm font-semibold"><Switch checked={form.isVisible} label="Show on website" onChange={(isVisible) => set({ isVisible })} /> Show on the website</label>
                {viewSlug && <a href={`/hotels/${viewSlug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline"><ExternalLink size={14} /> View page</a>}
              </FormSection>
            </>}

            {formError && <Alert>{formError}</Alert>}
            <div className="sticky bottom-0 -mx-6 flex gap-2 border-t border-line bg-mist px-6 py-4 md:-mx-8 md:px-8">
              <Button type="submit" size="lg" disabled={saving || !chosen} className="flex-1">{saving && <Spinner />} {editing?.id ? "Save changes" : "Add hotel"}</Button>
              <Button type="button" variant="ghost" size="lg" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        )}
      </Drawer>

      {deleting && (
        <ConfirmDelete name={deleting.name} detail="It will be removed from the website and from every destination. To keep it for later, hide it instead."
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try { await deleteTravelItem("hotels", deleting.id); catalog.setData((d) => d && { ...d, hotels: d.hotels.filter((h) => h.id !== deleting.id) }); catalog.setNotice({ tone: "ok", text: `${deleting.name} deleted.` }); }
            catch (caught) { catalog.setNotice({ tone: "bad", text: (caught as Error).message }); }
            setDeleting(null);
          }} />
      )}
    </>
  );
}
