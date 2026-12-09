"use client";

import Link from "next/link";
import { CloudOff } from "lucide-react";

export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-page grid min-h-[70vh] place-items-center pt-24 text-center">
      <div>
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-sand text-sun-deep"><CloudOff size={26} /></span>
        <h1 className="mt-6 text-3xl font-bold">We couldn&apos;t load this page</h1>
        <p className="mt-3 text-ink-soft">Our travel service did not answer. Please try again in a moment.</p>
        <div className="mt-8 flex justify-center gap-3">
          <button onClick={reset} className="rounded-full bg-lagoon px-6 py-3 font-semibold text-white hover:bg-lagoon-deep">Try again</button>
          <Link href="/" className="rounded-full border border-line bg-shell px-6 py-3 font-semibold hover:border-lagoon">Home</Link>
        </div>
      </div>
    </div>
  );
}
