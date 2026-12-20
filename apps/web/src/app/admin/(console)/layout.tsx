import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";

// The admin is a signed-in, client-rendered console: nothing to prerender for instant navigation.
export const instant = false;

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin | Lanka Trip Studio" }, robots: { index: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={null}><AdminShell>{children}</AdminShell></Suspense>;
}
