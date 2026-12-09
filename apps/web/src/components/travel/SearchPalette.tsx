"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, MapPin, Compass, BedDouble, CornerDownLeft, X, Loader2 } from "lucide-react";
import { cx } from "@/lib/cx";

interface Entry { type: "destination" | "activity" | "hotel"; slug: string; title: string; subtitle: string; keywords: string }

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5158").replace(/\/+$/, "");
const HREF = { destination: "/destinations/", activity: "/activities/", hotel: "/hotels/" } as const;
const LABEL = { destination: "Destinations", activity: "Activities", hotel: "Hotels" } as const;
const ICON = { destination: MapPin, activity: Compass, hotel: BedDouble } as const;

let cache: Promise<Entry[]> | null = null;
function loadIndex() {
  cache ??= fetch(`${API}/api/travel/search-index`).then((r) => { if (!r.ok) throw new Error(); return r.json() as Promise<Entry[]>; })
    .catch((error) => { cache = null; throw error; });
  return cache;
}

const fold = (value: string) => value.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]+/g, " ");

/** Scores an entry: whole-title prefix > word prefix > contains; every typed word must be found somewhere. */
function score(entry: Entry, words: string[]) {
  const title = fold(entry.title), sub = fold(entry.subtitle), keys = fold(entry.keywords);
  let total = 0;
  for (const word of words) {
    if (title.startsWith(word)) total += 12;
    else if (new RegExp(`\\b${word}`).test(title)) total += 8;
    else if (title.includes(word)) total += 5;
    else if (new RegExp(`\\b${word}`).test(sub)) total += 3;
    else if (keys.includes(word) || sub.includes(word)) total += 1.5;
    else return 0;
  }
  return total + (entry.type === "destination" ? 3 : entry.type === "activity" ? 1 : 0);
}

export function SearchButton({ light }: { light?: boolean }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if ((event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing)) { event.preventDefault(); setOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Search destinations, activities and hotels" aria-keyshortcuts="Control+K /" title="Search  ( / )"
        className={cx("grid size-10 place-items-center rounded-full transition",
          light ? "text-white hover:bg-white/15" : "text-ink hover:bg-lagoon-soft hover:text-lagoon")}>
        <Search size={19} strokeWidth={2.2} aria-hidden />
      </button>
      {open && <Palette onClose={() => setOpen(false)} />}
    </>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    loadIndex().then(setEntries).catch(() => setFailed(true));
    input.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, []);

  const results = useMemo(() => {
    if (!entries) return [];
    const words = fold(query).split(/\s+/).filter(Boolean);
    if (!words.length) return entries.filter((e) => e.type === "destination").slice(0, 8);
    return entries.map((entry) => ({ entry, s: score(entry, words) })).filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s).slice(0, 30).map((r) => r.entry);
  }, [entries, query]);
  const grouped = (["destination", "activity", "hotel"] as const).map((type) => ({ type, items: results.filter((r) => r.type === type).slice(0, 8) })).filter((g) => g.items.length);
  const flat = grouped.flatMap((g) => g.items);

  const go = useCallback((entry: Entry) => { onClose(); router.push(`${HREF[entry.type]}${entry.slug}`); }, [onClose, router]);

  useEffect(() => { listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" }); }, [active]);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") { event.preventDefault(); onClose(); }
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((i) => Math.min(flat.length - 1, i + 1)); }
    if (event.key === "ArrowUp") { event.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    if (event.key === "Enter" && flat[active]) { event.preventDefault(); go(flat[active]); }
  };

  let index = -1;
  return (
    <div className="fixed inset-0 z-[90] flex items-start justify-center bg-[#041514]/60 px-4 pt-[10vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Search" onMouseDown={(e) => e.stopPropagation()} onKeyDown={onKeyDown}
        className="doc-rise w-full max-w-xl overflow-hidden rounded-3xl bg-white shadow-2xl" style={{ ["--d" as string]: "0ms" }}>
        <div className="flex items-center gap-3 border-b border-line px-5">
          <Search size={20} className="text-lagoon" aria-hidden />
          <input ref={input} value={query} onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            placeholder="Search Sigiriya, whale watching, a hotel…" aria-label="Search" role="combobox" aria-expanded="true"
            aria-controls="search-results" aria-activedescendant={flat[active] ? `sr-${active}` : undefined}
            className="h-16 flex-1 bg-transparent text-lg outline-none placeholder:text-ink-faint" />
          <button onClick={onClose} aria-label="Close search" className="grid size-9 place-items-center rounded-full text-ink-faint hover:bg-mist hover:text-ink"><X size={18} /></button>
        </div>
        <ul id="search-results" ref={listRef} role="listbox" className="max-h-[60vh] overflow-y-auto p-2">
          {!entries && !failed && <li className="flex items-center gap-2 px-4 py-6 text-sm text-ink-faint"><Loader2 size={16} className="animate-spin" /> Loading…</li>}
          {failed && <li className="px-4 py-6 text-sm text-bad">Search is not available right now. Please try again shortly.</li>}
          {entries && !flat.length && <li className="px-4 py-8 text-center text-sm text-ink-faint">No matches for “{query}”. Try a town, an activity or a hotel name.</li>}
          {grouped.map((group) => (
            <li key={group.type} role="presentation">
              <p className="px-3 pb-1 pt-3 text-[0.68rem] font-semibold uppercase tracking-[0.2em] text-ink-faint">{query ? LABEL[group.type] : "Popular destinations"}</p>
              <ul role="presentation">
                {group.items.map((entry) => {
                  index++;
                  const i = index;
                  const Icon = ICON[entry.type];
                  return (
                    <li key={`${entry.type}-${entry.slug}`} id={`sr-${i}`} data-index={i} role="option" aria-selected={i === active}
                      onMouseEnter={() => setActive(i)} onClick={() => go(entry)}
                      className={cx("flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5", i === active ? "bg-lagoon-soft" : "")}>
                      <span className={cx("grid size-9 shrink-0 place-items-center rounded-xl", i === active ? "bg-lagoon text-white" : "bg-mist text-lagoon")}><Icon size={17} aria-hidden /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold text-ink">{entry.title}</span>
                        {entry.subtitle && <span className="block truncate text-xs text-ink-faint">{entry.subtitle}</span>}
                      </span>
                      {i === active && <CornerDownLeft size={15} className="text-lagoon" aria-hidden />}
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-5 py-2.5 text-xs text-ink-faint">↑ ↓ to move · Enter to open · Esc to close</p>
      </div>
    </div>
  );
}
