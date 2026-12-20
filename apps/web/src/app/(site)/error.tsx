"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CloudOff, RotateCw, WifiOff } from "lucide-react";
import { useT, TRich } from "@/lib/i18n";

/** Friendly page when something fails to load: says why when we can tell (offline), and offers a retry. */
export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const { t } = useT();
  const [offline, setOffline] = useState(false);
  const [retrying, setRetrying] = useState(false);
  useEffect(() => {
    console.error(error);
    const update = () => setOffline(!navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, [error]);
  const Icon = offline ? WifiOff : CloudOff;

  return (
    <div className="container-page grid min-h-[75vh] place-items-center pb-16 pt-28 text-center">
      <div className="max-w-md">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-sand text-sun-deep"><Icon size={28} /></span>
        <h1 className="mt-6 text-3xl font-bold">{offline ? t("err.offline") : t("err.title")}</h1>
        <p className="mt-3 text-ink-soft">
          {offline ? t("err.offline.x") : t("err.text")}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" disabled={retrying} onClick={() => { setRetrying(true); reset(); setTimeout(() => setRetrying(false), 1500); }}
            className="inline-flex items-center gap-2 rounded-full bg-lagoon px-6 py-3 font-semibold text-white transition hover:bg-lagoon-deep disabled:opacity-70">
            <RotateCw size={17} className={retrying ? "animate-spin" : ""} /> {t("err.try")}
          </button>
          <Link href="/" className="rounded-full border border-line bg-white px-6 py-3 font-semibold hover:border-lagoon">{t("err.home")}</Link>
        </div>
        {error.digest && <p className="mt-8 text-xs text-ink-faint"><TRich k="err.code" nodes={{ code: <span className="font-mono">{error.digest}</span> }} /></p>}
      </div>
    </div>
  );
}
