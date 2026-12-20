"use client";

import { useState } from "react";
import { ExternalLink, Plus } from "lucide-react";
import { saveCatalogItem, type AdminPartner } from "@/lib/adminCatalogApi";
import { useAdminCatalog } from "@/components/admin/useAdminCatalog";
import { AdminHeader, DataList, Drawer, Switch } from "@/components/admin/AdminUI";
import { ConfirmDelete, CsvTools, FormSection, ImagePicker, RowActions } from "@/components/admin/CatalogKit";
import { PartnerMark } from "@/components/site/PartnerMark";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";

const EMPTY = { name: "", role: "", website: "", logoUrl: "", description: "", sortOrder: "0", isVisible: true };
type Form = typeof EMPTY;

export default function AdminPartners() {
  const catalog = useAdminCatalog();
  const [editing, setEditing] = useState<{ id: string | null; form: Form } | null>(null);
  const [deleting, setDeleting] = useState<AdminPartner | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const rows = catalog.data?.partners ?? [];

  const set = (patch: Partial<Form>) => setEditing((current) => current && { ...current, form: { ...current.form, ...patch } });
  const open = (item?: AdminPartner) => {
    setFormError(null);
    setEditing(item ? { id: item.id, form: { name: item.name, role: item.role, website: item.website, logoUrl: item.logoUrl,
      description: item.description, sortOrder: String(item.sortOrder), isVisible: item.isVisible } }
      : { id: null, form: { ...EMPTY, sortOrder: String(rows.length + 1) } });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true); setFormError(null);
    try {
      await saveCatalogItem("partners", editing.id, editing.form);
      catalog.setNotice({ tone: "ok", text: `${editing.form.name} saved.` });
      setEditing(null); await catalog.reload();
    } catch (caught) { setFormError((caught as Error).message); }
    finally { setSaving(false); }
  };

  const form = editing?.form;

  return (
    <>
      <AdminHeader title="Partner logos" description="The partner logos shown on the home page. Use each partner's official logo from your CJ account or their brand page."
        actions={<>
          <CsvTools kind="partners" columns={["name", "role", "website", "logoUrl", "description", "sortOrder", "visible"]} onImported={() => void catalog.reload()}
            rows={rows.map((item) => ({ ...item, visible: item.isVisible ? "yes" : "no" }))}
            help={<>Rows are matched by <strong>name</strong>. Leave logoUrl empty to show the partner&apos;s site icon with its name.</>} />
          <Button onClick={() => open()} className="sm:ml-auto"><Plus size={17} /> Add partner</Button>
        </>} />

      {catalog.error && <Alert className="mb-4">{catalog.error}</Alert>}
      {catalog.notice && <Alert tone={catalog.notice.tone} className="mb-4">{catalog.notice.text}</Alert>}

      <DataList loading={catalog.loading} rows={rows} rowKey={(row) => row.id} empty="No partners yet."
        columns={[
          { header: "Partner", mobileLabel: false, cell: (row) => <div className="flex h-10 items-center"><PartnerMark name={row.name} website={row.website} logoUrl={row.logoUrl} size="sm" /></div> },
          { header: "Shown as", cell: (row) => row.role || "—" },
          { header: "Website", cell: (row) => row.website ? <a href={row.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-lagoon hover:underline">{row.website.replace(/^https?:\/\/(www\.)?/, "")} <ExternalLink size={12} /></a> : "—" },
          { header: "Logo", cell: (row) => row.logoUrl ? "Logo image" : <span className="text-ink-faint">Site icon + name</span> },
          { header: "On website", cell: (row) => <Switch checked={row.isVisible} label={`Show ${row.name}`} onChange={(value) => catalog.setVisible("partners", row.id, value)} /> },
          { header: "", mobileLabel: false, cell: (row) => <RowActions onEdit={() => open(row)} onDelete={() => setDeleting(row)} /> },
        ]} />

      <Drawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${editing.form.name || "partner"}` : "Add a partner"}>
        {form && (
          <form onSubmit={submit} className="grid gap-6" noValidate>
            <FormSection title="Partner">
              <Field label="Name"><Input value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Booking.com" /></Field>
              <Field label="Shown as" hint="e.g. Hotels & stays"><Input value={form.role} onChange={(e) => set({ role: e.target.value })} /></Field>
              <Field label="Website"><Input value={form.website} onChange={(e) => set({ website: e.target.value })} placeholder="https://www.booking.com" /></Field>
              <ImagePicker value={form.logoUrl} onChange={(logoUrl) => set({ logoUrl })} label="Logo" hint="Empty shows the site icon + name" round />
              <div className="rounded-2xl bg-white p-4 ring-1 ring-line">
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.1em] text-ink-faint">Preview</p>
                <PartnerMark name={form.name || "Partner"} website={form.website} logoUrl={form.logoUrl} />
              </div>
              <Field label="Short description"><Textarea value={form.description} onChange={(e) => set({ description: e.target.value })} className="min-h-20" /></Field>
              <Field label="Order"><Input type="number" min={0} value={form.sortOrder} onChange={(e) => set({ sortOrder: e.target.value })} /></Field>
              <label className="flex items-center gap-3 text-sm font-semibold"><Switch checked={form.isVisible} label="Show on the website" onChange={(isVisible) => set({ isVisible })} /> Show on the website</label>
            </FormSection>
            {formError && <Alert>{formError}</Alert>}
            <div className="flex gap-2">
              <Button type="submit" size="lg" disabled={saving} className="flex-1">{saving && <Spinner />} Save</Button>
              <Button type="button" variant="ghost" size="lg" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </form>
        )}
      </Drawer>

      {deleting && (
        <ConfirmDelete name={deleting.name} onCancel={() => setDeleting(null)}
          onConfirm={async () => { await catalog.remove("partners", deleting.id, deleting.name); setDeleting(null); }} />
      )}
    </>
  );
}
