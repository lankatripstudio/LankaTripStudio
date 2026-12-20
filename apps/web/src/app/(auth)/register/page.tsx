import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/site/AuthShell";
import { RegisterForm } from "@/components/site/RegisterForm";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <AuthShell title={<T k="rg.title" />} subtitle={<T k="rg.sub" />} image="beach" imageAlt="Illustration of a palm-lined beach in Sri Lanka"
      footer={<><T k="rg.have" /> <Link href="/login" className="font-semibold text-lagoon hover:underline"><T k="nav.signIn" /></Link></>}>
      <RegisterForm />
    </AuthShell>
  );
}
