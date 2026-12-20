"use client";

import { Phone } from "lucide-react";
import { useT } from "@/lib/i18n";

/** The contact email set in admin → Website text, as a mail link. */
export function ContactEmail({ className }: { className?: string }) {
  const { t } = useT();
  const email = t("contact.email");
  return <a href={`mailto:${email}`} className={className}>{email}</a>;
}

/** The contact phone, or nothing when none is set. */
export function ContactPhone({ className }: { className?: string }) {
  const { t } = useT();
  const phone = t("contact.phone");
  if (!phone) return null;
  return <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className={className}>{phone}</a>;
}

/** Contact page row for the phone number; hidden while no number is set. */
export function ContactPhoneRow() {
  const { t } = useT();
  if (!t("contact.phone")) return null;
  return (
    <div className="flex gap-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-lagoon-soft text-lagoon"><Phone size={19} /></span>
      <div><h2 className="font-sans text-base font-bold">{t("contact.phoneLabel")}</h2><div className="text-ink-soft"><ContactPhone className="text-lagoon" /></div></div>
    </div>
  );
}
