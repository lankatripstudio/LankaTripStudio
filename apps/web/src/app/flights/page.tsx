import { FlightRequest } from "@/components/FlightRequest";
export const metadata = {
  alternates: { canonical: "/flights" },
  title: "Flight request | Lanka Trip Studio",
  description:
    "Plan a return, one-way or multi-city flight request. No live fares, availability or ticketing are offered on this page.",
};
export default function Page() {
  return (
    <main className="lts-container">
      <p className="lts-eyebrow">Bring your journey together</p>
      <h1 className="lts-title">Your next chapter starts here.</h1>
      <p className="lts-intro">
        Choose your route and tell us what you need. Flight options require a
        separate quotation and confirmation. This is a request interface, with
        no live inventory or payment step.
      </p>
      <FlightRequest />
      <section className="my-10 grid gap-6 sm:grid-cols-3">
        {[
          [
            "How it works",
            "Choose a route, add travellers, review the details and contact us to discuss available options. A ticket exists only after it is issued.",
          ],
          [
            "Baggage",
            "Allowances depend on airline, fare and route. Ask for checked and cabin baggage terms, special items and change conditions with your quotation.",
          ],
          [
            "Entry requirements",
            "Check passport, transit and entry rules for every country on your route. Use the official Sri Lanka ETA portal before travel.",
          ],
        ].map(([title, text]) => (
          <div className="rounded-2xl bg-white p-6" key={title}>
            <h2 className="font-editorial text-xl">{title}</h2>
            <p className="mt-3 text-sm leading-7">{text}</p>
          </div>
        ))}
      </section>
      <section>
        <h2 className="font-editorial text-2xl">Flight request questions</h2>
        {[
          [
            "Is this a confirmed flight?",
            "No. A request or preview does not hold seats or issue a ticket.",
          ],
          [
            "Can I request assistance?",
            "Yes. Select the assistance preference and agree a private channel for necessary details. Do not enter medical information here.",
          ],
          [
            "Are all listed airports connected directly?",
            "No. Airport choices let you describe a journey; connections and services must be checked separately.",
          ],
          [
            "Where do I check Sri Lanka entry rules?",
            "Check the official ETA portal at eta.gov.lk and your transit country’s official guidance before travelling.",
          ],
        ].map(([question, answer]) => (
          <details key={question} className="border-b py-4">
            <summary className="cursor-pointer font-bold">{question}</summary>
            <p className="mt-3 text-sm">{answer}</p>
          </details>
        ))}
      </section>
    </main>
  );
}
