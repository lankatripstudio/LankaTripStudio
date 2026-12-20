import type { Metadata } from "next";
import { PageIntro } from "@/components/site/PageIntro";
import { Bookings } from "@/components/pages/Bookings";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Bookings" };

export default function BookingsPage() {
  return (
    <>
      <PageIntro eyebrow={<T k="bk.eyebrow" />} title={<T k="bk.title" />}><T k="bk.intro" /></PageIntro>
      <Bookings />
    </>
  );
}
