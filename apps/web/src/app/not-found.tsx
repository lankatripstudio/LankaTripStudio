import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-mist px-6 text-center">
      <div>
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-lagoon-soft text-lagoon"><Compass size={26} /></span>
        <h1 className="mt-6 text-4xl">This path isn&apos;t on the map</h1>
        <p className="mt-3 text-ink-soft">The page may have moved. Let&apos;s get you somewhere lovely instead.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="rounded-full bg-lagoon px-6 py-3 font-semibold text-white hover:bg-lagoon-deep">Home</Link>
          <Link href="/plan" className="rounded-full border border-line bg-shell px-6 py-3 font-semibold hover:border-lagoon">Plan a trip</Link>
        </div>
      </div>
    </main>
  );
}
