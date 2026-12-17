"use client";
import { useSearchParams } from "next/navigation";
import { BookingInquiryForm } from "@/components/BookingInquiryForm";

export function HelpInquiry() {
  const params = useSearchParams();
  const related =
    params.get("activity") || params.get("package") || params.get("topic");
  return (
    <BookingInquiryForm
      inline
      label={related ? `Get help with ${related}` : "Get free planning help"}
      notes={`Free Get Help request${related ? `: ${related}` : ""}`}
      showContactPreference
    />
  );
}
