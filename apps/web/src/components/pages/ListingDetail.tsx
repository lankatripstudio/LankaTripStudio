"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, MapPin, Star } from "lucide-react";
import { fetchListing, type ListingDetail as Listing } from "@/lib/publicApi";
import { API_BASE, money, slugify } from "@/lib/site";
import { SafeImage } from "@/components/ui/SafeImage";
import { ButtonLink } from "@/components/ui/Button";
import { Alert, Badge, EmptyState, Skeleton } from "@/components/ui/Feedback";
import { useT, type TKey } from "@/lib/i18n";

const CATEGORY_LABELS: Record<string, TKey> = { Stay: "cards.stay", Restaurant: "ld.c.rest", ClubOrPub: "ld.c.night",
  Activity: "ad.experience", ShowOrEvent: "ld.c.show", CarRental: "nav.cars", LocalTransport: "eb.transport" };

export function ListingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { t } = useT();
  const { id } = use(params);
  const [listing, setListing] = useState<Listing | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing" | "error">("loading");

  useEffect(() => {
    let active = true;
    fetchListing(id).then((item) => { if (active) { setListing(item); setState("ready"); } })
      .catch((error: Error) => { if (active) setState(/404/.test(error.message) ? "missing" : "error"); });
    return () => { active = false; };
  }, [id]);

  if (state === "loading") return <div className="container-page pt-28"><Skeleton className="h-96" /></div>;
  if (state !== "ready" || !listing) {
    return (
      <div className="container-page pt-32">
        {state === "error" ? <Alert>{t("ld.err")}</Alert> : (
          <EmptyState title={t("ld.gone")} action={<ButtonLink href="/explore">{t("ld.back")}</ButtonLink>} />
        )}
      </div>
    );
  }

  const image = listing.imageUrl.startsWith("/uploads/") ? `${API_BASE}${listing.imageUrl}` : listing.imageUrl;
  return (
    <div className="container-page pb-8 pt-28 md:pt-32">
      <Link href="/explore" className="inline-flex items-center gap-2 text-sm font-semibold text-ink-soft hover:text-lagoon">
        <ArrowLeft size={16} /> {t("ld.back")}
      </Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <SafeImage src={image} alt={listing.title} className="aspect-[4/3] w-full rounded-[1.6rem] object-cover shadow-[var(--shadow-soft)]" />
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="lagoon">{CATEGORY_LABELS[listing.category] ? t(CATEGORY_LABELS[listing.category]) : listing.category}</Badge>
            {listing.isVerifiedSupplier && <Badge tone="ok"><BadgeCheck size={13} /> {t("ld.verified")}</Badge>}
          </div>
          <h1 className="mt-4 text-4xl">{listing.title}</h1>
          <p className="mt-3 flex items-center gap-4 text-ink-soft">
            <Link href={`/destinations/${slugify(listing.destination)}`} className="flex items-center gap-1.5 hover:text-lagoon"><MapPin size={16} /> {listing.destination}</Link>
            {listing.starRating ? <span className="flex items-center gap-1"><Star size={16} className="fill-clay text-clay" /> {listing.starRating}-star</span> : null}
          </p>
          <p className="mt-6 text-lg leading-relaxed text-ink-soft">{listing.description}</p>

          <div className="card mt-8 p-6">
            <p className="text-sm text-ink-faint">Offered by {listing.supplierName}</p>
            <p className="mt-1 font-display text-3xl">
              {money(listing.basePriceUsd) ? <>{t("cards.from")} {money(listing.basePriceUsd)} <span className="font-sans text-base text-ink-faint">/ {listing.pricingUnit}</span></> : t("ld.request")}
            </p>
            <p className="mt-2 text-sm text-ink-faint">{t("ld.confirm")}</p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={`/contact?about=${encodeURIComponent(listing.title)}`} className="sm:flex-1">{t("ld.ask")}</ButtonLink>
              <ButtonLink href={`/plan?mode=destination&cities=${encodeURIComponent(listing.destination)}`} variant="secondary" className="sm:flex-1">{t("dd.planHere")}</ButtonLink>
            </div>
            {listing.cancellationPolicyText && <p className="mt-5 border-t border-line pt-4 text-sm text-ink-soft">{listing.cancellationPolicyText}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
