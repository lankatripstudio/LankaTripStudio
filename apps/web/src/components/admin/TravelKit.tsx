"use client";
/* eslint-disable @next/next/no-img-element -- admin previews of arbitrary image links */

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowDown, ArrowUp, Check, CheckCircle2, Copy, ExternalLink, ImageOff, Link2, Plus, ShieldCheck, Upload, Wand2, X } from "lucide-react";
import { imageSrc, uploadCatalogImage } from "@/lib/adminCatalogApi";
import { fetchTravelCatalog, previewLink, type LinkPreview, type TravelCatalog } from "@/lib/adminTravelApi";
import { normalizeImageUrl } from "@/lib/imageUrl";
import { Field, Input, Select } from "@/components/ui/Field";
import { Spinner } from "@/components/ui/Feedback";
import { cx } from "@/lib/cx";
import { useNotice } from "@/components/ui/Toast";

/* ---------------- data hook ---------------- */

export function useTravelCatalog() {
  const [data, setData] = useState<TravelCatalog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useNotice<{ tone: "ok" | "bad"; text: string }>();
  const reload = useCallback(async () => {
    try { setData(await fetchTravelCatalog()); setError(null); } catch (caught) { setError((caught as Error).message); } finally { setLoading(false); }
  }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void reload(); }, [reload]);
  useEffect(() => { if (!notice) return; const t = window.setTimeout(() => setNotice(null), 5000); return () => window.clearTimeout(t); }, [notice, setNotice]);
  return { data, error, loading, notice, setNotice, reload, setData };
}

/* ---------------- partner link → commission link ---------------- */

/**
 * Paste a Booking.com / Agoda / GetYourGuide link. The server cleans it (removes other people's tracking),
 * shows the commission link we will use, warns about duplicates, and offers to fill the form from the link.
 */
export function PartnerLinkField({ label, kind, value, onChange, onSuggest, exceptId, hint }: {
  label: string; kind: "hotel" | "activity" | "any"; value: string; onChange: (value: string) => void;
  onSuggest?: (suggestion: NonNullable<LinkPreview["suggestion"]>) => void; exceptId?: string | null; hint?: string;
}) {
  const [result, setPreview] = useState<LinkPreview | null>(null);
  const preview = value.trim() ? result : null;
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const last = useRef("");

  useEffect(() => {
    const url = value.trim();
    if (!url) { last.current = ""; return; }
    if (url === last.current) return;
    const timer = window.setTimeout(async () => {
      last.current = url;
      setBusy(true);
      try {
        const next = await previewLink(url, kind, exceptId);
        setPreview(next);
        // Replace the pasted link with the clean partner page straight away (other people's tracking removed).
        if (next.ok && next.changed && next.cleanUrl) { last.current = next.cleanUrl; onChange(next.cleanUrl); }
      }
      catch (caught) { setPreview({ ok: false, message: (caught as Error).message }); }
      finally { setBusy(false); }
    }, 450);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onChange is a new function on every render
  }, [value, kind, exceptId]);

  const copy = async (text: string) => { await navigator.clipboard.writeText(text); setCopied(true); window.setTimeout(() => setCopied(false), 1600); };

  return (
    <Field label={label} hint={hint ?? "Paste the partner page link"}>
      <div className="relative">
        <Link2 size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
        <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://…" className="py-2.5 pl-9 pr-9 text-sm" spellCheck={false} />
        {busy && <Spinner className="absolute right-3 top-1/2 -translate-y-1/2" />}
      </div>
      {preview && !preview.ok && preview.message && (
        <p className="mt-2 flex items-start gap-1.5 text-xs font-medium text-bad"><AlertTriangle size={14} className="mt-px shrink-0" /> {preview.message}</p>
      )}
      {preview?.ok && (
        <div className="mt-2 space-y-2 rounded-xl border border-line bg-white p-3 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-ok"><CheckCircle2 size={14} /> {preview.partnerName} link</p>
          {preview.changed && (
            <p className="text-ink-soft">Other tracking and session parts were removed from the pasted link, so only our commission link is used.</p>
          )}
          {preview.duplicate && (
            <p className="flex items-start gap-1.5 font-medium text-warn"><AlertTriangle size={14} className="mt-px shrink-0" /> Already in the catalog as “{preview.duplicate.name}”.</p>
          )}
          <div className="rounded-lg bg-sand-soft p-2.5">
            <p className="flex items-center gap-1.5 font-semibold text-ink"><ShieldCheck size={14} className="text-palm" /> Our commission link</p>
            {preview.tracked && preview.commissionLink ? (
              <>
                <p className="mt-1 break-all font-mono text-[0.7rem] text-ink-soft">{preview.commissionLink}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" onClick={() => copy(preview.commissionLink!)} className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2 py-1 font-semibold hover:border-lagoon">
                    {copied ? <Check size={12} /> : <Copy size={12} />} {copied ? "Copied" : "Copy"}
                  </button>
                  <a href={preview.commissionLink} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2 py-1 font-semibold hover:border-lagoon"><ExternalLink size={12} /> Test link</a>
                </div>
                <p className="mt-1.5 text-ink-faint">Visitors never see this on our pages: buttons open /go/…, and the server adds it when they click.</p>
              </>
            ) : (
              <p className="mt-1 text-warn">Not ready — missing {preview.missing?.join(", ")}. Until then visitors go to the plain partner page (no commission). Add it in Affiliate links.</p>
            )}
          </div>
          {onSuggest && preview.suggestion?.name && (
            <button type="button" onClick={() => onSuggest(preview.suggestion!)} className="inline-flex items-center gap-1.5 rounded-lg bg-lagoon px-3 py-1.5 font-semibold text-white hover:bg-lagoon-deep">
              <Wand2 size={13} /> Fill empty fields from this link
            </button>
          )}
        </div>
      )}
    </Field>
  );
}

/* ---------------- several photos ---------------- */

export function ImageListField({ value, onChange, label = "Photos", max = 12 }: { value: string[]; onChange: (value: string[]) => void; label?: string; max?: number }) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [broken, setBroken] = useState<Set<string>>(new Set());

  const add = (raw: string) => {
    const links = raw.split(/\s*\n\s*|\s+(?=https?:\/\/)/).map((v) => normalizeImageUrl(v.trim())).filter(Boolean);
    const bad = links.find((link) => !/^(https?:\/\/|\/uploads\/|\/images\/)/i.test(link));
    if (bad) { setError("Use image links that start with https://"); return; }
    onChange([...new Set([...value, ...links])].slice(0, max)); setDraft(""); setError(null);
  };
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setError(null);
    try {
      const added: string[] = [];
      for (const file of [...files].slice(0, max - value.length)) {
        if (file.size > 5 * 1024 * 1024) { setError(`${file.name} is larger than 5 MB.`); continue; }
        added.push(await uploadCatalogImage(file));
      }
      onChange([...value, ...added].slice(0, max));
    } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); }
  };
  const move = (i: number, dir: -1 | 1) => { const next = [...value]; [next[i], next[i + dir]] = [next[i + dir], next[i]]; onChange(next); };

  return (
    <Field label={label} hint={`First photo is the cover · up to ${max}`} error={error}>
      {value.length > 0 && (
        <ul className="mb-3 grid grid-cols-3 gap-2">
          {value.map((src, i) => (
            <li key={src} className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-line bg-sand-soft">
              {broken.has(src) ? <div className="grid size-full place-items-center text-center text-[0.65rem] text-warn"><ImageOff size={16} /> Not an image</div>
                : <img src={imageSrc(src)} alt="" className="size-full object-cover" referrerPolicy="no-referrer" onError={() => setBroken((s) => new Set(s).add(src))} />}
              {i === 0 && <span className="absolute left-1 top-1 rounded bg-sun px-1.5 text-[0.6rem] font-bold text-ink">COVER</span>}
              <div className="absolute inset-x-1 bottom-1 flex justify-end gap-1 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
                {i > 0 && <IconBtn label="Move earlier" onClick={() => move(i, -1)}><ArrowUp size={12} /></IconBtn>}
                {i < value.length - 1 && <IconBtn label="Move later" onClick={() => move(i, 1)}><ArrowDown size={12} /></IconBtn>}
                <IconBtn label="Remove photo" onClick={() => onChange(value.filter((v) => v !== src))}><X size={12} /></IconBtn>
              </div>
            </li>
          ))}
        </ul>
      )}
      {value.length < max && (
        <div className="flex gap-2">
          <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Paste image link(s)…" className="py-2.5 text-sm"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(draft); } }} />
          <button type="button" onClick={() => add(draft)} disabled={!draft.trim()} className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-line bg-shell px-3 text-sm font-semibold hover:border-lagoon disabled:opacity-50"><Plus size={15} /> Add</button>
          <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-line bg-shell px-3 text-sm font-semibold hover:border-lagoon">
            {busy ? <Spinner /> : <Upload size={15} />}<span className="sr-only sm:not-sr-only">Upload</span>
            <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { void upload(e.target.files); e.target.value = ""; }} />
          </label>
        </div>
      )}
      <p className="mt-1.5 text-xs text-ink-faint">Only use photos you have the right to use (your own, the hotel’s press kit with permission, or free-licence sites). Do not copy photos from Booking.com, Agoda or GetYourGuide.</p>
    </Field>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-6 place-items-center rounded bg-white/95 text-ink shadow hover:text-lagoon">{children}</button>;
}

/* ---------------- destinations (first = main) ---------------- */

export function DestinationPicker({ options, value, onChange }: { options: { id: string; name: string; region: string }[]; value: string[]; onChange: (value: string[]) => void }) {
  const [extra, setExtra] = useState("");
  const name = (id: string) => options.find((o) => o.id === id)?.name ?? "Unknown";
  return (
    <div className="space-y-2">
      <Select value={value[0] ?? ""} onChange={(e) => onChange(e.target.value ? [e.target.value, ...value.slice(1).filter((v) => v !== e.target.value)] : value.slice(1))}>
        <option value="">Choose the main destination…</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.name} — {o.region || "Sri Lanka"}</option>)}
      </Select>
      {value.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {value.slice(1).map((id) => (
            <span key={id} className="inline-flex items-center gap-1 rounded-full bg-lagoon-soft px-2.5 py-1 text-xs font-semibold text-lagoon-deep">
              Also: {name(id)}
              <button type="button" aria-label={`Remove ${name(id)}`} onClick={() => onChange(value.filter((v) => v !== id))} className="hover:text-bad"><X size={12} /></button>
            </span>
          ))}
          {value.length < 6 && (
            <select value={extra} onChange={(e) => { if (e.target.value) onChange([...value, e.target.value]); setExtra(""); }}
              className={cx("rounded-full border border-dashed border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink-soft")} aria-label="Also show in another destination">
              <option value="">+ Also show in…</option>
              {options.filter((o) => !value.includes(o.id)).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          )}
        </div>
      )}
    </div>
  );
}

export const linkHost = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
