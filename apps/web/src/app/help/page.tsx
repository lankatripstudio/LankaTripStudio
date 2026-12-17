import { Suspense } from "react";
import { PublicArticle, ArticleSection } from "@/components/PublicArticle";
import { HelpInquiry } from "@/components/HelpInquiry";
import { helpFaqs } from "@/lib/helpFaqs";
export const metadata = {
  alternates: { canonical: "/help" },
  title: "Free trip planning help | Lanka Trip Studio",
  description:
    "Ask for help with a Sri Lanka activity, journey or travel plan. Get Help requests are free.",
};
export default function Page() {
  return (
    <PublicArticle title="A little help goes a long way.">
      <p>
        Tell us what you are planning and where you need a hand. Get Help is
        free; there is no payment step.
      </p>
      <Suspense>
        <HelpInquiry />
      </Suspense>
      {["Booking", "Visa", "Transport", "Safety"].map((group) => (
        <ArticleSection title={group} key={group}>
          {helpFaqs
            .filter(([category]) => category === group)
            .map(([, question, answer]) => (
              <details
                key={question}
                className="border-b border-[#123a4a]/15 py-3"
              >
                <summary className="cursor-pointer font-bold">
                  {question}
                </summary>
                <p className="mt-3">{answer}</p>
              </details>
            ))}
        </ArticleSection>
      ))}
    </PublicArticle>
  );
}
