import type { Metadata } from "next";
import { PageIntro } from "@/components/site/PageIntro";
import { Bookings } from "@/components/pages/Bookings";

export const metadata: Metadata = { title: "Bookings" };

export default function BookingsPage() {
  return (
    <>
      <PageIntro eyebrow="Bookings" title="Find a booking">Look up a booking with its reference, or sign in to see all of yours.</PageIntro>
      <Bookings />
    </>
  );
}
