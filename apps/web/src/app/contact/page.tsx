import { Suspense } from "react";
import { PublicArticle, ArticleSection } from "@/components/PublicArticle";
import { RequestForm } from "@/components/RequestForm";
import { SUPPORT_EMAIL } from "@/lib/publicSite";
export const metadata = {
  alternates: { canonical: "/contact" },
  title: "Contact | Lanka Trip Studio",
  description:
    "Ask about Sri Lanka trip planning or get help with an existing Lanka Trip Studio journey.",
};
export default function Page() {
  return (
    <PublicArticle title="Let?s talk about your trip.">
      <ArticleSection title="Email us">
        <a className="underline" href={`mailto:${SUPPORT_EMAIL}`}>
          {SUPPORT_EMAIL}
        </a>
        <p>
          Include your booking reference if you already have one. Opening your
          email app does not send a message; review and send it yourself.
        </p>
        <p>
          Sri Lanka time: UTC+5:30. For an agency or external booking, use the
          contact details on the provider?s confirmation.
        </p>
      </ArticleSection>
      <ArticleSection title="Urgent assistance">
        <p>
          This is not an emergency service. Seek local emergency assistance or
          ask your accommodation for immediate help. Do not wait for an enquiry
          response in an emergency.
        </p>
      </ArticleSection>
      <Suspense>
        <RequestForm kind="contact" />
      </Suspense>
    </PublicArticle>
  );
}
