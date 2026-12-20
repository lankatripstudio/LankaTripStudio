"use client";

import { useState, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { photo, photoSrcSet } from "@/lib/travelShared";
import { useT } from "@/lib/i18n";

/**
 * A photo, or — when there is none yet or the link is broken — a "title card" in the documentary style:
 * the name set large over a deep teal gradient with a sun disc. It never looks like an error.
 */
export function Photo({ src, alt, size = "sm", className, imgClassName, label, kicker, eager, monogram, sizes, fallback }: {
  src?: string | null; alt: string; size?: "sm" | "md" | "lg"; className?: string; imgClassName?: string;
  label?: string; kicker?: string; eager?: boolean; monogram?: string; sizes?: string;
  /** Shown instead of the title card when there is no photo or it fails to load. */
  fallback?: ReactNode;
}) {
  // label="" gives a plain title card (used where the name is already printed on top).
  const url = photo(src, size);
  const [failed, setFailed] = useState<string | null>(null);
  if ((!url || failed === url) && fallback) return <>{fallback}</>;
  if (!url || failed === url) return <TitleCard className={className} label={label ?? alt} kicker={kicker} monogram={monogram} />;
  return (
    <div className={cx("relative overflow-hidden bg-lagoon-deep", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} srcSet={photoSrcSet(src) || undefined} sizes={sizes ?? (size === "lg" ? "100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw")} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : undefined}
        referrerPolicy="no-referrer" onError={() => setFailed(url)}
        className={cx("absolute inset-0 size-full object-cover", imgClassName)} />
    </div>
  );
}

const PALETTES = [
  { bg: "from-[#1a6b66] via-[#135955] to-[#0b3b39]", sun: "bg-sun/85", hill: ["#0d4441", "#0a3533"] },
  { bg: "from-[#245a73] via-[#1b4a5f] to-[#102f3d]", sun: "bg-[#ffd27a]/80", hill: ["#163e50", "#0f2c39"] },
  { bg: "from-[#2f6b3e] via-[#24562f] to-[#163a1f]", sun: "bg-sun/80", hill: ["#1d4726", "#13311a"] },
  { bg: "from-[#8a4b2a] via-[#723c21] to-[#4a2615]", sun: "bg-[#ffcf6b]/85", hill: ["#5b3019", "#3f2111"] },
  { bg: "from-[#3b4f7a] via-[#2e3f63] to-[#1c2741]", sun: "bg-[#ffb86b]/80", hill: ["#25334f", "#182237"] },
];

const initials = (text: string) => text.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter((w) => w.length > 2 || /^[A-Z0-9]/.test(w))
  .filter((w) => !/^(the|and|with|from|hotel|resort|villa|by|of|to|in|at)$/i.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "LT";

/**
 * Placeholder in the documentary "title card" style. Colours vary by name so a grid never looks identical.
 * label="" with monogram shows large initials instead of the name (for cards that print the name below).
 */
export function TitleCard({ label, kicker, className, monogram }: { label: string; kicker?: string; className?: string; monogram?: string }) {
  const key = label || monogram || kicker || "x";
  const seed = [...key].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const palette = PALETTES[seed % PALETTES.length];
  const sunX = 8 + (seed % 64);
  const sunTop = -14 - (seed % 3) * 6;
  return (
    <div role="img" aria-label={label || monogram || "Photo coming soon"} className={cx("relative overflow-hidden bg-gradient-to-br text-white", palette.bg, className)}>
      <span aria-hidden className={cx("absolute size-36 rounded-full blur-[1px]", palette.sun)} style={{ left: `${sunX}%`, top: `${sunTop}%` }} />
      <svg aria-hidden viewBox="0 0 400 140" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[55%] w-full">
        <path fill={palette.hill[0]} opacity=".65" d={seed % 2 ? "M0 140V78l58-30 52 24 72-46 72 44 52-24 94 50V140Z" : "M0 140V90l70-40 60 30 60-50 80 50 60-20 70 30V140Z"} />
        <path fill={palette.hill[1]} d="M0 140V104l84-20 70 18 84-26 92 28 70-16V140Z" />
      </svg>
      {monogram && !label && (
        <span aria-hidden className="rank-outline absolute right-4 top-1/2 -translate-y-1/2 text-7xl font-extrabold tracking-tight text-white/45">{initials(monogram)}</span>
      )}
      {(label || kicker) && <div className="absolute inset-x-0 bottom-0 p-4">
        {kicker && <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-sun/90">{kicker}</p>}
        {label && <p className="line-clamp-2 text-lg font-bold leading-tight text-white/95">{label}</p>}
      </div>}
    </div>
  );
}

/**
 * Stand-in for a hotel that has no photo yet: a warm sand card with a line drawing of a
 * tropical villa, the hotel's area and a quiet "photos coming soon" note. Drawn, never a
 * stock photo, so it can't be mistaken for the real place.
 */
export function HotelPlaceholder({ name, where, className, large }: { name: string; where?: string; className?: string; large?: boolean }) {
  const { t } = useT();
  const seed = [...name].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const sunX = 232 + (seed % 56);
  const tones = [
    "from-[#fbf3e4] via-[#f7ead2] to-[#efdcb9]",
    "from-[#eef5f3] via-[#e1eeeb] to-[#cfe3df]",
    "from-[#fdf0e6] via-[#f8e1cf] to-[#f0cdb2]",
  ];
  return (
    <div role="img" aria-label={`${name} — photos coming soon`}
      className={cx("relative isolate overflow-hidden bg-gradient-to-b", tones[seed % tones.length], className)}>
      <svg aria-hidden viewBox="0 0 400 250" preserveAspectRatio={large ? "xMidYMid meet" : "xMidYMax slice"}
        className={cx("absolute inset-x-0 top-0 w-full", large ? "h-[68%] pt-6" : "h-full")}>
        <circle cx={sunX} cy="78" r={large ? 30 : 44} fill="#f5ae22" opacity=".85" />
        {!large && <path d="M0 196c60-14 118-16 176-6s132 10 224-8v68H0Z" fill="#135955" opacity=".09" />}
        <g fill="none" stroke="#135955" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          {/* villa */}
          <path d="M120 200v-62h150v62" />
          <path d="M108 140l87-42 87 42" />
          <path d="M150 112v-20h14v13" />
          <path d="M120 166h150" opacity=".5" />
          <path d="M140 200v-22a10 10 0 0 1 20 0v22M185 200v-22a10 10 0 0 1 20 0v22M230 200v-22a10 10 0 0 1 20 0v22" />
          <path d="M140 156v-8h18v8M186 156v-8h18v8M232 156v-8h18v8" />
          {/* palms */}
          <path d="M70 200c4-30 4-56 0-82" />
          <path d="M70 118c-14-10-30-10-42-2M70 118c-4-16-16-26-30-28M70 118c10-14 26-18 40-12M70 118c12-6 28-2 36 8M70 118c2-14 10-24 22-28" />
          <path d="M330 200c-3-24-2-44 4-64" />
          <path d="M334 136c-12-8-26-8-36-1M334 136c-2-13-12-21-24-23M334 136c9-11 22-14 33-9M334 136c10-4 23-1 29 7" />
          {/* ground + water lines */}
          <path d="M20 200h360" />
          <path d="M60 216h70M160 216h110M300 216h50M100 230h90M220 230h70" opacity=".35" />
        </g>
      </svg>
      <div className={cx("absolute inset-x-0 flex items-end justify-between gap-3", large ? "top-0 p-6" : "bottom-0 p-3.5")}>
        {where && <span className={cx("truncate font-semibold text-lagoon-deep/80", large ? "text-sm" : "text-[0.7rem]")}>{where}</span>}
        <span className={cx("ml-auto shrink-0 rounded-full bg-white/80 font-semibold uppercase tracking-[0.14em] text-lagoon-deep/70 backdrop-blur", large ? "px-3 py-1.5 text-[0.68rem]" : "px-2 py-0.5 text-[0.58rem]")}>{t("media.soon")}</span>
      </div>
    </div>
  );
}
