import { PdfLegalArticle } from "@/components/PdfLegalArticle";
export const metadata = {
  title: "Affiliate Disclosure | Lanka Trip Studio",
  description:
    "Lanka Trip Studio Affiliate Disclosure from the supplied Privacy and Terms document.",
  alternates: { canonical: "/affiliate-disclosure" },
  robots: { index: false, follow: true },
};
export default function Page() {
  return <PdfLegalArticle policy="affiliate-disclosure" />;
}
