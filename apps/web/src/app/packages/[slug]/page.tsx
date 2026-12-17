import { TravelGallery } from "@/components/TravelGallery";
import { destinations } from "@/lib/discoveryContent";
import { notFound } from "next/navigation";
import { PublicArticle, ArticleSection } from "@/components/PublicArticle";
import { BookingInquiryForm } from "@/components/BookingInquiryForm";
import { packageIdeas } from "@/lib/packageIdeas";
export function generateStaticParams() {
  return packageIdeas.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const row = packageIdeas.find((x) => x.slug === slug);
  return {
    alternates: { canonical: `/packages/${slug}` },
    title: row
      ? `${row.name} journey idea | Lanka Trip Studio`
      : "Journey not found",
    description: row?.description,
    robots: { index: false, follow: true },
  };
}
export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const row = packageIdeas.find((x) => x.slug === slug);
  if (!row) notFound();
  return (
    <PublicArticle
      title={row.name}
      back={{ href: "/packages", label: "All journey ideas" }}
    >
      <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
        Sample itinerary. Tell us your dates and preferences to request current
        availability and a tailored quotation.
      </p>
      <p>{row.description}</p>
      <TravelGallery
        images={destinations
          .filter((place) =>
            row.route.some((stop) => place.name.includes(stop)),
          )
          .slice(0, 3)
          .map((place) => ({
            src: place.image,
            label: place.name + " scenery",
          }))}
      />
      <p className="font-bold">
        {row.days} days · {row.style} · Price on request
      </p>
      <ArticleSection title="Suggested day-by-day rhythm">
        <ol className="space-y-4">
          {Array.from({ length: row.days }, (_, i) => {
            const stop =
              row.route[
                Math.min(
                  Math.floor((i * row.route.length) / row.days),
                  row.route.length - 1,
                )
              ];
            return (
              <li key={i}>
                <h3 className="font-bold">
                  Day {i + 1} · {stop}
                </h3>
                <p>
                  {i === 0
                    ? "Arrive, settle in and keep the first outing light."
                    : i === row.days - 1
                      ? "Leave time for your onward transfer and confirm pickup before departure."
                      : `Use ${stop} as your base. Choose one main outing, allow for travel and leave time for a meal and rest. Activities depend on local conditions and your agreed itinerary.`}
                </p>
              </li>
            );
          })}
        </ol>
      </ArticleSection>
      <ArticleSection title="Inclusions and exclusions">
        <p>
          No services are included by viewing or requesting this route. Ask for
          a quotation listing transport, accommodation, meals, guiding,
          admission and any other requested services individually. Flights,
          visas, insurance and personal expenses must not be assumed included.
        </p>
      </ArticleSection>
      <ArticleSection title="Accommodation and access">
        <p>
          Accommodation level is to be agreed. Share your preferred room type,
          pace and access requirements so suitable options can be discussed
          before confirmation.
        </p>
      </ArticleSection>
      <ArticleSection title="Booking, changes and cancellation">
        <p>
          This is a booking request, not a confirmed booking. No payment is
          collected here. Availability, price, deposit conditions, supplier
          terms and cancellation policy must be agreed in the written quotation.
          There is no published cancellation schedule for this unapproved idea.
        </p>
      </ArticleSection>
      <ArticleSection title="Questions before requesting">
        <details>
          <summary className="cursor-pointer font-bold">
            Can I change the route or duration?
          </summary>
          <p>
            Yes. Include your priorities and available dates in your enquiry.
            The final itinerary is subject to feasibility and a written quote.
          </p>
        </details>
        <details className="mt-3">
          <summary className="cursor-pointer font-bold">
            Does an enquiry reserve this journey?
          </summary>
          <p>No. An enquiry starts a conversation. Services are reserved only after written confirmation.</p>
        </details>
      </ArticleSection>
      <ArticleSection title="Enquire about this journey">
        <BookingInquiryForm inline label={`Plan your ${row.name} journey`} notes={`Package enquiry: ${row.name}. Route: ${row.route.join(" to ")}.`} />
      </ArticleSection>
    </PublicArticle>
  );
}
