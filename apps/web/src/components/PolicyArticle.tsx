import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PublicArticle } from "@/components/PublicArticle";
import { policiesReviewed } from "@/lib/publicSite";
import {
  LEGAL_BUSINESS_NAME,
  LEGAL_EFFECTIVE_DATE,
  LEGAL_EFFECTIVE_DATE_LABEL,
} from "@/lib/legalDrafts";
import Link from "next/link";

export function policyMetadata(
  title: string,
  path: string,
  description: string,
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    robots: { index: policiesReviewed, follow: true },
  };
}

export function PolicyArticle({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <PublicArticle
      title={title}
      back={{ href: "/", label: "Back to Lanka Trip Studio" }}
    >
      <p className="text-sm">
        Operator: {LEGAL_BUSINESS_NAME} · Effective{" "}
        <time dateTime={LEGAL_EFFECTIVE_DATE}>
          {LEGAL_EFFECTIVE_DATE_LABEL}
        </time>
      </p>
      {children}
      <p className="text-sm">
        Questions? Use the options on our{" "}
        <Link href="/contact" className="font-semibold underline">
          Contact page
        </Link>
        .
      </p>
    </PublicArticle>
  );
}
