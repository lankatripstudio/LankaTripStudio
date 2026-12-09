import type { ReactNode } from "react";

/** Opening of a list page: a calm editorial header with a hand-written accent and a few numbers. */
export function ListIntro({ script, title, children, stats }: { script: string; title: string; children: ReactNode; stats: { value: string; label: string }[] }) {
  return (
    <header className="relative overflow-hidden pb-10 pt-32 sm:pt-36">
      <span aria-hidden className="pointer-events-none absolute -right-32 -top-40 size-[30rem] rounded-full bg-[radial-gradient(circle,rgb(245_174_34/0.22),transparent_65%)]" />
      <div className="container-page relative">
        <p className="script doc-rise text-3xl">{script}</p>
        <h1 className="doc-rise mt-3 max-w-4xl text-balance text-[clamp(2.4rem,6vw,4.4rem)] font-extrabold leading-[1.05] tracking-tight text-ink" style={{ ["--d" as string]: "100ms" }}>{title}</h1>
        <div className="doc-rise mt-5 max-w-2xl text-lg text-ink-soft" style={{ ["--d" as string]: "200ms" }}>{children}</div>
        <dl className="doc-rise mt-8 flex flex-wrap gap-x-10 gap-y-4" style={{ ["--d" as string]: "300ms" }}>
          {stats.map((s) => (
            <div key={s.label}><dt className="sr-only">{s.label}</dt><dd><span className="block text-3xl font-extrabold text-lagoon sm:text-4xl">{s.value}</span><span className="text-sm text-ink-faint">{s.label}</span></dd></div>
          ))}
        </dl>
      </div>
    </header>
  );
}
