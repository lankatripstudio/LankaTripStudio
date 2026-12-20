import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/site/AuthShell";
import { LoginForm } from "@/components/site/LoginForm";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell title={<T k="lg.title" />} subtitle={<T k="lg.sub" />} image="sigiriya" imageAlt="Illustration of Sigiriya rock above a calm lake"
      footer={<><T k="lg.noAccount" /> <Link href="/register" className="font-semibold text-lagoon hover:underline"><T k="nav.signUp" /></Link></>}>
      <LoginForm />
    </AuthShell>
  );
}
