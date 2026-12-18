"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, Mail, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AuthField } from "@/components/site/AuthField";
import { Button } from "@/components/ui/Button";
import { Alert, Spinner } from "@/components/ui/Feedback";

/** Traveller sign-up: name, email and a password typed twice. */
export function RegisterForm() {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState({ fullName: "", email: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (form.fullName.trim().length < 2) return setError("Please enter your name.");
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return setError("Please enter a valid email address.");
    if (form.password.length < 8 || !/\d/.test(form.password)) return setError("Use at least 8 characters, including a number.");
    if (form.password !== form.confirm) return setError("The two passwords don't match.");
    setBusy(true);
    try {
      await register(form.email.trim(), form.password, "Traveler", form.fullName.trim());
      router.push("/");
    } catch (caught) {
      setError((caught as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <AuthField icon={UserRound} label="Full name" autoComplete="name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
      <AuthField icon={Mail} label="Email address" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })} />
      <div>
        <AuthField icon={LockKeyhole} label="Password" type="password" autoComplete="new-password" value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <p className="mt-1.5 px-1 text-xs text-ink-faint">At least 8 characters, including a number.</p>
      </div>
      <AuthField icon={LockKeyhole} label="Confirm password" type="password" autoComplete="new-password" value={form.confirm}
        onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
      {error && <Alert>{error}</Alert>}
      <Button type="submit" size="lg" disabled={busy} className="mt-2 w-full">{busy && <Spinner />} Create account</Button>
    </form>
  );
}
