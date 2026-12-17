import { PdfLegalArticle } from "@/components/PdfLegalArticle";
export const metadata = {
  title: "Terms and Conditions | Lanka Trip Studio",
  description:
    "Lanka Trip Studio Terms and Conditions from the supplied Privacy and Terms document.",
  alternates: { canonical: "/terms" },
  robots: { index: false, follow: true },
};
export default function Page() {
  return <PdfLegalArticle policy="terms" />;
}
