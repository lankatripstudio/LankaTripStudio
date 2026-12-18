"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ExternalLink, MapPin, Plus } from "lucide-react";
import { saveCatalogItem, type AdminActivity } from "@/lib/adminCatalogApi";
import { useAdminCatalog } from "@/components/admin/useAdminCatalog";
import { AdminHeader, DataList, Drawer, SearchBox, Switch, Tabs } from "@/components/admin/AdminUI";
import { ConfirmDelete, CsvTools, FormSection, ImagePicker, Pill, RowActions, Thumb } from "@/components/admin/CatalogKit";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";

const EMPTY = { title: "", cityId: "", category: "", latitude: "", longitude: "", locationVerified: true, durationHours: "2", priceUsd: "",
  description: "", imageUrl: "", tags: "", provider: "", partnerUrl: "", trackingLink: "", whyChosen: "", rank: "0", lastCheckedAt: "", isVisible: true };
type Form = typeof EMPTY;
type Filter = "all" | "shown" | "hidden" | "nolocation" | "approx";

const COLUMNS = ["city", "name", "interest", "latitude", "longitude", "locationVerified", "hours", "priceUsd", "description", "imageUrl",
  "tags", "provider", "partnerUrl", "trackingLink", "whyChosen", "rank", "lastChecked", "visible"];

const toForm = (item: AdminActivity): Form => ({ title: item.title, cityId: item.cityId, category: item.category,
  latitude: item.latitude == null ? "" : String(item.latitude), longitude: item.longitude == null ? "" : String(item.longitude),
  locationVerified: item.locationVerified, durationHours: String(item.durationHours), priceUsd: item.priceUsd == null ? "" : String(item.priceUsd),
  description: item.description, imageUrl: item.imageUrl, tags: item.tags.join("; "), provider: item.provider, partnerUrl: item.partnerUrl,
  trackingLink: item.trackingLink, whyChosen: item.whyChosen, rank: String(item.rank),
  lastCheckedAt: item.lastCheckedAt ? item.lastCheckedAt.slice(0, 10) : "", isVisible: item.isVisible });

function location(item: AdminActivity) {
  if (item.latitude == null) return <Pill tone="warn">No position</Pill>;
  return (
    <a href={`https://maps.google.com/?q=${item.latitude},${item.longitude}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
      {item.locationVerified ? <Pill tone="ok">On map</Pill> : <Pill tone="sun">Approximate</Pill>}<ExternalLink size={12} className="text-ink-faint" />
    </a>
  );
}

export default function AdminActivitiesPage() {
  return <Suspense><AdminActivities /></Suspense>;
}

function AdminActivities() {
  const params = useSearchParams();
  const catalog = useAdminCatalog();
  const [query, setQuery] = useState("");
  const [city, setCity] = useState(params.get("city") ?? "");
  const [interest, setInterest] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);
  const [deleting, setDeleting] = useState<AdminActivity | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const all = useMemo(() => catalog.data?.activities ?? [], [catalog.data]);
  const cities = catalog.data?.destinations ?? [];
  const interests = catalog.data?.interests ?? [];
  const scoped = all.filter((item) => (!city || item.cityName === city) && (!interest || item.category === interest));
  const rows = scoped.filter((item) => `${item.title} ${item.cityName} ${item.category} ${item.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase()))
    .filter((item) => filter === "all" || (filter === "shown" ? item.isVisible : filter === "hidden" ? !item.isVisible
      : filter === "nolocation" ? item.latitude == null : item.latitude != null && !item.locationVerified));

  const set = (patch: Partial<Form>) => setEditing((current) => current && { ...current, form: { ...current.form, ...patch } });
  const open = (item?: AdminActivity) => {
    setFormError(null);
    const preset = cities.find((entry) => entry.name === city)?.id ?? "";
    setEditing({ id: item?.id ?? null, form: item ? toForm(item) : { ...EMPTY, cityId: preset, category: interest || interests[0]?.name || "" } });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true); setFormError(null);
    try {
      await saveCatalogItem("activities", editing.id, editing.form);
      catalog.setNotice({ tone: "ok", text: editing.id ? `${editing.form.title} saved.` : `${editing.form.title} added.` });
      setEditing(null); await catalog.reload();
    } catch (caught) { setFormError((caught as Error).message); }
    finally { setSaving(false); }
  };

  const form = editing?.form;
  const mapLink = form && form.latitude && form.longitude ? `https://maps.google.com/?q=${form.latitude},${form.longitude}` : null;

  return (
    <>
      <AdminHeader title="Places to see" description="Sights and places to see in each destination. They appear in the Highlights section of destination pages and the trip planner uses them. Bookable tours are under Activities."
        actions={<>
          <SearchBox value={query} onChange={setQuery} placeholder="Search places" />
          <CsvTools kind="activities" columns={COLUMNS} onImported={() => void catalog.reload()}
            rows={all.map((item) => ({ ...item, city: item.cityName, name: item.title, interest: item.category, hours: item.durationHours,
              locationVerified: item.locationVerified ? "yes" : "no", lastChecked: item.lastCheckedAt?.slice(0, 10) ?? "", visible: item.isVisible ? "yes" : "no" }))}
            help={<>Rows are matched by <strong>city + name</strong>: existing ones are updated, new ones are added. The city must already exist. Interest must be one of: {interests.map((item) => item.name).join(", ")}. Leave latitude and longitude empty if you do not know the position yet.</>} />
          <Button onClick={() => open()} className="sm:ml-auto"><Plus size={17} /> Add place</Button>
        </>} />

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="w-full sm:w-60"><Select value={city} onChange={(e) => setCity(e.target.value)} className="py-2 text-sm" aria-label="Destination">
          <option value="">All destinations</option>
          {cities.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
        </Select></div>
        <div className="w-full sm:w-60"><Select value={interest} onChange={(e) => setInterest(e.target.value)} className="py-2 text-sm" aria-label="Interest">
          <option value="">All interests</option>
          {interests.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}
        </Select></div>
      </div>
      <Tabs value={filter} onChange={setFilter} items={[
        { id: "all", label: "All", count: scoped.length },
        { id: "shown", label: "On website", count: scoped.filter((item) => item.isVisible).length },
        { id: "hidden", label: "Hidden", count: scoped.filter((item) => !item.isVisible).length },
        { id: "nolocation", label: "Needs a map position", count: scoped.filter((item) => item.latitude == null).length },
        { id: "approx", label: "Approximate position", count: scoped.filter((item) => item.latitude != null && !item.locationVerified).length },
      ]} />

      {catalog.error && <Alert className="mb-4">{catalog.error}</Alert>}
      {catalog.notice && <Alert tone={catalog.notice.tone} className="mb-4">{catalog.notice.text}</Alert>}

      <DataList loading={catalog.loading} rows={rows} rowKey={(row) => row.id} empty="No places match."
        columns={[
          { header: "Activity", mobileLabel: false, cell: (row) => (
            <div className="flex items-center gap-3"><Thumb src={row.imageUrl} />
              <div><p className="font-semibold">{row.title}</p><p className="text-xs text-ink-faint">{row.cityName}</p></div></div>) },
          { header: "Interest", cell: (row) => <Pill>{row.category}</Pill> },
          { header: "Map", cell: location },
          { header: "Hours", cell: (row) => row.durationHours },
          { header: "On website", cell: (row) => <Switch checked={row.isVisible} label={`Show ${row.title}`} onChange={(value) => catalog.setVisible("activities", row.id, value)} /> },
          { header: "", mobileLabel: false, cell: (row) => <RowActions onEdit={() => open(row)} onDelete={() => setDeleting(row)} /> },
        ]} />

      <Drawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${editing.form.title || "place"}` : "Add a place"}>
        {form && (
          <form onSubmit={submit} className="grid gap-6" noValidate>
            <FormSection title="Basics">
              <Field label="Name"><Input value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Nine Arch Bridge" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Destination">
                  <Select value={form.cityId} onChange={(e) => set({ cityId: e.target.value })}>
                    <option value="">Choose…</option>
                    {cities.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </Select>
                </Field>
                <Field label="Interest">
                  <Select value={form.category} onChange={(e) => set({ category: e.target.value })}>
                    <option value="">Choose…</option>
                    {[...new Set([...interests.map((item) => item.name), form.category].filter(Boolean))].map((name) => <option key={name}>{name}</option>)}
                  </Select>
                </Field>
              </div>
            </FormSection>

            <FormSection title="Map position">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Latitude"><Input inputMode="decimal" value={form.latitude} onChange={(e) => set({ latitude: e.target.value })} placeholder="6.8768" /></Field>
                <Field label="Longitude"><Input inputMode="decimal" value={form.longitude} onChange={(e) => set({ longitude: e.target.value })} placeholder="81.0600" /></Field>
              </div>
              <p className="-mt-2 flex items-start gap-1.5 text-xs text-ink-faint"><MapPin size={13} className="mt-px shrink-0" /> In Google Maps, right-click the place and click the numbers at the top to copy them. Leave empty if unknown.</p>
              <label className="flex items-center gap-3 text-sm font-semibold"><Switch checked={form.locationVerified} label="Position checked" onChange={(locationVerified) => set({ locationVerified })} /> Position has been checked</label>
              {mapLink && <a href={mapLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline"><ExternalLink size={14} /> Check on Google Maps</a>}
            </FormSection>

            <FormSection title="Details">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Hours it takes"><Input inputMode="decimal" value={form.durationHours} onChange={(e) => set({ durationHours: e.target.value })} /></Field>
                <Field label="Price (USD)" hint="Leave empty if unknown"><Input inputMode="decimal" value={form.priceUsd} onChange={(e) => set({ priceUsd: e.target.value })} /></Field>
              </div>
              <Field label="Short description"><Textarea value={form.description} onChange={(e) => set({ description: e.target.value })} /></Field>
              <ImagePicker value={form.imageUrl} onChange={(imageUrl) => set({ imageUrl })} label="Photo" hint="Empty uses the destination photo" />
              <Field label="Tags" hint="Separate with ;"><Input value={form.tags} onChange={(e) => set({ tags: e.target.value })} placeholder="sunrise; family friendly" /></Field>
            </FormSection>

            <FormSection title="Booking partner">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Provider"><Input value={form.provider} onChange={(e) => set({ provider: e.target.value })} placeholder="GetYourGuide" /></Field>
                <Field label="Last checked"><Input type="date" value={form.lastCheckedAt} onChange={(e) => set({ lastCheckedAt: e.target.value })} /></Field>
              </div>
              <Field label="Partner page"><Input value={form.partnerUrl} onChange={(e) => set({ partnerUrl: e.target.value })} placeholder="https://…" /></Field>
              <Field label="Tracking link" hint="Admin only, never shown publicly"><Input value={form.trackingLink} onChange={(e) => set({ trackingLink: e.target.value })} placeholder="https://www.anrdoezrs.net/click-…" /></Field>
              <Field label="Why we chose it"><Textarea value={form.whyChosen} onChange={(e) => set({ whyChosen: e.target.value })} className="min-h-20" /></Field>
            </FormSection>

            <FormSection title="Website">
              <Field label="Order in its destination" hint="Lower comes first"><Input type="number" min={0} value={form.rank} onChange={(e) => set({ rank: e.target.value })} /></Field>
              <label className="flex items-center gap-3 text-sm font-semibold"><Switch checked={form.isVisible} label="Show on website" onChange={(isVisible) => set({ isVisible })} /> Show on the website</label>
            </FormSection>

            {formError && <Alert>{formError}</Alert>}
            <div className="sticky bottom-0 -mx-6 flex gap-2 border-t border-line bg-mist px-6 py-4 md:-mx-8 md:px-8">
              <Button type="submit" size="lg" disabled={saving} className="flex-1">{saving && <Spinner />} {editing?.id ? "Save changes" : "Add place"}</Button>
              <Button type="button" variant="ghost" size="lg" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        )}
      </Drawer>

      {deleting && (
        <ConfirmDelete name={deleting.title} onCancel={() => setDeleting(null)}
          onConfirm={async () => { await catalog.remove("activities", deleting.id, deleting.title); setDeleting(null); }} />
      )}
    </>
  );
}
