"use client";

import { useState } from "react";
import { Upload } from "lucide-react";
import { uploadAdminCatalogImage } from "@/lib/adminFinanceApi";
import { Field, Input } from "@/components/ui/Field";
import { Spinner } from "@/components/ui/Feedback";

/** Image URL field with an optional upload button. */
export function ImageField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError(null);
    try { onChange(await uploadAdminCatalogImage(file)); } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); }
  };
  return (
    <Field label="Image" hint="https:// link or upload" error={error}>
      <div className="flex gap-2">
        <Input value={value} onChange={(event) => onChange(event.target.value)} placeholder="https://…" />
        <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-shell px-3 text-sm font-semibold hover:border-lagoon">
          {busy ? <Spinner /> : <Upload size={16} />} Upload
          <input type="file" accept="image/*" className="sr-only" onChange={(event) => upload(event.target.files?.[0])} />
        </label>
      </div>
    </Field>
  );
}
