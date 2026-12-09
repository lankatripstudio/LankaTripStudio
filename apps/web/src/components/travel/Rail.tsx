"use client";

import { useRef, useState, useEffect, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cx } from "@/lib/cx";

/** A horizontal row of cards that scrolls with touch, trackpad or the arrow buttons. */
export function Rail({ children, label, className }: { children: ReactNode; label: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = () => setEdges({ start: node.scrollLeft < 8, end: node.scrollLeft + node.clientWidth >= node.scrollWidth - 8 });
    update();
    node.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { node.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  const move = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });
  return (
    <div className={cx("relative", className)}>
      <div ref={ref} role="region" aria-label={label} tabIndex={0}
        className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-4 md:-mx-8 md:scroll-px-8 md:px-8 [&>*]:w-[78%] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-[46%] lg:[&>*]:w-[31.5%] xl:[&>*]:w-[23.5%]">
        {children}
      </div>
      <div className="mt-2 hidden justify-end gap-2 sm:flex">
        {([-1, 1] as const).map((dir) => (
          <button key={dir} onClick={() => move(dir)} disabled={dir === -1 ? edges.start : edges.end}
            aria-label={dir === -1 ? "Scroll back" : "Scroll forward"}
            className="grid size-10 place-items-center rounded-full border border-line bg-white text-ink transition hover:border-lagoon hover:text-lagoon disabled:opacity-35">
            {dir === -1 ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          </button>
        ))}
      </div>
    </div>
  );
}
