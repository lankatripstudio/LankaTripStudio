"use client";

import Link from "next/link";
import { PartnerAgreementPanel } from "@/components/PartnerAgreementPanel";
import { useAuth } from "@/context/AuthContext";

export default function SupplierAgreementPage() {
  const { user } = useAuth();
  if (!user?.roles.includes("Supplier") && !user?.roles.includes("Admin")) {
    return <main className="mx-auto max-w-3xl px-6 py-12 text-sm">Sign in as a supplier to view your Partner Agreement. <Link href="/login" className="font-bold underline">Sign in</Link></main>;
  }
  return <main className="mx-auto max-w-5xl px-6 py-12">
    <h1 className="font-editorial text-3xl font-bold">Supplier Partner Agreement</h1>
    <PartnerAgreementPanel partnerRole="Supplier" defaultEmail={user.email ?? ""} />
  </main>;
}
