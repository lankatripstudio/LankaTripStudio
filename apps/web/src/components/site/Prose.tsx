import type { ReactNode } from "react";

/** Readable long-form text for policy and info pages. */
export function Prose({ children, updated }: { children: ReactNode; updated?: string }) {
  return (
    <div className="container-page py-12 md:py-16">
      <article className="card mx-auto max-w-3xl p-7 md:p-12 [&_h2]:mt-10 [&_h2]:text-2xl [&_h2:first-child]:mt-0 [&_li]:mt-2 [&_p]:mt-4 [&_p]:text-ink-soft [&_ul]:mt-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:text-ink-soft [&_a]:font-semibold [&_a]:text-lagoon">
        {updated && <p className="!mt-0 text-sm !text-ink-faint">Last updated {updated}</p>}
        {children}
      </article>
    </div>
  );
}
