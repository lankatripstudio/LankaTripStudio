import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/site/AuthShell";
import { RegisterForm } from "@/components/site/RegisterForm";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <AuthShell title="Create account" subtitle="Start planning your Sri Lanka journey" image="beach" imageAlt="Illustration of a palm-lined beach in Sri Lanka"
      footer={<>Already have an account? <Link href="/login" className="font-semibold text-lagoon hover:underline">Sign in</Link></>}>
      <RegisterForm />
    </AuthShell>
  );
}
