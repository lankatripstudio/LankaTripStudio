import type { Metadata } from "next";
import { PageIntro } from "@/components/site/PageIntro";
import { AgenciesList } from "@/components/pages/AgenciesList";

export const metadata: Metadata = { title: "Travel agencies" };

export default function AgenciesPage() {
  return (
    <>
      <PageIntro eyebrow="Plan with a local agency" title="Let people who live here shape your trip">
        Choose a verified Sri Lankan agency, share your ideas, and receive a route designed around you.
      </PageIntro>
      <AgenciesList />
    </>
  );
}
