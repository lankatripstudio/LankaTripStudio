"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import { en, type Dict } from "@/lib/i18n/en";
import { enPages, type PagesDict } from "@/lib/i18n/pages/en";
import { fetchSiteText, saveSiteText } from "@/lib/adminTravelApi";
import { AdminHeader } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { Alert, Skeleton, Spinner } from "@/components/ui/Feedback";
import { cx } from "@/lib/cx";
import { useNotice } from "@/components/ui/Toast";

type Key = keyof Dict | keyof PagesDict;

/** The About page's text lives with the page texts; the admin can edit all of it here. */
const ABOUT = Object.fromEntries(Object.entries(enPages).filter(([key]) => key.startsWith("about."))) as Record<string, string>;
const DEFAULTS = { ...en, ...ABOUT } as Record<Key, string>;

/** Plain names for the About page boxes. */
const ABOUT_LABELS: Record<string, string> = {
  "about.eyebrow": "Small line above the heading", "about.title": "Page heading", "about.intro": "Intro text",
  "about.plan": "Main button", "about.seeDest": "Second button",
  "about.story": "Story · small line", "about.story.title": "Story · heading", "about.story.p1": "Story · paragraph 1", "about.story.p2": "Story · paragraph 2",
  "about.stat.dest": "Numbers · destinations label", "about.stat.exp": "Numbers · experiences label", "about.stat.stay": "Numbers · stays label", "about.stat.steps": "Numbers · steps label",
  "about.how": "How it works · small line", "about.how.title": "How it works · heading",
  "about.s1.t": "Step 1 · title", "about.s1.x": "Step 1 · text", "about.s2.t": "Step 2 · title", "about.s2.x": "Step 2 · text", "about.s3.t": "Step 3 · title", "about.s3.x": "Step 3 · text",
  "about.care": "Promises · small line", "about.care.title": "Promises · heading",
  "about.v1.t": "Promise 1 · title", "about.v1.x": "Promise 1 · text", "about.v2.t": "Promise 2 · title", "about.v2.x": "Promise 2 · text",
  "about.v3.t": "Promise 3 · title", "about.v3.x": "Promise 3 · text", "about.v4.t": "Promise 4 · title", "about.v4.x": "Promise 4 · text",
  "about.ready": "Closing box · small line", "about.ready.title": "Closing box · heading", "about.contact": "Closing box · contact button",
};

/** Sections in the order they appear on the website. Keys not listed here are not editable. */
const SECTIONS: { id: string; title: string; where: string }[] = [
  { id: "contact", title: "Contact details", where: "Footer, Contact page and Privacy page" },
  { id: "about", title: "About us page", where: "The About page. What you write here is shown in every language." },
  { id: "hero", title: "Home · Top banner", where: "The first thing visitors see on the home page" },
  { id: "steps", title: "Home · Easy steps", where: "The four planning steps" },
  { id: "band", title: "Home · Golden band", where: "The yellow strip with a button" },
  { id: "dest", title: "Home · Destinations", where: "Popular destinations section" },
  { id: "ways", title: "Home · Two ways to travel", where: "Plan with us, or pick specific places" },
  { id: "why", title: "Home · Why us", where: "Why travel with Lanka Trip Studio" },
  { id: "partners", title: "Home · Booking partners", where: "Partner logos section" },
  { id: "cta", title: "Home · Need a hand?", where: "Help box near the bottom" },
  { id: "close", title: "Closing band", where: "Yellow band above the footer on every page" },
  { id: "footer", title: "Footer", where: "Bottom of every page" },
  { id: "nav", title: "Menu", where: "Top menu and phone menu" },
  { id: "pre", title: "Loading screen", where: "Shown while the home page opens" },
  { id: "qp", title: "Quick planner", where: "Small planner on the home page" },
  { id: "pace", title: "Trip pace", where: "Relaxed, moderate and packed" },
  { id: "int", title: "Interest names", where: "Names shown for each interest" },
];
const HIDDEN = new Set<string>(["nav.openMenu", "nav.closeMenu", "lang.label", "lang.soon", "nav.things", "nav.explore"]);

const WORDS: Record<string, string> = {
  title: "Heading", title1: "Heading (first part)", title2: "Heading (second part)", script: "Handwritten word", text: "Text", sub: "Short text",
  cta: "Button", cta2: "Second button", eyebrow: "Small line above", badge: "Badge", tag: "Label", button: "Button", all: "Link to all",
  p1: "Point 1", p2: "Point 2", p3: "Point 3", p4: "Point 4", email: "Email address", phone: "Phone / WhatsApp (leave empty to hide)",
  address: "Address", reply: "Reply time", about: "About text", rights: "Copyright line", tagline: "Tagline", more: "Link text", note: "Note",
};
function label(key: string) {
  if (ABOUT_LABELS[key]) return ABOUT_LABELS[key];
  const [, ...rest] = key.split(".");
  const last = rest[rest.length - 1] ?? key;
  const prefix = rest.length > 1 ? `${rest.slice(0, -1).map((part) => /^\d+$/.test(part) ? `Step ${part}` : part.length === 1 ? `Card ${part.toUpperCase()}` : part).join(" · ")} · ` : "";
  if (key.startsWith("int.")) return rest.join(".");
  return prefix + (WORDS[last] ?? last.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase()));
}

export default function WebsiteText() {
  const [saved, setSaved] = useState<Record<string, string> | null>(null);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [section, setSection] = useState(SECTIONS[0].id);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useNotice<string>();

  useEffect(() => {
    fetchSiteText().then(({ text }) => { setSaved(text); setDraft(text); }).catch((e: Error) => setError(e.message));
  }, []);

  const keys = useMemo(() => (Object.keys(DEFAULTS) as Key[]).filter((key) => !HIDDEN.has(key)), []);
  const value = (key: Key) => draft[key] ?? DEFAULTS[key];
  const changes = saved ? keys.filter((key) => (draft[key] ?? "") !== (saved[key] ?? "")).length : 0;
  const editedIn = (id: string) => keys.filter((key) => key.startsWith(`${id}.`) && draft[key] !== undefined && draft[key] !== DEFAULTS[key]).length;

  const visible = query.trim()
    ? keys.filter((key) => `${key} ${DEFAULTS[key]} ${draft[key] ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()))
    : keys.filter((key) => key.startsWith(`${section}.`));

  const update = (key: Key, next: string) => setDraft((current) => {
    const copy = { ...current };
    if (next === DEFAULTS[key]) delete copy[key]; else copy[key] = next;
    return copy;
  });

  const save = async () => {
    setBusy(true); setError(null); setNotice(null);
    try {
      const { text } = await saveSiteText(draft);
      setSaved(text); setDraft(text);
      setNotice("Saved. The website shows the new text within a few minutes.");
    } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); }
  };

  const current = SECTIONS.find((item) => item.id === section);

  return (
    <>
      <AdminHeader title="Website text" description="Change the words on the home page, About page, menu, footer and contact details. Leave a box as it is to keep the original text." />
      {error && <Alert className="mb-4">{error}</Alert>}
      {notice && <Alert tone="ok" className="mb-4">{notice}</Alert>}

      {!saved ? <Skeleton className="h-96" /> : (
        <div className="grid gap-6 lg:grid-cols-[17rem_1fr]">
          <aside className="space-y-3 lg:sticky lg:top-6 lg:self-start">
            <label className="relative block">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find any text…" className="py-2.5 pl-9 text-sm" />
            </label>
            <nav aria-label="Sections" className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
              {SECTIONS.map((item) => (
                <button key={item.id} type="button" onClick={() => { setSection(item.id); setQuery(""); }}
                  className={cx("flex shrink-0 items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold transition",
                    !query && section === item.id ? "bg-lagoon text-white" : "bg-white text-ink-soft ring-1 ring-line hover:text-ink lg:bg-transparent lg:ring-0 lg:hover:bg-white")}>
                  <span className="truncate">{item.title}</span>
                  {editedIn(item.id) > 0 && <span className={cx("rounded-full px-1.5 text-[0.65rem]", !query && section === item.id ? "bg-white/20" : "bg-sand text-sun-deep")}>{editedIn(item.id)}</span>}
                </button>
              ))}
            </nav>
          </aside>

          <section className="min-w-0 rounded-2xl border border-line bg-white p-5 md:p-6">
            <h2 className="text-xl font-semibold">{query ? `Results for “${query}”` : current?.title}</h2>
            <p className="mt-1 text-sm text-ink-faint">{query ? `${visible.length} texts found` : current?.where}</p>
            <div className="mt-6 grid gap-5">
              {visible.length === 0 && <p className="text-sm text-ink-soft">Nothing matches that search.</p>}
              {visible.map((key) => {
                const edited = draft[key] !== undefined && draft[key] !== DEFAULTS[key];
                const long = DEFAULTS[key].length > 70 || value(key).length > 70;
                return (
                  <div key={key}>
                    <div className="mb-1.5 flex items-center justify-between gap-3">
                      <label htmlFor={`t-${key}`} className="text-sm font-semibold">{label(key)}{query && <span className="ml-2 text-xs font-normal text-ink-faint">{SECTIONS.find((s) => key.startsWith(`${s.id}.`))?.title}</span>}</label>
                      {edited && (
                        <button type="button" onClick={() => update(key, DEFAULTS[key])} className="inline-flex items-center gap-1 text-xs font-semibold text-lagoon hover:underline">
                          <RotateCcw size={12} /> Use original
                        </button>
                      )}
                    </div>
                    {long
                      ? <Textarea id={`t-${key}`} rows={3} value={value(key)} onChange={(e) => update(key, e.target.value)} className={cx(edited && "border-sun bg-sand-soft")} />
                      : <Input id={`t-${key}`} value={value(key)} onChange={(e) => update(key, e.target.value)} className={cx(edited && "border-sun bg-sand-soft")} />}
                    {edited && <p className="mt-1 text-xs text-ink-faint">Original: {DEFAULTS[key] || "(empty)"}</p>}
                    {/\{\w+\}/.test(DEFAULTS[key]) && <p className="mt-1 text-xs text-ink-faint">Keep {DEFAULTS[key].match(/\{\w+\}/g)!.join(", ")} — it is filled in automatically.</p>}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {saved && changes > 0 && (
        <div className="sticky bottom-4 z-30 mt-6 flex items-center justify-between gap-3 rounded-2xl bg-dusk px-5 py-3 text-white shadow-[var(--shadow-lift)]">
          <p className="text-sm">{`${changes} unsaved ${changes === 1 ? "change" : "changes"}`}</p>
          <div className="flex gap-2">
            <Button variant="outlineLight" onClick={() => setDraft(saved)}>Undo</Button>
            <Button onClick={() => void save()} disabled={busy}>{busy && <Spinner />} Save changes</Button>
          </div>
        </div>
      )}
    </>
  );
}
