import type { Metadata } from "next";
import { PageIntro } from "@/components/site/PageIntro";
import { MyTrips } from "@/components/pages/MyTrips";

export const metadata: Metadata = { title: "My trips" };

export default function MyTripsPage() {
  return (
    <>
      <PageIntro eyebrow="Saved trips" title="Pick up where you left off">Enter the email you used when you saved a trip.</PageIntro>
      <MyTrips />
    </>
  );
}
