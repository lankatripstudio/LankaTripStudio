"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ExternalLink, Plus } from "lucide-react";
import { saveCatalogItem, type AdminDestination } from "@/lib/adminCatalogApi";
import { useAdminCatalog } from "@/components/admin/useAdminCatalog";
import { AdminHeader, DataList, Drawer, SearchBox, Switch, Tabs } from "@/components/admin/AdminUI";
import { ImageListField } from "@/components/admin/TravelKit";
import { ConfirmDelete, CsvTools, FormSection, ImagePicker, NameChips, Pill, RowActions, Thumb } from "@/components/admin/CatalogKit";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";

const EMPTY = { name: "", province: "", latitude: "", longitude: "", description: "", imageUrl: "", interests: [] as string[],
  minNights: "1", idealNights: "2", maxNights: "3", popularity: "3", sortOrder: "0", isFeatured: false, isVisible: true,
  slug: "", region: "", tagline: "", story: "", bestTime: "", gallery: [] as string[], visitRank: "999" };
type Form = typeof EMPTY;
type Filter = "all" | "shown" | "hidden" | "nophoto";

const COLUMNS = ["name", "province", "latitude", "longitude", "interests", "minNights", "idealNights", "maxNights", "popularity", "featured", "sortOrder", "visible", "imageUrl", "description"];
const PROVINCES = ["Western Province", "Central Province", "Southern Province", "Northern Province", "Eastern Province",
  "North Western Province", "North Central Province", "Uva Province", "Sabaragamuwa Province"];

const toForm = (item: AdminDestination): Form => ({ name: item.name, province: item.province, latitude: String(item.latitude), longitude: String(item.longitude),
  description: item.description, imageUrl: item.imageUrl, interests: item.interests, minNights: String(item.minNights), idealNights: String(item.idealNights),
  maxNights: String(item.maxNights), popularity: String(item.popularity), sortOrder: String(item.sortOrder), isFeatured: item.isFeatured, isVisible: item.isVisible,
  slug: item.slug, region: item.region, tagline: item.tagline, story: item.story, bestTime: item.bestTime, gallery: item.gallery, visitRank: String(item.visitRank) });

export default function AdminDestinations() {
  const catalog = useAdminCatalog();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);
  const [deleting, setDeleting] = useState<AdminDestination | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const all = useMemo(() => catalog.data?.destinations ?? [], [catalog.data]);
  const interestNames = (catalog.data?.interests ?? []).map((item) => item.name);
  const rows = [...all].sort((a, b) => a.visitRank - b.visitRank || a.name.localeCompare(b.name)).filter((item) => `${item.name} ${item.province} ${item.interests.join(" ")}`.toLowerCase().includes(query.toLowerCase()))
    .filter((item) => filter === "all" || (filter === "shown" ? item.isVisible : filter === "hidden" ? !item.isVisible : !item.imageUrl));

  const set = (patch: Partial<Form>) => setEditing((current) => current && { ...current, form: { ...current.form, ...patch } });
  const open = (item?: AdminDestination) => { setFormError(null); setEditing({ id: item?.id ?? null, form: item ? toForm(item) : EMPTY }); };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true); setFormError(null);
    try {
      await saveCatalogItem("destinations", editing.id, editing.form);
      catalog.setNotice({ tone: "ok", text: editing.id ? `${editing.form.name} saved.` : `${editing.form.name} added.` });
      setEditing(null); await catalog.reload();
    } catch (caught) { setFormError((caught as Error).message); }
    finally { setSaving(false); }
  };

  const form = editing?.form;
  const mapLink = form && form.latitude && form.longitude ? `https://maps.google.com/?q=${form.latitude},${form.longitude}` : null;

  return (
    <>
      <AdminHeader title="Destinations" description="Every city and area on the website and in the trip planner. Changes show on the website straight away."
        actions={<>
          <SearchBox value={query} onChange={setQuery} placeholder="Search destinations" />
          <CsvTools kind="destinations" columns={COLUMNS} onImported={() => void catalog.reload()}
            rows={all.map((item) => ({ ...item, featured: item.isFeatured ? "yes" : "no", visible: item.isVisible ? "yes" : "no" }))}
            help={<>Export to edit many destinations in Excel or Google Sheets, then import the file back. Rows are matched by <strong>name</strong>: an existing name is updated, a new name is added. Separate interests with semicolons, e.g. <code>Nature &amp; Scenery; Adventure</code>.</>} />
          <Button onClick={() => open()} className="sm:ml-auto"><Plus size={17} /> Add destination</Button>
        </>} />

      <Tabs value={filter} onChange={setFilter} items={[
        { id: "all", label: "All", count: all.length },
        { id: "shown", label: "On website", count: all.filter((item) => item.isVisible).length },
        { id: "hidden", label: "Hidden", count: all.filter((item) => !item.isVisible).length },
        { id: "nophoto", label: "Needs a photo", count: all.filter((item) => !item.imageUrl).length },
      ]} />

      {catalog.error && <Alert className="mb-4">{catalog.error}</Alert>}
      {catalog.notice && <Alert tone={catalog.notice.tone} className="mb-4">{catalog.notice.text}</Alert>}

      <DataList loading={catalog.loading} rows={rows} rowKey={(row) => row.id} empty="No destinations match."
        columns={[
          { header: "Rank", cell: (row) => <span className="font-semibold tabular-nums text-ink-soft">{row.visitRank < 999 ? `#${row.visitRank}` : "—"}</span> },
          { header: "Destination", mobileLabel: false, cell: (row) => (
            <div className="flex items-center gap-3"><Thumb src={row.imageUrl} />
              <div><p className="font-semibold">{row.name}</p><p className="text-xs text-ink-faint">{row.province.replace(" Province", "")}</p></div></div>) },
          { header: "Interests", cell: (row) => <div className="flex max-w-xs flex-wrap gap-1">{row.interests.map((name) => <Pill key={name}>{name}</Pill>)}</div> },
          { header: "Usual stay", cell: (row) => <span className="whitespace-nowrap">{row.idealNights} {row.idealNights === 1 ? "day" : "days"} <span className="text-xs text-ink-faint">({row.minNights}–{row.maxNights})</span></span> },
          { header: "Places", cell: (row) => <Link href={`/admin/activities?city=${encodeURIComponent(row.name)}`} className="font-semibold text-lagoon hover:underline">{row.activityCount}</Link> },
          { header: "Hotels", cell: (row) => <Link href={`/admin/hotels?destination=${row.id}`} className="font-semibold text-lagoon hover:underline">Open</Link> },
          { header: "Home page", cell: (row) => <Switch checked={row.isFeatured} label={`Feature ${row.name} on the home page`} onChange={(value) => catalog.setFeatured(row.id, value)} /> },
          { header: "On website", cell: (row) => <Switch checked={row.isVisible} label={`Show ${row.name}`} onChange={(value) => catalog.setVisible("destinations", row.id, value)} /> },
          { header: "", mobileLabel: false, cell: (row) => <RowActions onEdit={() => open(row)} onDelete={() => setDeleting(row)} /> },
        ]} />

      <Drawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${editing.form.name || "destination"}` : "Add a destination"}>
        {form && (
          <form onSubmit={submit} className="grid gap-6" noValidate>
            <FormSection title="Basics">
              <Field label="Name"><Input value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Trincomalee" required /></Field>
              <Field label="Province">
                <Select value={form.province} onChange={(e) => set({ province: e.target.value })}>
                  <option value="">Choose…</option>
                  {[...new Set([...PROVINCES, form.province].filter(Boolean))].map((name) => <option key={name}>{name}</option>)}
                </Select>
              </Field>
            </FormSection>

            <FormSection title="Map position">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Latitude"><Input inputMode="decimal" value={form.latitude} onChange={(e) => set({ latitude: e.target.value })} placeholder="8.5874" /></Field>
                <Field label="Longitude"><Input inputMode="decimal" value={form.longitude} onChange={(e) => set({ longitude: e.target.value })} placeholder="81.2152" /></Field>
              </div>
              {mapLink && <a href={mapLink} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline"><ExternalLink size={14} /> Check on Google Maps</a>}
            </FormSection>

            <FormSection title="Destination page">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Region" hint="e.g. Hill Country"><Input value={form.region} onChange={(e) => set({ region: e.target.value })} /></Field>
                <Field label="Most-visited rank" hint="1 = shown first"><Input type="number" min={1} value={form.visitRank} onChange={(e) => set({ visitRank: e.target.value })} /></Field>
              </div>
              <Field label="Tagline" hint="One line under the name"><Input value={form.tagline} onChange={(e) => set({ tagline: e.target.value })} placeholder="Tea hills, viewpoints and the famous blue train" /></Field>
              <Field label="Story" hint="The main text. Leave a blank line between paragraphs."><Textarea rows={8} value={form.story} onChange={(e) => set({ story: e.target.value })} /></Field>
              <Field label="Best time to visit"><Input value={form.bestTime} onChange={(e) => set({ bestTime: e.target.value })} placeholder="Dec–Apr is driest" /></Field>
              <ImageListField label="Gallery photos" value={form.gallery} onChange={(gallery) => set({ gallery })} max={20} />
              <Field label="Page address" hint="Leave empty to create from the name"><Input value={form.slug} onChange={(e) => set({ slug: e.target.value })} placeholder="nuwara-eliya" /></Field>
              {form.slug && <a href={`/destinations/${form.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-lagoon hover:underline"><ExternalLink size={14} /> View page</a>}
            </FormSection>

            <FormSection title="About">
              <Field label="Short description" hint="One or two sentences"><Textarea value={form.description} onChange={(e) => set({ description: e.target.value })} /></Field>
              <ImagePicker value={form.imageUrl} onChange={(imageUrl) => set({ imageUrl })} label="Cover photo" />
              <Field label="Interests" hint="Used to match travellers">
                <NameChips options={interestNames} value={form.interests} onChange={(interests) => set({ interests })} />
              </Field>
            </FormSection>

            <FormSection title="Trip planner (day priority)">
              <div className="grid grid-cols-3 gap-3">
                <Field label="Fewest days"><Input type="number" min={1} max={14} value={form.minNights} onChange={(e) => set({ minNights: e.target.value })} /></Field>
                <Field label="Usual days"><Input type="number" min={1} max={14} value={form.idealNights} onChange={(e) => set({ idealNights: e.target.value })} /></Field>
                <Field label="Most days"><Input type="number" min={1} max={21} value={form.maxNights} onChange={(e) => set({ maxNights: e.target.value })} /></Field>
              </div>
              <p className="-mt-2 text-xs text-ink-faint">A relaxed trip leans towards the most days, a packed trip towards the fewest.</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Importance" hint="1 low – 5 must-see">
                  <Select value={form.popularity} onChange={(e) => set({ popularity: e.target.value })}>
                    {[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}</option>)}
                  </Select>
                </Field>
                <Field label="List order" hint="Lower comes first"><Input type="number" min={0} value={form.sortOrder} onChange={(e) => set({ sortOrder: e.target.value })} /></Field>
              </div>
            </FormSection>

            <FormSection title="Website">
              <label className="flex items-center gap-3 text-sm font-semibold"><Switch checked={form.isFeatured} label="Feature on the home page" onChange={(isFeatured) => set({ isFeatured })} /> Feature on the home page</label>
              <label className="flex items-center gap-3 text-sm font-semibold"><Switch checked={form.isVisible} label="Show on website" onChange={(isVisible) => set({ isVisible })} /> Show on the website</label>
            </FormSection>

            {formError && <Alert>{formError}</Alert>}
            <div className="sticky bottom-0 -mx-6 flex gap-2 border-t border-line bg-mist px-6 py-4 md:-mx-8 md:px-8">
              <Button type="submit" size="lg" disabled={saving} className="flex-1">{saving && <Spinner />} {editing?.id ? "Save changes" : "Add destination"}</Button>
              <Button type="button" variant="ghost" size="lg" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        )}
      </Drawer>

      {deleting && (
        <ConfirmDelete name={deleting.name} onCancel={() => setDeleting(null)}
          detail={deleting.activityCount ? `Its ${deleting.activityCount} activities will be deleted too.` : undefined}
          onConfirm={async () => { await catalog.remove("destinations", deleting.id, deleting.name); setDeleting(null); }} />
      )}
    </>
  );
}
