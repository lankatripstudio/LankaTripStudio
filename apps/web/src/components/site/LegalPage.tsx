"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Mail } from "lucide-react";
import { cx } from "@/lib/cx";
import { ContactEmail } from "@/components/site/ContactEmail";
import { useT, type TKey } from "@/lib/i18n";

export interface LegalSection { id: string; icon: ReactNode; title: TKey; short: TKey; body: ReactNode }

/**
 * Policy pages (Privacy, Terms) that are easy to scan: a contents list that follows you as you read,
 * a reading-progress bar, and every section opening with a one-line "In short".
 */
export function LegalPage({ sections, updated }: { sections: LegalSection[]; updated: TKey }) {
  const { t } = useT();
  const [current, setCurrent] = useState(sections[0]?.id);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    // The current section is the last one whose top has passed a line a third of the way down the screen.
    const onScroll = () => {
      const line = window.innerHeight * 0.34;
      let active = sections[0]?.id;
      for (const section of sections) {
        const node = document.getElementById(section.id);
        if (node && node.getBoundingClientRect().top <= line) active = section.id;
      }
      setCurrent(active);
      const body = document.getElementById("legal-body");
      if (body) {
        const rect = body.getBoundingClientRect();
        const total = rect.height - window.innerHeight * 0.6;
        setProgress(Math.max(0, Math.min(1, -rect.top / Math.max(total, 1))));
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, [sections]);

  const jump = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="container-page pb-20">
      <div aria-hidden className="fixed inset-x-0 top-0 z-[60] h-1 origin-left bg-sun transition-transform duration-150" style={{ transform: `scaleX(${progress})` }} />

      {/* Contents on phones: one row of chips that stays under the menu */}
      <nav aria-label={t("legal.onPage")} className="no-scrollbar sticky top-[4.6rem] z-30 -mx-4 mb-6 flex gap-2 overflow-x-auto bg-mist/90 px-4 py-2.5 backdrop-blur lg:hidden">
        {sections.map((section, index) => (
          <button key={section.id} type="button" onClick={() => jump(section.id)}
            className={cx("shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition", current === section.id ? "bg-lagoon text-white" : "bg-white text-ink-soft ring-1 ring-line")}>
            {index + 1}. {t(section.title)}
          </button>
        ))}
      </nav>

      <div className="grid items-start gap-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-12">
        <aside className="hidden lg:sticky lg:top-28 lg:block">
          <p className="mb-3 text-[0.7rem] font-bold uppercase tracking-[0.16em] text-ink-faint">{t("legal.onPage")}</p>
          <ol className="relative space-y-0.5 border-l-2 border-line">
            {sections.map((section) => (
              <li key={section.id}>
                <button type="button" onClick={() => jump(section.id)}
                  className={cx("-ml-0.5 flex w-full items-center gap-2.5 border-l-2 py-2 pl-4 text-left text-sm font-semibold transition",
                    current === section.id ? "border-sun text-lagoon-deep" : "border-transparent text-ink-faint hover:text-ink")}>
                  <span className={cx("[&>svg]:size-[15px]", current === section.id && "text-sun-deep")}>{section.icon}</span> {t(section.title)}
                </button>
              </li>
            ))}
          </ol>
          <div className="mt-8 rounded-2xl bg-lagoon-deep p-5 text-white">
            <p className="flex items-center gap-2 font-semibold"><Mail size={16} className="text-sun" /> {t("legal.questions")}</p>
            <p className="mt-1 text-sm text-white/75">{t("legal.write")}</p>
            <ContactEmail className="mt-3 block break-all text-sm font-semibold text-sun hover:underline" />
          </div>
        </aside>

        <div id="legal-body" className="space-y-5">
          <p className="inline-flex rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-ink-soft ring-1 ring-line">{t("legal.updated", { date: t(updated) })}</p>
          {sections.map((section, index) => (
            <section key={section.id} id={section.id} className={cx("scroll-mt-36 rounded-[1.5rem] bg-white p-6 ring-1 transition md:p-8 lg:scroll-mt-28",
              current === section.id ? "ring-lagoon/30 shadow-[0_20px_50px_-36px_rgb(22_58_56/0.5)]" : "ring-line")}>
              <div className="flex items-start gap-4">
                <span className={cx("grid size-11 shrink-0 place-items-center rounded-2xl transition", current === section.id ? "bg-sun text-ink" : "bg-lagoon-soft text-lagoon")}>
                  <span className="[&>svg]:size-5">{section.icon}</span>
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-ink-faint">{t("legal.section", { n: index + 1 })}</p>
                  <h2 className="mt-0.5 text-xl font-bold md:text-2xl">{t(section.title)}</h2>
                </div>
              </div>
              <p className="mt-5 rounded-xl bg-sand-soft px-4 py-3 text-[0.95rem] font-medium text-ink ring-1 ring-sun/25">
                <span className="mr-1.5 font-bold text-sun-deep">{t("legal.inShort")}</span>{t(section.short)}
              </p>
              <div className="mt-4 space-y-3 text-[0.95rem] leading-relaxed text-ink-soft [&_a]:font-semibold [&_a]:text-lagoon [&_li]:pl-1 [&_strong]:text-ink [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5">
                {section.body}
              </div>
            </section>
          ))}
          <div className="rounded-[1.5rem] bg-lagoon-deep p-6 text-white lg:hidden">
            <p className="flex items-center gap-2 font-semibold"><Mail size={16} className="text-sun" /> {t("legal.questions")}</p>
            <p className="mt-1 text-sm text-white/75">{t("legal.write")}</p>
            <ContactEmail className="mt-2 block break-all font-semibold text-sun" />
          </div>
        </div>
      </div>
    </div>
  );
}
