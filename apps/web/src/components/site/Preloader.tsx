"use client";
/* eslint-disable @next/next/no-img-element -- small preloader artwork */

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { isBooted } from "@/lib/boot";
import { useT } from "@/lib/i18n";
import { cx } from "@/lib/cx";

const DURATION = 5000;
const PRELOAD = ["/images/opt/hero-traveller-1000.webp", "/images/opt/hero-ella-1280.webp", "/images/opt/hero-sigiriya-1280.webp"];
const LETTERS = "LANKA TRIP".split("");
/** Journey drawn over the island, north to south (coordinates match the 430 × 670 artwork). */
const ROUTE = "M92 52C128 92 150 128 166 176S226 258 268 300S352 396 376 466S366 590 318 632S214 662 176 640";
const STOPS: [number, number, number][] = [[92, 52, 0], [268, 300, 0.36], [376, 466, 0.62], [176, 640, 1]];
const noop = () => () => {};

/**
 * Home-page preloader (first load or refresh of "/" only):
 * the logo's backpacking elephant walks towards you across a golden Sri Lanka
 * while a route is drawn down the island. Then the curtain lifts.
 */
export function Preloader() {
  const { t } = useT();
  // True only while React is hydrating the server HTML (a fresh load or refresh of the home page).
  const hydrating = useSyncExternalStore(noop, () => false, () => true);
  const [visible, setVisible] = useState(() => hydrating || !isBooted());
  const [leaving, setLeaving] = useState(false);
  const [step, setStep] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const route = useRef<SVGPathElement>(null);
  const percent = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const steps = [t("pre.step1"), t("pre.step2"), t("pre.step3"), t("pre.step4")];

  useEffect(() => {
    if (!visible) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const total = reduce ? 1200 : DURATION;
    document.documentElement.style.overflow = "hidden";
    PRELOAD.forEach((src) => { const image = new Image(); image.decoding = "async"; image.src = src; });

    const start = performance.now();
    let frame = 0;
    let done = false;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / total);
      const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      // Write straight to the DOM: no React re-render on every frame.
      stage.current?.style.setProperty("--p", eased.toFixed(4));
      if (route.current) route.current.style.strokeDashoffset = String(1 - eased);
      if (percent.current) percent.current.textContent = String(Math.round(eased * 100));
      if (bar.current) bar.current.style.transform = `scaleX(${eased})`;
      stage.current?.querySelectorAll<SVGGElement>("[data-at]").forEach((pin) => {
        pin.classList.toggle("is-on", eased >= Number(pin.dataset.at) - 0.001);
      });
      setStep((current) => { const next = Math.min(3, Math.floor(progress * 4)); return next === current ? current : next; });
      if (progress < 1) frame = requestAnimationFrame(tick);
      else finish();
    };
    frame = requestAnimationFrame(tick);
    function finish() {
      if (done) return;
      done = true;
      setLeaving(true);
      window.setTimeout(() => { setVisible(false); document.documentElement.style.overflow = ""; }, 1100);
    }
    const skip = () => { cancelAnimationFrame(frame); finish(); };
    window.addEventListener("lts:skip-preloader", skip);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("lts:skip-preloader", skip); document.documentElement.style.overflow = ""; };
  }, [visible]);

  if (!visible) return null;

  return (
    <div role="status" aria-live="polite" aria-label={steps[step]} className={cx("lts-pl", leaving && "is-leaving")}>
      <style>{CSS}</style>
      <div aria-hidden className="lts-pl-glow" />

      <div className="lts-pl-content">
        <div ref={stage} className="lts-pl-stage" aria-hidden>
          {/* Golden island, revealed from the elephant's feet outwards, with a light sweeping across */}
          <div className="lts-pl-island"><span className="lts-pl-shine" /></div>

          {/* Route drawn down the island as the page loads */}
          <svg viewBox="0 0 430 670" className="lts-pl-route">
            <path d={ROUTE} pathLength={1} className="lts-pl-track" />
            <path ref={route} d={ROUTE} pathLength={1} className="lts-pl-line" />
            {STOPS.map(([x, y, at]) => (
              <g key={`${x}-${y}`} data-at={at} className="lts-pl-pin" style={{ transformOrigin: `${x}px ${y}px` }}>
                <circle cx={x} cy={y} r="13" className="lts-pl-pin-ring" />
                <circle cx={x} cy={y} r="7" className="lts-pl-pin-dot" />
              </g>
            ))}
          </svg>

          {/* The elephant: walks in, sways with each step and grows as it comes closer */}
          <div className="lts-pl-walker">
            <span className="lts-pl-shadow" />
            <span className="lts-pl-dust lts-pl-dust-l" />
            <span className="lts-pl-dust lts-pl-dust-r" />
            <img src="/images/preloader-elephant.webp" alt="" width={430} height={670} className="lts-pl-elephant" />
          </div>
        </div>

        <div className="lts-pl-brand">
          <p className="lts-pl-word" aria-hidden>
            {LETTERS.map((letter, index) => (
              <span key={index} style={{ animationDelay: `${0.7 + index * 0.06}s`, width: letter === " " ? "0.45em" : undefined }}>{letter}</span>
            ))}
          </p>
          <p className="lts-pl-studio"><i /><span>Studio</span><i /></p>
          <p className="script lts-pl-tag">{t("pre.tagline")}</p>
          <div className="lts-pl-progress">
            <span className="lts-pl-bar"><span ref={bar} /></span>
            <span className="lts-pl-meta"><b><span ref={percent}>0</span>%</b><span key={step} className="lts-pl-step">{steps[step]}</span></span>
          </div>
        </div>
      </div>

      <button type="button" onClick={() => window.dispatchEvent(new Event("lts:skip-preloader"))} className="lts-pl-skip">
        {t("pre.skip")} →
      </button>
    </div>
  );
}

const CSS = `
.lts-pl { position: fixed; inset: 0; z-index: 100; display: grid; place-items: center; overflow: hidden; color: #163a38;
  background: #fffaf0; transition: transform 1s cubic-bezier(.76,0,.24,1), border-radius 1s cubic-bezier(.76,0,.24,1);
  animation: lts-pl-failsafe 0s 9.5s forwards; }
.lts-pl.is-leaving { transform: translateY(-104%); border-bottom-left-radius: 50% 12%; border-bottom-right-radius: 50% 12%; }
.lts-pl.is-leaving .lts-pl-content { transform: translateY(-40px) scale(.96); opacity: 0; }
.lts-pl-content { position: relative; display: flex; flex-direction: column; align-items: center; transition: transform .7s ease, opacity .6s ease; }
.lts-pl-glow { position: absolute; left: 50%; top: 42%; width: 46rem; height: 46rem; translate: -50% -50%; border-radius: 9999px;
  background: radial-gradient(circle, rgba(245,174,34,.22), rgba(245,174,34,0) 65%); animation: lts-pl-breathe 4s ease-in-out infinite; }

.lts-pl-stage { --p: 0; position: relative; height: min(46vh, 22rem); aspect-ratio: 430 / 670; }
.lts-pl-island { position: absolute; inset: 0; overflow: hidden;
  background: linear-gradient(160deg, #ffc94d 0%, #f5ae22 45%, #e59a0e 100%);
  -webkit-mask: url(/images/preloader-island.webp) center / contain no-repeat; mask: url(/images/preloader-island.webp) center / contain no-repeat;
  clip-path: circle(0% at 50% 88%); animation: lts-pl-reveal 1.3s cubic-bezier(.2,.8,.2,1) .15s forwards; }
.lts-pl-shine { position: absolute; inset: -20% auto -20% -60%; width: 45%; transform: skewX(-18deg);
  background: linear-gradient(90deg, transparent, rgba(255,255,255,.55), transparent); animation: lts-pl-shine 2.6s ease-in-out 1.2s infinite; }

.lts-pl-route { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.lts-pl-track { fill: none; stroke: rgba(255,255,255,.55); stroke-width: 4; stroke-dasharray: .012 .014; stroke-linecap: round;
  opacity: 0; animation: lts-pl-fade .6s ease 1s forwards; }
.lts-pl-line { fill: none; stroke: #135955; stroke-width: 5; stroke-linecap: round; stroke-dasharray: 1; stroke-dashoffset: 1; }
.lts-pl-pin { transform: scale(0); transition: transform .5s cubic-bezier(.3,1.6,.5,1); }
.lts-pl-pin.is-on { transform: scale(1); }
.lts-pl-pin-ring { fill: rgba(19,89,85,.18); }
.lts-pl-pin-dot { fill: #135955; stroke: #fff; stroke-width: 3; }

.lts-pl-walker { position: absolute; inset: 0; transform-origin: 48% 99%;
  transform: translateY(calc((1 - var(--p)) * 7%)) scale(calc(.8 + var(--p) * .22));
  animation: lts-pl-enter .9s cubic-bezier(.2,.8,.2,1) both; }
.lts-pl-elephant { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; transform-origin: 48% 99%;
  animation: lts-pl-walk .62s ease-in-out infinite alternate; filter: drop-shadow(0 10px 14px rgba(22,58,56,.18)); }
.lts-pl-shadow { position: absolute; left: 22%; right: 26%; bottom: -1.5%; height: 5%; border-radius: 50%;
  background: radial-gradient(closest-side, rgba(22,58,56,.35), transparent); animation: lts-pl-shadow .62s ease-in-out infinite alternate; }
.lts-pl-dust { position: absolute; bottom: 0; width: 9%; aspect-ratio: 1; border-radius: 50%; background: rgba(217,139,6,.35); opacity: 0; }
.lts-pl-dust-l { left: 33%; animation: lts-pl-dust 1.24s ease-out infinite; }
.lts-pl-dust-r { left: 56%; animation: lts-pl-dust 1.24s ease-out .62s infinite; }

.lts-pl.is-leaving .lts-pl-elephant { animation: lts-pl-hop .5s cubic-bezier(.3,1.5,.5,1) both; }

.lts-pl-brand { margin-top: 1.75rem; display: flex; flex-direction: column; align-items: center; }
.lts-pl-word { display: flex; font-size: clamp(1.6rem, 4vw, 2.25rem); font-weight: 600; letter-spacing: .2em; line-height: 1; margin-right: -.2em; perspective: 500px; }
.lts-pl-word span { display: inline-block; opacity: 0; animation: lts-pl-letter .7s cubic-bezier(.2,.8,.2,1) forwards; }
.lts-pl-studio { display: flex; align-items: center; gap: .75rem; width: 100%; margin-top: .55rem; font-size: .68rem; font-weight: 500;
  letter-spacing: .6em; text-transform: uppercase; color: #4b6461; opacity: 0; animation: lts-pl-fade .7s ease 1.35s forwards; }
.lts-pl-studio span { margin-right: -.6em; }
.lts-pl-studio i { flex: 1; height: 1px; background: rgba(75,100,97,.55); transform: scaleX(0); animation: lts-pl-line .8s ease 1.4s forwards; }
.lts-pl-studio i:first-child { transform-origin: right; } .lts-pl-studio i:last-child { transform-origin: left; }
.lts-pl-tag { margin-top: .9rem; font-size: 1.45rem; opacity: 0; animation: lts-pl-fade .8s ease 1.7s forwards; }
.lts-pl-progress { margin-top: 1.4rem; width: 15rem; opacity: 0; animation: lts-pl-fade .8s ease 1.9s forwards; }
.lts-pl-bar { display: block; height: 4px; border-radius: 9999px; background: rgba(19,89,85,.12); overflow: hidden; }
.lts-pl-bar span { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #135955, #8cc63f); transform: scaleX(0); transform-origin: left; }
.lts-pl-meta { display: flex; justify-content: space-between; gap: 1rem; margin-top: .55rem; font-size: .78rem; color: #4b6461; }
.lts-pl-meta b { color: #135955; font-variant-numeric: tabular-nums; }
.lts-pl-step { animation: lts-pl-fade .4s ease both; text-align: right; }
.lts-pl-skip { position: absolute; bottom: 1.5rem; right: 1.5rem; border-radius: 9999px; padding: .5rem 1rem; font-size: .75rem; font-weight: 600;
  color: rgba(22,58,56,.55); transition: background .2s, color .2s; }
.lts-pl-skip:hover { background: rgba(19,89,85,.08); color: #135955; }

@keyframes lts-pl-failsafe { to { visibility: hidden; } }
@keyframes lts-pl-breathe { 0%,100% { opacity: .7; scale: 1; } 50% { opacity: 1; scale: 1.08; } }
@keyframes lts-pl-reveal { to { clip-path: circle(150% at 50% 70%); } }
@keyframes lts-pl-shine { 0% { left: -60%; } 55%,100% { left: 130%; } }
@keyframes lts-pl-enter { from { opacity: 0; translate: 0 30px; } to { opacity: 1; translate: 0 0; } }
@keyframes lts-pl-walk { 0% { transform: rotate(-3.2deg) translateY(0); } 50% { transform: rotate(0deg) translateY(-2.5%); } 100% { transform: rotate(3.2deg) translateY(0); } }
@keyframes lts-pl-shadow { 0% { transform: translateX(-4%) scaleX(1); } 50% { transform: scaleX(.86); opacity: .7; } 100% { transform: translateX(4%) scaleX(1); } }
@keyframes lts-pl-dust { 0% { opacity: .9; transform: translate(0,0) scale(.3); } 100% { opacity: 0; transform: translate(-40%,-60%) scale(1.5); } }
@keyframes lts-pl-hop { 0% { transform: none; } 45% { transform: translateY(-7%) scale(1.06); } 100% { transform: translateY(0) scale(1); } }
@keyframes lts-pl-letter { from { opacity: 0; transform: translateY(16px) rotateX(75deg); filter: blur(4px); } to { opacity: 1; transform: none; filter: none; } }
@keyframes lts-pl-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes lts-pl-line { to { transform: scaleX(1); } }
@media (prefers-reduced-motion: reduce) {
  .lts-pl *, .lts-pl { animation-duration: .01s !important; animation-iteration-count: 1 !important; }
}
`;
