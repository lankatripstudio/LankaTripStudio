import { Suspense, type ReactNode } from "react";
import { SiteHeader } from "@/components/site/SiteHeader";

/**
 * Sign-in and sign-up screens: the shared island backdrop, the site menu, and one card in the middle —
 * an illustration on the left, the form on the right. On phones the illustration becomes a short banner.
 */
export function AuthShell({ title, subtitle, image, imageAlt, footer, children, nav = true }: {
  title: ReactNode; subtitle?: ReactNode; image: "sigiriya" | "beach"; imageAlt: string; footer?: ReactNode; children: ReactNode; nav?: boolean;
}) {
  const base = `/images/opt/auth-${image}`;
  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/opt/subhero-1920.webp" srcSet="/images/opt/subhero-960.webp 960w, /images/opt/subhero-1920.webp 1920w" sizes="100vw" alt=""
          className="size-full object-cover object-[20%_100%] sm:object-bottom" />
      </div>
      {nav && <Suspense fallback={null}><SiteHeader /></Suspense>}

      <main id="main" className="flex flex-1 items-center justify-center px-4 pb-28 pt-24 sm:px-6 sm:pt-28 lg:pb-16">
        <div className="doc-rise grid w-full max-w-[54rem] overflow-hidden rounded-[2rem] bg-white/95 p-2.5 shadow-[0_40px_80px_-40px_rgb(22_58_56/0.45)] ring-1 ring-black/5 backdrop-blur md:grid-cols-[0.85fr_1fr]">
          <div className="relative h-40 overflow-hidden rounded-[1.5rem] sm:h-52 md:h-auto md:min-h-[32rem]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${base}-800.webp`} srcSet={`${base}-480.webp 480w, ${base}-800.webp 800w`} sizes="(min-width: 768px) 24rem, 100vw"
              alt={imageAlt} className="absolute inset-0 size-full object-cover object-[50%_62%] md:object-center" />
          </div>
          <div className="flex flex-col justify-center px-4 pb-6 pt-7 sm:px-8 md:px-10 md:py-10">
            <h1 className="text-[1.9rem] font-extrabold leading-tight text-lagoon-deep sm:text-[2.2rem]">{title}</h1>
            {subtitle && <div className="mt-1.5 text-ink-soft">{subtitle}</div>}
            <div className="mt-7">{children}</div>
            {footer && <div className="mt-7 text-center text-sm text-ink-soft">{footer}</div>}
          </div>
        </div>
      </main>
    </div>
  );
}
