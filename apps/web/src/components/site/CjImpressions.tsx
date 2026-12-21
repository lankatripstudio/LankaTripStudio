import Script from "next/script";
import { getSiteConfig } from "@/lib/travel";

/**
 * CJ's page-impression tag (am.js), switched on or off in admin → Affiliate links.
 * Its address contains our PID by CJ's design; AIDs are never on the page.
 */
export async function CjImpressions() {
  if (process.env.NODE_ENV !== "production") return null;
  const { cjImpressionsPid } = await getSiteConfig();
  if (!cjImpressionsPid || !/^\d{4,12}$/.test(cjImpressionsPid)) return null;
  return <Script id="cj-impressions" strategy="afterInteractive" src={`https://www.anrdoezrs.net/am/${cjImpressionsPid}/impressions/page/am.js`} />;
}
