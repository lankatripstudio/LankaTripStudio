"use client";

import Link from "next/link";
import { PARTNER_LABEL, PARTNER_LINK_PROPS, goHref, type PartnerKey } from "@/lib/travelShared";
import { useT } from "@/lib/i18n";

/** Always-visible booking bar on phones, so the main actions are one tap away while reading. */
export function MobileBookBar({ type, slug, partner, planHref, from, note }: {
  type: "hotel" | "activity"; slug: string; partner: PartnerKey | null; planHref: string; from: string; note?: string;
}) {
  const { t } = useT();
  return (
    <div className="lts-bookbar fixed inset-x-0 bottom-0 z-[51] border-t border-line bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_30px_-18px_rgb(22_58_56/0.5)] backdrop-blur lg:hidden">
      {note && <p className="mb-2 truncate text-center text-xs text-ink-faint">{note}</p>}
      <div className="flex gap-2">
        <Link href={planHref} className="flex h-12 flex-1 items-center justify-center rounded-full border border-line font-semibold text-ink">{t("hd.plan")}</Link>
        {partner && (
          <a href={goHref(type, slug, partner, from)} {...PARTNER_LINK_PROPS}
            className="flex h-12 flex-[1.3] items-center justify-center rounded-full bg-lagoon px-3 text-center font-semibold text-white">
            {partner === "website" ? t("bp.official") : t("bp.bookOn", { partner: PARTNER_LABEL[partner] })}
          </a>
        )}
      </div>
    </div>
  );
}
