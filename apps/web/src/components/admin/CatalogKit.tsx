"use client";
/* eslint-disable @next/next/no-img-element -- admin previews of arbitrary image links */

import { useRef, useState, type ReactNode } from "react";
import { Download, FileUp, ImageOff, Link2, Pencil, Trash2, Upload } from "lucide-react";
import { imageSrc, importCatalogRows, uploadCatalogImage, type CatalogKind, type ImportResult } from "@/lib/adminCatalogApi";
import { downloadText, parseCsv, toCsv } from "@/lib/csv";
import { normalizeImageUrl } from "@/lib/imageUrl";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";
import { cx } from "@/lib/cx";

/* ------------------------------------------------------------------ */
/* Image: paste any link or upload a file, with a live preview          */
/* ------------------------------------------------------------------ */

export function ImagePicker({ value, onChange, label = "Image", hint, round = false }: {
  value: string; onChange: (value: string) => void; label?: string; hint?: string; round?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [broken, setBroken] = useState<string | null>(null);
  const src = imageSrc(value);

  const upload = async (file?: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError("Images must be 5 MB or smaller."); return; }
    setBusy(true); setError(null);
    try { onChange(await uploadCatalogImage(file)); } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); }
  };

  return (
    <Field label={label} hint={hint ?? "Paste a link or upload"} error={error}>
      <div className="flex gap-3">
        <div className={cx("grid size-20 shrink-0 place-items-center overflow-hidden border border-line bg-sand-soft text-ink-faint", round ? "rounded-full" : "rounded-xl")}>
          {src && broken !== src
            ? <img src={src} alt="" className={cx("size-full", round ? "object-contain p-2" : "object-cover")} onError={() => setBroken(src)} />
            : <ImageOff size={20} />}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="relative">
            <Link2 size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
            <Input value={value} placeholder="https://… (Unsplash, Google Images, Drive…)" className="py-2.5 pl-9 text-sm"
              onChange={(event) => { setError(null); onChange(event.target.value); }}
              onBlur={(event) => onChange(normalizeImageUrl(event.target.value))} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-shell px-3 py-1.5 text-xs font-semibold hover:border-lagoon">
              {busy ? <Spinner /> : <Upload size={14} />} Upload file
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
            </label>
            {value && <button type="button" onClick={() => onChange("")} className="text-xs font-semibold text-ink-faint hover:text-bad">Remove image</button>}
          </div>
          {src && broken === src && (
            <p className="text-xs text-warn">This link does not open an image. On the image, right-click and choose <strong>Copy image address</strong>, then paste that.</p>
          )}
        </div>
      </div>
    </Field>
  );
}

/* ------------------------------------------------------------------ */
/* Small table helpers                                                   */
/* ------------------------------------------------------------------ */

export function RowActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex gap-1 md:justify-end">
      <button type="button" onClick={onEdit} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold text-lagoon hover:bg-lagoon-soft"><Pencil size={15} /> Edit</button>
      <button type="button" onClick={onDelete} aria-label="Delete" className="inline-flex items-center rounded-lg px-2.5 py-1.5 text-ink-faint hover:bg-bad-soft hover:text-bad"><Trash2 size={15} /></button>
    </div>
  );
}

export function Thumb({ src, round = false }: { src: string; round?: boolean }) {
  const [failed, setFailed] = useState(false);
  const url = imageSrc(src);
  return (
    <span className={cx("grid size-11 shrink-0 place-items-center overflow-hidden bg-sand-soft text-ink-faint ring-1 ring-line", round ? "rounded-full" : "rounded-lg")}>
      {url && !failed ? <img src={url} alt="" loading="lazy" onError={() => setFailed(true)} className={cx("size-full", round ? "object-contain p-1" : "object-cover")} /> : <ImageOff size={15} />}
    </span>
  );
}

export function Pill({ children, tone = "plain" }: { children: ReactNode; tone?: "plain" | "warn" | "ok" | "sun" }) {
  return <span className={cx("inline-flex items-center rounded-full px-2 py-0.5 text-[0.7rem] font-semibold",
    { plain: "bg-mist text-ink-soft ring-1 ring-line", warn: "bg-warn-soft text-warn", ok: "bg-ok-soft text-ok", sun: "bg-clay-soft text-sun-deep" }[tone])}>{children}</span>;
}

/* ------------------------------------------------------------------ */
/* Confirm before deleting                                              */
/* ------------------------------------------------------------------ */

export function ConfirmDelete({ name, detail, onCancel, onConfirm }: { name: string; detail?: string; onCancel: () => void; onConfirm: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center p-4" role="alertdialog" aria-modal="true" aria-label={`Delete ${name}`}>
      <button className="absolute inset-0 bg-[#1d3836]/40" aria-label="Cancel" onClick={onCancel} />
      <div className="card relative w-full max-w-md p-6">
        <h2 className="text-xl">Delete {name}?</h2>
        <p className="mt-2 text-sm text-ink-soft">{detail ?? "This cannot be undone."} If you only want it off the website for now, hide it instead.</p>
        {error && <Alert className="mt-4">{error}</Alert>}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <Button variant="danger" disabled={busy} onClick={async () => {
            setBusy(true); setError(null);
            try { await onConfirm(); } catch (caught) { setError((caught as Error).message); setBusy(false); }
          }}>{busy && <Spinner />} Delete</Button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* CSV import / export                                                  */
/* ------------------------------------------------------------------ */

export function CsvTools({ kind, columns, rows, onImported, help }: {
  kind: CatalogKind; columns: string[]; rows: Record<string, unknown>[]; onImported: () => void; help: ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const importFile = async (file?: File) => {
    if (!file) return;
    setBusy(true); setError(null); setResult(null);
    try {
      const parsed = parseCsv(await file.text());
      if (!parsed.length) throw new Error("The file has a header row but no data rows.");
      setResult(await importCatalogRows(kind, parsed));
      onImported();
    } catch (caught) { setError((caught as Error).message); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  };

  return (
    <div className="relative">
      <Button variant="secondary" onClick={() => setOpen((value) => !value)} aria-expanded={open}><FileUp size={16} /> Import / export</Button>
      {open && (
        <div className="card absolute right-0 top-full z-30 mt-2 w-[min(40rem,calc(100vw-2rem))] p-5 shadow-[var(--shadow-lift)]">
          <div className="flex flex-col gap-4">
            <div className="text-sm text-ink-soft">{help}</div>
            <div className="flex flex-wrap gap-2">
              <Button variant="ghost" size="sm" onClick={() => downloadText(`lanka-trip-${kind}.csv`, toCsv(columns, rows))}><Download size={15} /> Export CSV</Button>
              <Button variant="ghost" size="sm" onClick={() => downloadText(`lanka-trip-${kind}-template.csv`, toCsv(columns, []))}><Download size={15} /> Empty template</Button>
              <Button size="sm" disabled={busy} onClick={() => input.current?.click()}>{busy ? <Spinner /> : <FileUp size={15} />} Import CSV</Button>
              <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" onChange={(event) => void importFile(event.target.files?.[0])} />
            </div>
          </div>
          {error && <Alert className="mt-4">{error}</Alert>}
          {result && (
            <Alert tone={result.errors.length ? "warn" : "ok"} className="mt-4">
              {result.created} added, {result.updated} updated{result.errors.length ? `, ${result.errors.length} skipped:` : "."}
              {result.errors.length > 0 && (
                <ul className="mt-2 list-disc space-y-0.5 pl-5">
                  {result.errors.slice(0, 8).map((item) => <li key={item.row}>Row {item.row}: {item.message}</li>)}
                  {result.errors.length > 8 && <li>…and {result.errors.length - 8} more</li>}
                </ul>
              )}
            </Alert>
          )}
        </div>
      )}
    </div>
  );
}

/** Toggle chips for picking several names (interests). */
export function NameChips({ options, value, onChange }: { options: string[]; value: string[]; onChange: (value: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const on = value.some((item) => item.toLowerCase() === option.toLowerCase());
        return (
          <button key={option} type="button" aria-pressed={on}
            onClick={() => onChange(on ? value.filter((item) => item.toLowerCase() !== option.toLowerCase()) : [...value, option])}
            className={cx("rounded-full px-3 py-1.5 text-sm font-semibold transition", on ? "bg-lagoon text-white" : "bg-shell text-ink-soft ring-1 ring-line hover:ring-lagoon")}>
            {option}
          </button>
        );
      })}
    </div>
  );
}

export function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="grid gap-4 border-t border-line pt-5 first:border-0 first:pt-0">
      <legend className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-ink-faint">{title}</legend>
      {children}
    </fieldset>
  );
}
