import Link from "next/link";
import { PublicArticle, ArticleSection } from "@/components/PublicArticle";
import {
  legalDrafts,
  legalContactDraft,
  LEGAL_EFFECTIVE_DATE,
  LEGAL_EFFECTIVE_DATE_LABEL,
} from "@/lib/legalDrafts";

function DraftText({ text }: { text: string }) {
  return (
    <>
      {text
        .replaceAll("\u007f", "•")
        .split(/(\[TODO: [^\]]+\])/g)
        .map((part, index) =>
          part.startsWith("[TODO: ") ? (
            <mark
              key={index}
              className="rounded bg-amber-100 px-1 text-amber-950"
            >
              {part}
            </mark>
          ) : (
            part
          ),
        )}
    </>
  );
}

export function PdfLegalArticle({
  policy,
}: {
  policy: keyof typeof legalDrafts;
}) {
  const draft = legalDrafts[policy];
  const sections = draft.content.split(/\n(?=\d+\. )/);
  return (
    <PublicArticle
      title={draft.title}
      back={{ href: "/", label: "Back to Lanka Trip Studio" }}
    >
      <p
        role="note"
        className="rounded-xl border border-amber-700/30 bg-amber-50 p-5 text-sm leading-7 text-amber-950"
      >
        Version 1.0 · Effective date:{" "}
        <time dateTime={LEGAL_EFFECTIVE_DATE}>
          {LEGAL_EFFECTIVE_DATE_LABEL}
        </time>
        .
      </p>
      <div className="space-y-8">
        {sections.map((section, index) => {
          const [heading, ...lines] = section.split("\n");
          return /^\d+\. /.test(heading) ? (
            <ArticleSection key={index} title={heading}>
              <div className="whitespace-pre-line leading-8">
                <DraftText text={lines.join("\n")} />
              </div>
            </ArticleSection>
          ) : (
            <div key={index} className="whitespace-pre-line text-sm leading-8">
              <DraftText text={section} />
            </div>
          );
        })}
      </div>
      <ArticleSection title="Contact">
        <p className="whitespace-pre-line leading-8">
          <DraftText text={legalContactDraft} />
        </p>
        {
          <Link
            href="/contact"
            className="inline-block font-semibold underline underline-offset-4"
          >
            Contact Lanka Trip Studio
          </Link>
        }
      </ArticleSection>
      <nav
        aria-label="Related policies"
        className="flex flex-wrap gap-4 border-t border-[#123a4a]/15 pt-5 text-sm font-semibold"
      >
        {[
          ["/privacy", "Privacy Policy"],
          ["/terms", "Terms and Conditions"],
          ["/cookie-policy", "Cookie Policy"],
          ["/affiliate-disclosure", "Affiliate Disclosure"],
        ].map(([href, label]) => (
          <Link
            key={href}
            className="underline underline-offset-4 hover:text-[#46636c]"
            href={href}
          >
            {label}
          </Link>
        ))}
      </nav>
    </PublicArticle>
  );
}
