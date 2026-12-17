import Link from "next/link";
export default function NotFound() {
  return (
    <main className="mx-auto max-w-3xl px-5 py-24 text-center">
      <p className="font-bold tracking-widest">404 · A DIFFERENT TURN</p>
      <h1 className="font-editorial mt-5 text-4xl">
        Let’s get your journey back on track.
      </h1>
      <p className="my-6">
        This page could not be found. Discover a destination or return to your
        trip plan.
      </p>
      <div className="flex flex-wrap justify-center gap-5">
        <Link className="underline" href="/">
          Home
        </Link>
        <Link className="underline" href="/destinations">
          Explore destinations
        </Link>
        <Link className="underline" href="/help">
          Get Help
        </Link>
      </div>
    </main>
  );
}
