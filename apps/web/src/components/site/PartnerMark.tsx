"use client";
/* eslint-disable @next/next/no-img-element -- partner logos come from links set in the admin console */

import { useState } from "react";
import { imageSrc } from "@/lib/adminCatalogApi";
import { cx } from "@/lib/cx";

function siteIcon(website: string): string {
  try { return `https://www.google.com/s2/favicons?domain=${new URL(website).hostname}&sz=128`; } catch { return ""; }
}

/**
 * A partner's logo. With a logo image set in admin it shows that image; otherwise it shows the
 * partner's own site icon next to its name, so a partner never appears as plain text only.
 */
export function PartnerMark({ name, website, logoUrl, size = "md" }: { name: string; website: string; logoUrl: string; size?: "sm" | "md" }) {
  const [logoFailed, setLogoFailed] = useState<string | null>(null);
  const [iconFailed, setIconFailed] = useState<string | null>(null);
  const logo = imageSrc(logoUrl);
  const icon = siteIcon(website);

  if (logo && logoFailed !== logo) {
    return <img src={logo} alt={name} loading="lazy" onError={() => setLogoFailed(logo)}
      className={cx("w-auto object-contain", size === "sm" ? "max-h-7 max-w-[8rem]" : "max-h-11 max-w-[10rem]")} />;
  }
  return (
    <span className={cx("inline-flex items-center font-bold tracking-tight text-ink", size === "sm" ? "gap-2 text-sm" : "gap-2.5 text-xl")}>
      {icon && iconFailed !== icon
        ? <img src={icon} alt="" loading="lazy" onError={() => setIconFailed(icon)} className={cx("rounded-md", size === "sm" ? "size-6" : "size-8")} />
        : <span className={cx("grid place-items-center rounded-md bg-lagoon font-bold text-white", size === "sm" ? "size-6 text-xs" : "size-8 text-sm")}>{name.charAt(0)}</span>}
      {name}
    </span>
  );
}
