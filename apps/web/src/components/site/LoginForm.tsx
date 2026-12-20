"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, LogIn, Mail, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { AuthField } from "@/components/site/AuthField";
import { Alert, Spinner } from "@/components/ui/Feedback";
import { useT } from "@/lib/i18n";

/** Shared sign-in form. With requireRole it refuses accounts that lack that role (used by the admin login). */
export function LoginForm({ requireRole, redirectTo, useUsername = false }: { requireRole?: string; redirectTo?: string; useUsername?: boolean }) {
  const { t } = useT();
  const router = useRouter();
  const { login, logout } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!email || !password) { setError(useUsername ? t("lg.needUser") : t("lg.needEmail")); return; }
    setBusy(true);
    try {
      const signedIn = await login(email.trim(), password);
      const roles = signedIn.roles;
      if (requireRole && !roles.includes(requireRole)) {
        logout();
        setError(t("lg.denied"));
        return;
      }
      router.push(redirectTo ?? (roles.includes("Admin") ? "/admin" : "/"));
    } catch (caught) {
      setError((caught as Error).message || t("lg.fail"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <AuthField icon={useUsername ? UserRound : Mail} label={useUsername ? t("lg.user") : t("lg.email")} type={useUsername ? "text" : "email"}
        autoComplete={useUsername ? "username" : "email"} autoCapitalize="none" spellCheck={false} value={email} onChange={(event) => setEmail(event.target.value)} />
      <AuthField icon={LockKeyhole} label={t("lg.pw")} type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
      {error && <Alert>{error}</Alert>}
      <Button type="submit" size="lg" disabled={busy} className="mt-2 w-full">{busy ? <Spinner /> : <LogIn size={18} />} {t("nav.signIn")}</Button>
    </form>
  );
}
