"use client";

import { useState, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { isUnsplash, photo, photoCredit, photoSrcSet } from "@/lib/travelShared";

/**
 * A captioned photo in the article. If the link stops working the whole figure disappears quietly —
 * we never show a broken image or a stand-in photo of something else.
 */
export function Figure({ src, alt, caption, className, ratio = "aspect-[3/2]", size = "md", priority, sizes, credit: creditOverride }: {
  src: string; alt: string; caption?: ReactNode; className?: string; ratio?: string; size?: "sm" | "md" | "lg"; priority?: boolean; sizes?: string;
  credit?: ReactNode;
}) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) return null;
  const credit = creditOverride ?? (isUnsplash(src) ? "Unsplash" : photoCredit(src) || null);
  return (
    <figure className={cx("group", className)}>
      <div className={cx("relative overflow-hidden rounded-[1.5rem] bg-sand", ratio)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo(src, size)} srcSet={photoSrcSet(src) || undefined} sizes={sizes ?? "(min-width: 1024px) 60vw, 100vw"}
          alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : undefined}
          referrerPolicy="no-referrer" onError={() => setBroken(true)}
          className="absolute inset-0 size-full object-cover transition duration-700 ease-out group-hover:scale-[1.02]" />
      </div>
      {(caption || credit) && (
        <figcaption className="mt-2.5 flex items-baseline justify-between gap-4 text-[0.8rem] text-ink-faint">
          <span className="text-ink-soft">{caption}</span>
          {credit && <span className="shrink-0 text-[0.66rem] uppercase tracking-[0.16em]">Photo · {credit}</span>}
        </figcaption>
      )}
    </figure>
  );
}

