import Link from "next/link";
import { cx } from "@/lib/cx";

/** Logo mark + wordmark set in the same lettering as the logo artwork: LANKA TRIP / — STUDIO —. */
export function Logo({ light = false, className, size = "md", href = "/", label = "Lanka Trip Studio home" }: {
  light?: boolean; className?: string; size?: "md" | "lg"; href?: string; label?: string;
}) {
  return (
    <Link href={href} className={cx("group flex items-center gap-2.5", className)} aria-label={label}>
      <Mark className={size === "lg" ? "size-12" : "size-10"} />
      <Wordmark light={light} size={size} />
    </Link>
  );
}

export function Mark({ className }: { className?: string }) {
  return (
    <span className={cx("grid shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-1 ring-black/5", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/logo-mark-96.png" srcSet="/images/logo-mark-96.png 1x, /images/logo-mark-192.png 2x" alt="" width={40} height={40} className="size-[86%] object-contain" />
    </span>
  );
}

export function Wordmark({ light = false, size = "md" }: { light?: boolean; size?: "md" | "lg" }) {
  return (
    <span className={cx("flex flex-col items-center leading-none", light ? "text-white" : "text-ink")}>
      <span className={cx("whitespace-nowrap font-semibold uppercase tracking-[0.14em]", size === "lg" ? "text-[1.35rem]" : "text-[0.98rem]")}>Lanka Trip</span>
      <span className={cx("mt-1 flex w-full items-center gap-1.5 font-medium uppercase", size === "lg" ? "text-[0.6rem] tracking-[0.55em]" : "text-[0.5rem] tracking-[0.5em]",
        light ? "text-white/80" : "text-ink-soft")}>
        <span className={cx("h-px flex-1", light ? "bg-white/60" : "bg-ink-soft/60")} />
        <span className="-mr-[0.5em]">Studio</span>
        <span className={cx("h-px flex-1", light ? "bg-white/60" : "bg-ink-soft/60")} />
      </span>
    </span>
  );
}
