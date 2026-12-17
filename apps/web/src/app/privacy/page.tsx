import { PdfLegalArticle } from "@/components/PdfLegalArticle";
export const metadata = {
  title: "Privacy Policy | Lanka Trip Studio",
  description:
    "Lanka Trip Studio Privacy Policy from the supplied Privacy and Terms document.",
  alternates: { canonical: "/privacy" },
  robots: { index: false, follow: true },
};
export default function Page() {
  return <PdfLegalArticle policy="privacy-policy" />;
}
