"use client";

import { useState, type ComponentProps } from "react";
import { cx } from "@/lib/cx";

/**
 * A plain <img>. When there is no photo yet (or the link is broken) it shows a calm
 * teal-and-gold placeholder instead, so a missing photo never looks like an error.
 */
export function SafeImage({ src, alt, className, ...rest }: ComponentProps<"img">) {
  const [failed, setFailed] = useState<unknown>(null);
  if (!src || failed === src) return <ImagePlaceholder className={className} label={alt || undefined} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" onError={() => setFailed(src)} className={className} {...rest} />;
}

export function ImagePlaceholder({ className, label }: { className?: string; label?: string }) {
  return (
    <div role="img" aria-label={label ?? "Photo coming soon"}
      className={cx("relative overflow-hidden bg-[linear-gradient(160deg,#1a6b66_0%,#135955_55%,#0d4441_100%)]", className)}>
      <span aria-hidden className="absolute -right-6 -top-6 size-24 rounded-full bg-sun/80" />
      <svg aria-hidden viewBox="0 0 400 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-1/2 w-full">
        <path fill="#0d4441" opacity=".7" d="M0 120V70l60-30 50 22 70-42 70 40 50-22 100 46V120Z" />
        <path fill="#0a3533" d="M0 120V92l80-18 70 16 80-24 90 26 80-14V120Z" />
      </svg>
    </div>
  );
}
