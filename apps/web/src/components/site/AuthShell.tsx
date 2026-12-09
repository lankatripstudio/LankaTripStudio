import type { ReactNode } from "react";
import { Logo } from "@/components/site/Logo";
import { Mountains } from "@/components/site/Patterns";

/** Split layout for sign-in screens: calm photo on one side, the form on the other. */
export function AuthShell({ title, subtitle, image = "/images/opt/hero-mirissa-1280.webp", quote, children }: {
  title: string; subtitle?: ReactNode; image?: string; quote?: string; children: ReactNode;
}) {
  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-lagoon lg:flex lg:flex-col">
        <Mountains className="text-lagoon-deep" />
        <div className="relative px-10 pt-8"><Logo light /></div>
        <div className="relative flex flex-1 items-center justify-center px-10">
          <div className="relative w-full max-w-[19rem]">
            <div aria-hidden className="absolute -bottom-8 -right-12 size-64 rounded-full bg-sun" />
            <div aria-hidden className="absolute -left-8 top-10 size-5 rounded-full bg-leaf" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" className="relative aspect-[4/5] w-full rounded-t-full rounded-b-[2rem] border-[6px] border-white object-cover shadow-[0_30px_60px_-30px_rgba(0,0,0,0.6)]" />
          </div>
        </div>
        {quote && <p className="relative mx-10 mb-14 max-w-md text-2xl font-semibold leading-snug text-white">{quote}</p>}
      </div>
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <div className="lg:hidden"><Logo /></div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <h1 className="text-4xl">{title}</h1>
          {subtitle && <div className="mt-2 text-ink-soft">{subtitle}</div>}
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </main>
  );
}
