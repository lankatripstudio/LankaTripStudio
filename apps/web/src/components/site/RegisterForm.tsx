"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";
import { ChoiceCard } from "@/components/plan/Choice";

const ROLES = [
  { id: "Traveler", label: "Traveller", line: "Plan and save trips" },
  { id: "Planner", label: "Trip planner", line: "Help travellers finish routes" },
  { id: "Agency", label: "Travel agency", line: "Receive enquiries and list packages" },
  { id: "Supplier", label: "Local supplier", line: "List stays, tours or transport" },
];

export function RegisterForm() {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", role: "Traveler" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (form.fullName.trim().length < 2) return setError("Please enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError("Please enter a valid email address.");
    if (form.password.length < 8 || !/\d/.test(form.password)) return setError("Use at least 8 characters, including a number.");
    setBusy(true);
    try {
      await register(form.email.trim(), form.password, form.role, form.fullName.trim());
      router.push("/");
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-5" noValidate>
      <Field label="Full name" htmlFor="rg-name"><Input id="rg-name" autoComplete="name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
      <Field label="Email" htmlFor="rg-email"><Input id="rg-email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
      <Field label="Password" htmlFor="rg-pass" hint="8+ characters with a number">
        <Input id="rg-pass" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </Field>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">I am a…</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {ROLES.map((role) => (
            <ChoiceCard key={role.id} selected={form.role === role.id} onClick={() => setForm({ ...form, role: role.id })} title={role.label} description={role.line} />
          ))}
        </div>
      </fieldset>
      {error && <Alert>{error}</Alert>}
      <Button type="submit" size="lg" disabled={busy}>{busy && <Spinner />} Create account</Button>
    </form>
  );
}
