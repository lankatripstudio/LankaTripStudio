"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LogIn } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";

/** Shared sign-in form. With requireRole it refuses accounts that lack that role (used by the admin login). */
export function LoginForm({ requireRole, redirectTo, useUsername = false }: { requireRole?: string; redirectTo?: string; useUsername?: boolean }) {
  const router = useRouter();
  const { login, logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!email || !password) { setError(useUsername ? "Enter your username and password." : "Enter your email and password."); return; }
    setBusy(true);
    try {
      await login(email.trim(), password);
      const stored = JSON.parse(localStorage.getItem("lts_user") ?? "{}") as { roles?: string[] };
      const roles = stored.roles ?? [];
      if (requireRole && !roles.includes(requireRole)) {
        logout();
        setError("This account doesn't have admin access.");
        return;
      }
      router.push(redirectTo ?? (roles.includes("Admin") ? "/admin" : "/"));
    } catch (caught) {
      setError((caught as Error).message || "Could not sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-5" noValidate>
      <Field label={useUsername ? "Username" : "Email"} htmlFor="login-email">
        <Input id="login-email" type={useUsername ? "text" : "email"} autoComplete={useUsername ? "username" : "email"} autoCapitalize="none"
          spellCheck={false} value={email} onChange={(event) => setEmail(event.target.value)} />
      </Field>
      <Field label="Password" htmlFor="login-password">
        <div className="relative">
          <Input id="login-password" type={show ? "text" : "password"} autoComplete="current-password" value={password}
            onChange={(event) => setPassword(event.target.value)} className="pr-12" />
          <button type="button" onClick={() => setShow((value) => !value)} aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink-faint hover:text-lagoon">
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
      </Field>
      {error && <Alert>{error}</Alert>}
      <Button type="submit" size="lg" disabled={busy}>{busy ? <Spinner /> : <LogIn size={18} />} Sign in</Button>
    </form>
  );
}
