"use client";

import { Suspense, useMemo, useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { ExternalLink, Plus } from "lucide-react";
import { deleteTravelItem, saveTour, setTravelVisibility, type AdminTour } from "@/lib/adminTravelApi";
import { AdminHeader, DataList, Drawer, SearchBox, Switch, Tabs } from "@/components/admin/AdminUI";
import { ConfirmDelete, FormSection, Pill, RowActions, Thumb } from "@/components/admin/CatalogKit";
import { DestinationPicker, ImageListField, PartnerLinkField, useTravelCatalog } from "@/components/admin/TravelKit";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";

const EMPTY = { title: "", slug: "", destinationIds: [] as string[], summary: "", description: "", whySelected: "", important: "", interest: "",
  tags: "", duration: "", rating: "", reviewCount: "", priceFromUsd: "", partnerUrl: "", images: [] as string[], latitude: "", longitude: "",
  rank: "0", isVisible: true, reviewNote: "", lastCheckedAt: "" };
type Form = typeof EMPTY;
type Filter = "all" | "shown" | "hidden" | "review" | "nophoto";
const s = (v: number | null | undefined) => v == null ? "" : String(v);
const toForm = (t: AdminTour): Form => ({ title: t.title, slug: t.slug, destinationIds: t.destinationIds, summary: t.summary, description: t.description,
  whySelected: t.whySelected, important: t.important, interest: t.interest, tags: t.tags.join(", "), duration: t.duration, rating: s(t.rating),
  reviewCount: s(t.reviewCount), priceFromUsd: s(t.priceFromUsd), partnerUrl: t.partnerUrl, images: t.images, latitude: s(t.latitude), longitude: s(t.longitude),
  rank: String(t.rank), isVisible: t.isVisible, reviewNote: t.reviewNote, lastCheckedAt: t.lastCheckedAt ? t.lastCheckedAt.slice(0, 10) : "" });
const INTERESTS = ["Wildlife", "Adventure", "History & Culture", "Nature & Scenery", "Beach & Relaxation", "Food"];
const PAGE = 50;

export default function AdminToursPage() {
  return <Suspense><AdminTours /></Suspense>;
}

function AdminTours() {
  const params = useSearchParams();
  const catalog = useTravelCatalog();
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState(params.get("destination") ?? "");
  const [filter, setFilter] = useState<Filter>(() => (["all", "shown", "hidden", "review", "nophoto", "google"] as string[]).includes(params.get("filter") ?? "") ? params.get("filter") as Filter : "all");
  const [limit, setLimit] = useState(PAGE);
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);
  const [deleting, setDeleting] = useState<AdminTour | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const all = useMemo(() => catalog.data?.tours ?? [], [catalog.data]);
  const interests = [...new Set([...INTERESTS, ...all.map((t) => t.interest).filter(Boolean)])];
  const places = catalog.data?.destinations ?? [];
  const placeName = (id: string) => places.find((p) => p.id === id)?.name ?? "—";
  const scoped = all.filter((h) => !place || h.destinationIds.includes(place));
  const rows = scoped
    .filter((h) => `${h.title} ${h.interest} ${h.tags.join(" ")} ${h.destinationIds.map(placeName).join(" ")}`.toLowerCase().includes(query.toLowerCase()))
    .filter((h) => filter === "all" || (filter === "shown" ? h.isVisible : filter === "hidden" ? !h.isVisible : filter === "review" ? Boolean(h.reviewNote) : h.images.length === 0));

  const set = (patch: Partial<Form>) => setEditing((c) => c && { ...c, form: { ...c.form, ...patch } });
  const open = (item?: AdminTour) => { setFormError(null); setEditing({ id: item?.id ?? null, form: item ? toForm(item) : { ...EMPTY, destinationIds: place ? [place] : [] } }); };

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
      const saved = await saveTour(editing.id, { ...editing.form, lastCheckedAt: editing.form.lastCheckedAt || null });
      catalog.setData((d) => d && { ...d, tours: editing.id ? d.tours.map((h) => h.id === saved.id ? saved : h) : [saved, ...d.tours] });
      catalog.setNotice({ tone: "ok", text: editing.id ? `${saved.title} saved.` : `${saved.title} added.` });
      setEditing(null);
    } catch (caught) { setFormError((caught as Error).message); } finally { setSaving(false); }
  };
  const toggle = async (h: AdminTour, isVisible: boolean) => {
    try { await setTravelVisibility("tours", h.id, isVisible); catalog.setData((d) => d && { ...d, tours: d.tours.map((x) => x.id === h.id ? { ...x, isVisible } : x) }); }
    catch (caught) { catalog.setNotice({ tone: "bad", text: (caught as Error).message }); }
  };

  const form = editing?.form;
  const chosen = Boolean(form?.destinationIds.length);
  const viewSlug = editing?.id ? all.find((h) => h.id === editing.id)?.slug : null;

  return (
    <>
      <AdminHeader title="Activities" description="Bookable experiences (GetYourGuide) shown on the Activities pages and inside each destination. Booking buttons use our commission link automatically."
        actions={<>
          <SearchBox value={query} onChange={(v) => { setQuery(v); setLimit(PAGE); }} placeholder="Search activities" />
          <Select value={place} onChange={(e) => { setPlace(e.target.value); setLimit(PAGE); }} aria-label="Destination" className="py-2.5 text-sm sm:w-60!">
            <option value="">All destinations</option>
            {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          <Button onClick={() => open()} className="sm:ml-auto"><Plus size={17} /> Add activity</Button>
        </>} />

      <Tabs value={filter} onChange={(f) => { setFilter(f); setLimit(PAGE); }} items={[
        { id: "all", label: "All", count: scoped.length },
        { id: "shown", label: "On website", count: scoped.filter((h) => h.isVisible).length },
        { id: "hidden", label: "Hidden", count: scoped.filter((h) => !h.isVisible).length },
        { id: "review", label: "Needs checking", count: scoped.filter((h) => h.reviewNote).length },
        { id: "nophoto", label: "No photos", count: scoped.filter((h) => !h.images.length).length },
      ]} />

      {catalog.error && <Alert className="mb-4">{catalog.error}</Alert>}
      {catalog.notice && <Alert tone={catalog.notice.tone} className="mb-4">{catalog.notice.text}</Alert>}

      <DataList loading={catalog.loading} rows={rows.slice(0, limit)} rowKey={(r) => r.id} empty="No activities match."
        columns={[
          { header: "Activity", mobileLabel: false, cell: (r) => (
            <div className="flex items-center gap-3"><Thumb src={r.images[0] ?? ""} />
              <div className="min-w-0"><p className="font-semibold">{r.title}</p><p className="max-w-[20rem] truncate text-xs text-ink-faint">{[r.interest, r.duration, r.priceFromUsd != null ? `from US$${r.priceFromUsd}` : ""].filter(Boolean).join(" · ")}</p>
                {r.reviewNote && <p className="mt-0.5 line-clamp-1 max-w-sm text-xs text-warn" title={r.reviewNote}>⚠ {r.reviewNote}</p>}</div></div>) },
          { header: "Destination", cell: (r) => <span className="text-sm">{r.destinationIds.map(placeName).join(", ")}</span> },
          { header: "Rating", cell: (r) => <span className="whitespace-nowrap text-sm">{r.rating != null ? `${r.rating} ★` : "—"}{r.reviewCount ? <span className="text-xs text-ink-faint"> ({r.reviewCount})</span> : null}</span> },
          { header: "Link", cell: (r) => r.partnerUrl ? <Pill tone="ok">GetYourGuide</Pill> : <Pill tone="warn">None</Pill> },
          { header: "On website", cell: (r) => <Switch checked={r.isVisible} label={`Show ${r.title}`} onChange={(v) => void toggle(r, v)} /> },
          { header: "Actions", mobileLabel: false, cell: (r) => <RowActions onEdit={() => open(r)} onDelete={() => setDeleting(r)} /> },
        ]} />
      {rows.length > limit && <div className="mt-4 text-center"><Button variant="secondary" onClick={() => setLimit((n) => n + PAGE)}>Show more ({rows.length - limit} left)</Button></div>}

      <Drawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${editing.form.title || "activity"}` : "Add an activity"}>
        {form && (
          <form onSubmit={submit} className="grid gap-6" noValidate>
            <FormSection title="1 · Destination">
              <DestinationPicker options={places} value={form.destinationIds} onChange={(destinationIds) => set({ destinationIds })} />
              {!chosen && <p className="text-xs text-ink-faint">Choose where this activity happens first.</p>}
            </FormSection>

            {chosen && <>
              <FormSection title="2 · GetYourGuide link">
                <PartnerLinkField label="GetYourGuide activity link" kind="activity" value={form.partnerUrl} exceptId={editing?.id} onChange={(partnerUrl) => set({ partnerUrl })}
                  onSuggest={(sg) => set({ title: form.title || sg.name })} />
              </FormSection>

              <FormSection title="3 · Details">
                <Field label="Activity name"><Input value={form.title} onChange={(e) => set({ title: e.target.value })} required /></Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Interest">
                    <Select value={form.interest} onChange={(e) => set({ interest: e.target.value })}>
                      <option value="">Choose…</option>{interests.map((i) => <option key={i}>{i}</option>)}
                    </Select>
                  </Field>
                  <Field label="Duration"><Input value={form.duration} onChange={(e) => set({ duration: e.target.value })} placeholder="3–4 hours" /></Field>
                </div>
                <Field label="Other interests" hint="Comma-separated, e.g. Adventure, Wildlife"><Input value={form.tags} onChange={(e) => set({ tags: e.target.value })} /></Field>
                <Field label="Short summary" hint="Shown on cards (optional)"><Textarea value={form.summary} onChange={(e) => set({ summary: e.target.value })} /></Field>
                <Field label="What you’ll do"><Textarea rows={5} value={form.description} onChange={(e) => set({ description: e.target.value })} /></Field>
                <Field label="Why we picked it"><Textarea value={form.whySelected} onChange={(e) => set({ whySelected: e.target.value })} /></Field>
                <Field label="Good to know" hint="e.g. 'For women only' — shown as a highlighted note"><Input value={form.important} onChange={(e) => set({ important: e.target.value })} /></Field>
              </FormSection>

              <FormSection title="4 · Rating & price (from the partner page)">
                <div className="grid grid-cols-3 gap-3">
                  <Field label="Rating /5"><Input inputMode="decimal" value={form.rating} onChange={(e) => set({ rating: e.target.value })} /></Field>
                  <Field label="Reviews"><Input inputMode="numeric" value={form.reviewCount} onChange={(e) => set({ reviewCount: e.target.value })} /></Field>
                  <Field label="From US$"><Input inputMode="decimal" value={form.priceFromUsd} onChange={(e) => set({ priceFromUsd: e.target.value })} /></Field>
                </div>
                <Field label="Last checked"><Input type="date" value={form.lastCheckedAt} onChange={(e) => set({ lastCheckedAt: e.target.value })} /></Field>
              </FormSection>

              <FormSection title="5 · Photos">
                <ImageListField value={form.images} onChange={(images) => set({ images })} />
              </FormSection>

              <FormSection title="6 · Website">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Map latitude" hint="e.g. 7.9570 — used for the map and for what is nearby"><Input inputMode="decimal" value={form.latitude} onChange={(e) => set({ latitude: e.target.value })} placeholder="7.9570" /></Field>
                  <Field label="Map longitude" hint="e.g. 80.7603 — leave both empty to use the destination"><Input inputMode="decimal" value={form.longitude} onChange={(e) => set({ longitude: e.target.value })} placeholder="80.7603" /></Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Order in destination" hint="Lower comes first"><Input type="number" min={0} value={form.rank} onChange={(e) => set({ rank: e.target.value })} /></Field>
                  <Field label="Page address" hint="Leave empty to create from the name"><Input value={form.slug} onChange={(e) => set({ slug: e.target.value })} /></Field>
                </div>
                <Field label="Note for admins" hint="Not shown on the website"><Textarea value={form.reviewNote} onChange={(e) => set({ reviewNote: e.target.value })} /></Field>
                <label className="flex items-center gap-3 text-sm font-semibold"><Switch checked={form.isVisible} label="Show on website" onChange={(isVisible) => set({ isVisible })} /> Show on the website</label>
                {viewSlug && <a href={`/activities/${viewSlug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline"><ExternalLink size={14} /> View page</a>}
              </FormSection>
            </>}

            {formError && <Alert>{formError}</Alert>}
            <div className="sticky bottom-0 -mx-6 flex gap-2 border-t border-line bg-mist px-6 py-4 md:-mx-8 md:px-8">
              <Button type="submit" size="lg" disabled={saving || !chosen} className="flex-1">{saving && <Spinner />} {editing?.id ? "Save changes" : "Add activity"}</Button>
              <Button type="button" variant="ghost" size="lg" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        )}
      </Drawer>

      {deleting && (
        <ConfirmDelete name={deleting.title} detail="It will be removed from the website and from every destination. To keep it for later, hide it instead."
          onCancel={() => setDeleting(null)}
          onConfirm={async () => {
            try { await deleteTravelItem("tours", deleting.id); catalog.setData((d) => d && { ...d, tours: d.tours.filter((h) => h.id !== deleting.id) }); catalog.setNotice({ tone: "ok", text: `${deleting.title} deleted.` }); }
            catch (caught) { catalog.setNotice({ tone: "bad", text: (caught as Error).message }); }
            setDeleting(null);
          }} />
      )}
    </>
  );
}
