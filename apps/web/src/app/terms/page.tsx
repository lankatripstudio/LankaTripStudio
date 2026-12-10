import Link from "next/link";
import { ArticleSection } from "@/components/PublicArticle";
import { PolicyArticle, policyMetadata } from "@/components/PolicyArticle";

export const metadata = policyMetadata("Terms | Lanka Trip Studio", "/terms",
  "Understand the planner, agency inquiries, direct checkout and external bookings.");

export default function TermsPage() {
  return (
    <PolicyArticle title="Terms of service">
      <ArticleSection title="Planning and booking">
        <p>Lanka Trip Studio helps you plan a route, browse services and submit booking or agency inquiries. Check travel times, accessibility and availability with the relevant provider before relying on an itinerary. A saved plan or an inquiry does not confirm a reservation.</p>
      </ArticleSection>
      <ArticleSection title="Who provides the service and takes payment">
        <p>Online payments through Lanka Trip Studio are currently unavailable. For an existing Lanka Trip Studio booking, review your quote and confirmation for the services, responsible supplier, total, currency and payment instructions. Contact support if responsibility or fees are unclear.</p>
        <p>For an agency inquiry, review and confirm the agency’s proposal, payment terms and responsibilities directly with that agency. If you book on an external provider’s website, that provider handles payment and booking support under its own terms.</p>
      </ArticleSection>
      <ArticleSection title="Problems with a booking">
        <p>Contact the party named on your confirmation and keep your quote and booking reference. For a Lanka Trip Studio booking or a problem using this website, contact support. See <Link href="/refunds" className="font-semibold underline">cancellations and refunds</Link> for the request process.</p>
      </ArticleSection>
    </PolicyArticle>
  );
}
