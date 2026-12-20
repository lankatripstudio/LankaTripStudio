"use client";

import { useEffect } from "react";
import { RotateCw, TriangleAlert } from "lucide-react";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="grid min-h-[60vh] place-items-center p-6 text-center">
      <div className="max-w-md">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-bad-soft text-bad"><TriangleAlert size={26} /></span>
        <h1 className="mt-5 text-2xl font-bold">This admin page hit a problem</h1>
        <p className="mt-2 text-sm text-ink-soft">Nothing was changed. Try again; if it keeps happening, check that the API is running.</p>
        <button type="button" onClick={reset} className="mt-6 inline-flex items-center gap-2 rounded-full bg-lagoon px-5 py-2.5 font-semibold text-white hover:bg-lagoon-deep"><RotateCw size={16} /> Try again</button>
        {error.digest && <p className="mt-6 text-xs text-ink-faint">Code: <span className="font-mono">{error.digest}</span></p>}
      </div>
    </div>
  );
}
