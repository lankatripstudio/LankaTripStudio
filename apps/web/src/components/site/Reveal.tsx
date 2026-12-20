"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

// One shared observer for the whole page keeps scrolling smooth even with many reveals.
let observer: IntersectionObserver | null = null;
function getObserver() {
  if (observer || typeof window === "undefined") return observer;
  observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer?.unobserve(entry.target);
      }
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  return observer;
}

/** Fades/slides its content in once when it scrolls into view. */
export function Reveal({ children, className, delay = 0, from = "up", as: Tag = "div" }: {
  children: ReactNode; className?: string; delay?: number; from?: "up" | "left" | "right" | "zoom"; as?: "div" | "li" | "section";
}) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const node = ref.current;
    const io = getObserver();
    if (!node || !io) return;
    io.observe(node);
    return () => io.unobserve(node);
  }, []);
  const style = { "--reveal-delay": `${delay}ms` } as CSSProperties;
  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <Tag ref={ref as any} data-reveal={from === "up" ? "" : from} style={style} className={className}>{children}</Tag>
  );
}
