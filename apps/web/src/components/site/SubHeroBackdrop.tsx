/**
 * The shared backdrop of every inner page's opening: soft island scenery (Sigiriya, palms, a plane
 * heading in) that fades into the page colour. Purely decorative.
 */
export function SubHeroBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/opt/subhero-1920.webp" srcSet="/images/opt/subhero-960.webp 960w, /images/opt/subhero-1920.webp 1920w" sizes="100vw"
        alt="" decoding="async" fetchPriority="high"
        className="absolute inset-0 size-full object-cover object-[18%_100%] sm:object-bottom" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-mist" />
    </div>
  );
}
