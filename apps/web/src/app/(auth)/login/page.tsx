import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/site/AuthShell";
import { LoginForm } from "@/components/site/LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell title="Welcome back" quote="The slow road is the one you remember."
      subtitle={<>New here? <Link href="/register" className="font-semibold text-lagoon">Create an account</Link></>}>
      <LoginForm />
      <p className="mt-8 text-center text-sm text-ink-faint"><Link href="/" className="hover:text-lagoon">← Back to Lanka Trip Studio</Link></p>
    </AuthShell>
  );
}
