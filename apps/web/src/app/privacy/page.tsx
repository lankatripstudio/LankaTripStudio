import { ArticleSection } from "@/components/PublicArticle";
import { PolicyArticle, policyMetadata } from "@/components/PolicyArticle";

export const metadata = policyMetadata("Privacy | Lanka Trip Studio", "/privacy",
  "How Lanka Trip Studio uses information from travel plans, bookings and inquiries.");

export default function PrivacyPage() {
  return (
    <PolicyArticle title="Privacy">
      <ArticleSection title="Information you provide">
        <p>Registration uses your name, email address and password. The planner uses travel dates, destinations, preferences, group size and any child ages entered to build your itinerary. If you save a draft or submit an inquiry, booking or consultation request, the service stores information from that form, which may include your country, phone number, contact preference and additional notes.</p>
      </ArticleSection>
      <ArticleSection title="How information is used and shared">
        <p>Lanka Trip Studio uses this information to maintain accounts, retrieve saved plans, answer inquiries and support bookings. The site, API and database handle these requests. The configured email service sends booking or inquiry notifications, and an agency chosen for your inquiry receives relevant details. An external provider processes the information you give it on its own website.</p>
      </ArticleSection>
      <ArticleSection title="Browser storage and third-party services">
        <p>The site uses browser storage for sign-in, saved draft lookup and trip baskets. Signing out clears stored sign-in details. You can also clear the site’s browser storage, which may remove access to locally saved selections. Map and linked services may receive technical information when you use them.</p>
      </ArticleSection>
      <ArticleSection title="Retention, transfers and privacy requests">
        <p>Clearing browser storage leaves records previously submitted to the service in place. For the retention period applicable to your records, processing locations or transfer safeguards, contact support. You can also use that address to ask for a copy, correction or deletion of your information.</p>
      </ArticleSection>
    </PolicyArticle>
  );
}
