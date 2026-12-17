import { PdfLegalArticle } from "@/components/PdfLegalArticle";
export const metadata = {
  title: "Cookie Policy | Lanka Trip Studio",
  description:
    "Lanka Trip Studio Cookie Policy from the supplied Privacy and Terms document.",
  alternates: { canonical: "/cookie-policy" },
  robots: { index: false, follow: true },
};
export default function Page() {
  return <PdfLegalArticle policy="cookie-policy" />;
}
