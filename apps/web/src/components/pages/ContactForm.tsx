"use client";

import { useSearchParams } from "next/navigation";
import { InquiryForm } from "@/components/site/InquiryForm";
import { useT } from "@/lib/i18n";

export function ContactForm() {
  const { t } = useT();
  const about = useSearchParams().get("about");
  return <InquiryForm defaults={{ notes: about ? t("contact.availability", { item: about }) : "" }} submitLabel={t("contact.send")} />;
}
