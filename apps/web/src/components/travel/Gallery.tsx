"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X, Expand } from "lucide-react";
import { cx } from "@/lib/cx";
import { photo } from "@/lib/travelShared";
import { Photo } from "@/components/travel/Media";
import { Reveal } from "@/components/site/Reveal";

/** Editorial photo grid; click opens a full-screen viewer (arrow keys, Esc). */
export function Gallery({ images, name, caption }: { images: string[]; name: string; caption?: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const list = images.slice(0, 12);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((dir: number) => setOpen((i) => i == null ? i : (i + dir + list.length) % list.length), [list.length]);

  useEffect(() => {
    if (open == null) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, close, step]);

  if (!list.length) return null;
  const layout = ["sm:col-span-2 sm:row-span-2", "", "", "sm:col-span-2", "", ""];
  return (
    <>
      <div className="grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] sm:grid-cols-4">
        {list.map((src, i) => (
          <Reveal key={src} delay={i * 70} from="zoom" className={cx(list.length > 2 ? layout[i % layout.length] : "sm:col-span-2 sm:row-span-2", "h-full")}>
            <button onClick={() => setOpen(i)} className="group relative block size-full overflow-hidden rounded-2xl" aria-label={`Open photo ${i + 1} of ${name}`}>
              <Photo src={src} alt={`${name}, photo ${i + 1}`} label={name} className="size-full" imgClassName="transition duration-700 group-hover:scale-105" />
              <span className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-black/35 text-white opacity-0 backdrop-blur transition group-hover:opacity-100"><Expand size={16} /></span>
            </button>
          </Reveal>
        ))}
      </div>
      {caption && <p className="mt-3 text-xs text-ink-faint">{caption}</p>}

      {open != null && (
        <div role="dialog" aria-modal="true" aria-label={`${name} photos`} className="fixed inset-0 z-[80] flex items-center justify-center bg-[#041514]/95 p-4" onClick={close}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo(list[open], "lg")} alt={`${name}, photo ${open + 1}`} referrerPolicy="no-referrer"
            className="max-h-[86vh] max-w-full rounded-xl object-contain shadow-2xl" onClick={(e) => e.stopPropagation()} />
          <p className="absolute bottom-5 left-1/2 -translate-x-1/2 text-sm text-white/70">{open + 1} / {list.length}</p>
          <button autoFocus onClick={close} aria-label="Close" className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><X /></button>
          {list.length > 1 && <>
            <button onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label="Previous photo" className="absolute left-3 grid size-12 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><ChevronLeft /></button>
            <button onClick={(e) => { e.stopPropagation(); step(1); }} aria-label="Next photo" className="absolute right-3 grid size-12 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><ChevronRight /></button>
          </>}
        </div>
      )}
    </>
  );
}
