export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://lankatripstudio.com").replace(/\/+$/, "");
export const OPERATOR_NAME = process.env.SITE_OPERATOR_NAME?.trim();
export const POLICY_EFFECTIVE_DATE = process.env.SITE_POLICY_EFFECTIVE_DATE?.trim();
export const SUPPORT_EMAIL = process.env.SITE_SUPPORT_EMAIL?.trim() || "support@lankatripstudio.com";

export const policiesReviewed = Boolean(OPERATOR_NAME && POLICY_EFFECTIVE_DATE);
