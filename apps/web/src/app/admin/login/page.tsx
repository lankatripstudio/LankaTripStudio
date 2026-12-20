import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AuthShell } from "@/components/site/AuthShell";
import { LoginForm } from "@/components/site/LoginForm";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <AuthShell nav={false} title="Admin console" image="sigiriya" imageAlt="Illustration of Sigiriya rock above a calm lake"
      subtitle={<span className="flex items-center gap-1.5"><ShieldCheck size={16} className="text-lagoon" /> For Lanka Trip Studio administrators only.</span>}
      footer={<Link href="/" className="hover:text-lagoon">← Back to the website</Link>}>
      <LoginForm requireRole="Admin" redirectTo="/admin" useUsername />
    </AuthShell>
  );
}
