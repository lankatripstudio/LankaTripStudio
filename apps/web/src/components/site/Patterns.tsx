import { cx } from "@/lib/cx";

/** Torn-paper edge (as in the reference design). Fills with currentColor. */
export function TornEdge({ position = "bottom", className }: { position?: "top" | "bottom"; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1440 60" preserveAspectRatio="none"
      className={cx("pointer-events-none absolute inset-x-0 h-6 w-full md:h-10", position === "bottom" ? "-bottom-px" : "-top-px rotate-180", className)}>
      <path fill="currentColor" d="M0 60V22l38 9 31-14 44 12 29-8 52 15 37-17 41 11 34-6 46 14 30-12 49 8 26-10 55 16 33-15 40 9 45-7 28 12 51-16 36 10 42-5 30 13 47-14 39 8 26-9 50 15 35-11 44 7 31-12 48 14 29-6 41 10 37-13 43 8 32-9 52 12 28-7 39 10 26-6V60Z" />
    </svg>
  );
}

/** Soft layered mountains and palms silhouette for section bottoms. */
export function Mountains({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1440 160" preserveAspectRatio="none" className={cx("pointer-events-none absolute inset-x-0 bottom-0 h-24 w-full md:h-40", className)}>
      <path fill="currentColor" opacity="0.35" d="M0 160V96l120-52 110 44 140-70 150 76 120-40 160 58 140-82 170 74 130-34 200 70V160Z" />
      <path fill="currentColor" opacity="0.6" d="M0 160v-38l150-30 130 30 160-46 170 52 150-24 180 40 160-50 180 44 160-18V160Z" />
      <path fill="currentColor" d="M0 160v-18c80-14 160-20 260-8s180 10 280-4 200-10 300 2 220 12 320-2 200-8 280 4V160Z" />
    </svg>
  );
}

/** Cloud-shaped panel (used for the "Need a hand?" band). */
export function CloudShape({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1200 70" preserveAspectRatio="none" className={cx("pointer-events-none absolute inset-x-0 -top-[2.4rem] h-10 w-full", className)}>
      <path fill="currentColor" d="M0 70c20-30 60-46 100-36 18-26 62-34 88-12 24-30 78-30 100 2 26-20 70-18 90 8 30-28 84-24 104 10 22-18 60-16 78 6 34-34 96-32 120 6 26-20 66-18 86 6 28-26 80-24 100 8 22-16 58-14 76 6 30-30 90-30 112 4 18-14 48-12 64 4 24-22 70-24 92 2 20-12 40-8 50 6V70Z" />
    </svg>
  );
}
