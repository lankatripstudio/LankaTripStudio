"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { saveCatalogItem, type AdminInterest } from "@/lib/adminCatalogApi";
import { useAdminCatalog } from "@/components/admin/useAdminCatalog";
import { AdminHeader, DataList, Drawer, Switch } from "@/components/admin/AdminUI";
import { ConfirmDelete, CsvTools, FormSection, ImagePicker, RowActions, Thumb } from "@/components/admin/CatalogKit";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";

const EMPTY = { name: "", description: "", imageUrl: "", domainKey: "adventure_wildlife", sortOrder: "0", isVisible: true };
type Form = typeof EMPTY;

export default function AdminInterests() {
  const catalog = useAdminCatalog();
  const [editing, setEditing] = useState<{ id: string | null; form: Form; before?: string } | null>(null);
  const [deleting, setDeleting] = useState<AdminInterest | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const rows = catalog.data?.interests ?? [];
  const domains = catalog.data?.domains ?? [];

  const set = (patch: Partial<Form>) => setEditing((current) => current && { ...current, form: { ...current.form, ...patch } });
  const open = (item?: AdminInterest) => {
    setFormError(null);
    setEditing(item ? { id: item.id, before: item.name, form: { name: item.name, description: item.description, imageUrl: item.imageUrl,
      domainKey: item.domainKey, sortOrder: String(item.sortOrder), isVisible: item.isVisible } }
      : { id: null, form: { ...EMPTY, sortOrder: String(rows.length + 1) } });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true); setFormError(null);
    try {
      await saveCatalogItem("interests", editing.id, editing.form);
      catalog.setNotice({ tone: "ok", text: `${editing.form.name} saved.` });
      setEditing(null); await catalog.reload();
    } catch (caught) { setFormError((caught as Error).message); }
    finally { setSaving(false); }
  };

  const form = editing?.form;
  const label = (key: string) => domains.find((domain) => domain.domainKey === key)?.label ?? key;

  return (
    <>
      <AdminHeader title="Interests" description="What travellers can choose in the planner (History & Culture, Wildlife…). Each activity belongs to one interest."
        actions={<>
          <CsvTools kind="interests" columns={["name", "description", "domainKey", "sortOrder", "visible", "imageUrl"]} onImported={() => void catalog.reload()}
            rows={rows.map((item) => ({ ...item, visible: item.isVisible ? "yes" : "no" }))}
            help={<>Rows are matched by <strong>name</strong>. The domainKey column is the main category used to hide groups of items: {domains.map((domain) => domain.domainKey).join(", ")}.</>} />
          <Button onClick={() => open()} className="sm:ml-auto"><Plus size={17} /> Add interest</Button>
        </>} />

      {catalog.error && <Alert className="mb-4">{catalog.error}</Alert>}
      {catalog.notice && <Alert tone={catalog.notice.tone} className="mb-4">{catalog.notice.text}</Alert>}

      <DataList loading={catalog.loading} rows={rows} rowKey={(row) => row.id} empty="No interests yet."
        columns={[
          { header: "Interest", mobileLabel: false, cell: (row) => (
            <div className="flex items-center gap-3"><Thumb src={row.imageUrl} />
              <div><p className="font-semibold">{row.name}</p><p className="max-w-sm text-xs text-ink-faint">{row.description}</p></div></div>) },
          { header: "Main category", cell: (row) => label(row.domainKey) },
          { header: "Activities", cell: (row) => row.activityCount },
          { header: "Order", cell: (row) => row.sortOrder },
          { header: "In planner", cell: (row) => <Switch checked={row.isVisible} label={`Show ${row.name}`} onChange={(value) => catalog.setVisible("interests", row.id, value)} /> },
          { header: "", mobileLabel: false, cell: (row) => <RowActions onEdit={() => open(row)} onDelete={() => setDeleting(row)} /> },
        ]} />

      <Drawer open={Boolean(editing)} onClose={() => setEditing(null)} title={editing?.id ? `Edit ${editing.before}` : "Add an interest"}>
        {form && (
          <form onSubmit={submit} className="grid gap-6" noValidate>
            <FormSection title="Interest">
              <Field label="Name"><Input value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Wildlife" /></Field>
              {editing?.id && editing.before !== form.name && <p className="-mt-2 text-xs text-ink-faint">Renaming also updates every activity and destination that uses “{editing.before}”.</p>}
              <Field label="Short description" hint="Shown in the planner"><Textarea value={form.description} onChange={(e) => set({ description: e.target.value })} className="min-h-20" /></Field>
              <ImagePicker value={form.imageUrl} onChange={(imageUrl) => set({ imageUrl })} />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Main category">
                  <Select value={form.domainKey} onChange={(e) => set({ domainKey: e.target.value })}>
                    {domains.map((domain) => <option key={domain.domainKey} value={domain.domainKey}>{domain.label}</option>)}
                  </Select>
                </Field>
                <Field label="Order"><Input type="number" min={0} value={form.sortOrder} onChange={(e) => set({ sortOrder: e.target.value })} /></Field>
              </div>
              <label className="flex items-center gap-3 text-sm font-semibold"><Switch checked={form.isVisible} label="Show in the planner" onChange={(isVisible) => set({ isVisible })} /> Show in the planner and filters</label>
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
          onConfirm={async () => { await catalog.remove("interests", deleting.id, deleting.name); setDeleting(null); }} />
      )}
    </>
  );
}
