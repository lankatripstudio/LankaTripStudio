import type { ReactNode } from "react";
import { SubHeroBackdrop } from "@/components/site/SubHeroBackdrop";

/** Opening of a list page: a calm editorial header with a hand-written accent and a few numbers. */
export function ListIntro({ script, title, children, stats }: { script: ReactNode; title: ReactNode; children: ReactNode; stats: { value: string; label: ReactNode }[] }) {
  return (
    <header className="relative isolate overflow-hidden pb-14 pt-28 sm:pt-36 md:pb-20">
      <SubHeroBackdrop />
      <div className="container-page relative">
        <p className="script doc-rise text-3xl">{script}</p>
        <h1 className="doc-rise mt-3 max-w-4xl text-balance text-[clamp(2.4rem,6vw,4.4rem)] font-extrabold leading-[1.05] tracking-tight text-ink" style={{ ["--d" as string]: "100ms" }}>{title}</h1>
        <div className="doc-rise mt-5 max-w-2xl text-lg text-ink-soft" style={{ ["--d" as string]: "200ms" }}>{children}</div>
        <dl className="doc-rise mt-8 flex flex-wrap gap-x-10 gap-y-4" style={{ ["--d" as string]: "300ms" }}>
          {stats.map((s, i) => (
            <div key={i}><dt className="sr-only">{s.label}</dt><dd><span className="block text-3xl font-extrabold text-lagoon sm:text-4xl">{s.value}</span><span className="text-sm text-ink-faint">{s.label}</span></dd></div>
          ))}
        </dl>
      </div>
    </header>
  );
}
