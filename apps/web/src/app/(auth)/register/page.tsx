import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/site/AuthShell";
import { RegisterForm } from "@/components/site/RegisterForm";

export const metadata: Metadata = { title: "Create an account" };

export default function RegisterPage() {
  return (
    <AuthShell title="Create your account" image="/images/opt/hero-ella-1280.webp" quote="Save your routes and pick them up from any device."
      subtitle={<>Already have one? <Link href="/login" className="font-semibold text-lagoon">Sign in</Link></>}>
      <RegisterForm />
    </AuthShell>
  );
}
