import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/site/AuthShell";
import { LoginForm } from "@/components/site/LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to continue your journey" image="sigiriya" imageAlt="Illustration of Sigiriya rock above a calm lake"
      footer={<>Don&apos;t have an account? <Link href="/register" className="font-semibold text-lagoon hover:underline">Sign up</Link></>}>
      <LoginForm />
    </AuthShell>
  );
}
