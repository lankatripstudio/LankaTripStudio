import { Suspense } from "react";
import { PackageDirectory } from "@/components/PackageDirectory";
import Link from "next/link";
export const metadata = {
  alternates: { canonical: "/packages" },
  title: "Sri Lanka journey ideas and packages | Lanka Trip Studio",
  description:
    "Compare cultural, coastal, wildlife and hill-country journey ideas. Request a tailored itinerary and quotation.",
};
export default function Page() {
  return (
    <main className="lts-container">
      <p className="lts-eyebrow">Find a starting point</p>
      <h1 className="lts-title">A journey shaped around you.</h1>
      <p className="lts-intro">
        Explore sample routes, then send an enquiry with your dates and preferences.
        We will confirm availability, inclusions and price before you book.
      </p>
      <p className="mt-4">
        <Link className="underline" href="/agencies">
          Browse the existing agency directory
        </Link>
      </p>
      <Suspense fallback={<p>Loading options...</p>}>
        <PackageDirectory />
      </Suspense>
    </main>
  );
}
