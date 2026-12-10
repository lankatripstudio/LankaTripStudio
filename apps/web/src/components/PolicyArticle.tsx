import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PublicArticle } from "@/components/PublicArticle";
import { OPERATOR_NAME, POLICY_EFFECTIVE_DATE, SUPPORT_EMAIL, policiesReviewed } from "@/lib/publicSite";

export function policyMetadata(title: string, path: string, description: string): Metadata {
  return { title, description, alternates: { canonical: path }, robots: { index: policiesReviewed, follow: true } };
}

export function PolicyArticle({ title, children }: { title: string; children: ReactNode }) {
  return (
    <PublicArticle title={title} back={{ href: "/", label: "Back to Lanka Trip Studio" }}>
      {policiesReviewed ? (
        <p className="text-sm">Operator: {OPERATOR_NAME} · Effective <time dateTime={POLICY_EFFECTIVE_DATE}>{POLICY_EFFECTIVE_DATE}</time></p>
      ) : (
        <p className="text-sm">This page describes how the service works. The formal policy is pending review.</p>
      )}
      {children}
      <p className="text-sm">Questions? Email <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold underline">{SUPPORT_EMAIL}</a>.</p>
    </PublicArticle>
  );
}
