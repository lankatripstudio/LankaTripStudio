import type { SyntheticEvent } from "react";

const FALLBACK_IMAGE = "/images/hero-mirissa.jpg";

export function handleImageError(event: SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget;
  if (image.dataset.fallbackApplied === "true") {
    image.style.visibility = "hidden";
    return;
  }

  image.dataset.fallbackApplied = "true";
  image.src = FALLBACK_IMAGE;
}
