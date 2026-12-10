import Link from "next/link";
import { ArticleSection } from "@/components/PublicArticle";
import { PolicyArticle, policyMetadata } from "@/components/PolicyArticle";

export const metadata = policyMetadata("Cancellations and refunds | Lanka Trip Studio", "/refunds",
  "Find the right cancellation and refund process for your booking.");

export default function RefundsPage() {
  return (
    <PolicyArticle title="Cancellations and refunds">
      <ArticleSection title="Bookings made through Lanka Trip Studio">
        <p>Open your confirmation in <Link href="/bookings" className="font-semibold underline">Bookings</Link> and submit a cancellation request for the relevant item when that option is available. Otherwise, contact support with the booking reference and the item you want to cancel. The booking team reviews the item’s policy and any amount due. Keep the request acknowledgment and wait for a decision before treating the booking as cancelled.</p>
      </ArticleSection>
      <ArticleSection title="Agency bookings">
        <p>If you accepted a proposal and booked with a travel agency, use the contact and cancellation instructions on the agency’s confirmation. Ask the agency to confirm the cancellation, applicable fees and any refund in writing.</p>
      </ArticleSection>
      <ArticleSection title="Bookings with an external provider">
        <p>Use the external provider’s booking-management page or the support contact in its confirmation. Its booking terms govern the request, any fees and the payment adjustment.</p>
      </ArticleSection>
    </PolicyArticle>
  );
}
