"use client";

import { useSearchParams } from "next/navigation";
import { InquiryForm } from "@/components/site/InquiryForm";

export function ContactForm() {
  const about = useSearchParams().get("about");
  return <InquiryForm defaults={{ notes: about ? `I would like to know about availability for: ${about}` : "" }} submitLabel="Send message" />;
}
