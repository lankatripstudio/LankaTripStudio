import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/site/AuthShell";
import { LoginForm } from "@/components/site/LoginForm";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <AuthShell title="Admin console" image="/images/opt/hero-sigiriya-1280.webp" quote="Keep the island's places, partners and trips in good order."
      subtitle={<span className="flex items-center gap-1.5"><ShieldCheck size={16} className="text-lagoon" /> For Lanka Trip Studio administrators only.</span>}>
      <LoginForm requireRole="Admin" redirectTo="/admin" useUsername />
      <p className="mt-8 text-center text-sm text-ink-faint"><Link href="/" className="hover:text-lagoon">← Back to the website</Link></p>
    </AuthShell>
  );
}
