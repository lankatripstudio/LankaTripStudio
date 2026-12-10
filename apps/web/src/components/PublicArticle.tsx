import Link from "next/link";
import type { ReactNode } from "react";

export function PublicArticle({ title, back, children }: {
  title: string;
  back?: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-8">
      {back && <Link href={back.href} className="text-sm font-semibold underline">{back.label}</Link>}
      <article className="mt-4 space-y-6 rounded-3xl border border-border bg-white p-6 sm:p-10">
        <h1 className="font-editorial text-3xl font-bold text-[#0c0f12] sm:text-4xl">{title}</h1>
        {children}
      </article>
    </main>
  );
}

export function ArticleSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2 text-sm leading-relaxed">
      <h2 className="font-editorial text-xl font-bold text-[#0c0f12]">{title}</h2>
      {children}
    </section>
  );
}
