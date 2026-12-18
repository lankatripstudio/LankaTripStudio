"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound, UserRound } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { AdminHeader } from "@/components/admin/AdminUI";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { Alert, Spinner } from "@/components/ui/Feedback";

type Status = { tone: "ok" | "bad"; text: string } | null;

function PasswordInput({ id, value, onChange, autoComplete }: { id: string; value: string; onChange: (value: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input id={id} type={show ? "text" : "password"} autoComplete={autoComplete} value={value} onChange={(event) => onChange(event.target.value)} className="pr-12" />
      <button type="button" onClick={() => setShow((current) => !current)} aria-label={show ? "Hide password" : "Show password"}
        className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink-faint hover:text-lagoon">
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export default function AdminAccount() {
  const { user, updateCredentials } = useAuth();
  const current = user?.username || user?.email || "";

  const [username, setUsername] = useState("");
  const [namePassword, setNamePassword] = useState("");
  const [nameBusy, setNameBusy] = useState(false);
  const [nameStatus, setNameStatus] = useState<Status>(null);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [passBusy, setPassBusy] = useState(false);
  const [passStatus, setPassStatus] = useState<Status>(null);

  const saveUsername = async (event: React.FormEvent) => {
    event.preventDefault();
    setNameStatus(null);
    const next = username.trim();
    if (next.length < 3) return setNameStatus({ tone: "bad", text: "Usernames need at least 3 characters." });
    if (!/^[A-Za-z0-9._@-]+$/.test(next)) return setNameStatus({ tone: "bad", text: "Use only letters, numbers, dots, dashes, underscores or @." });
    if (!namePassword) return setNameStatus({ tone: "bad", text: "Enter your current password to confirm." });
    setNameBusy(true);
    try {
      await updateCredentials({ currentPassword: namePassword, username: next });
      setNameStatus({ tone: "ok", text: `Saved. Next time, sign in with “${next}”.` });
      setUsername(""); setNamePassword("");
    } catch (caught) { setNameStatus({ tone: "bad", text: (caught as Error).message }); }
    finally { setNameBusy(false); }
  };

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setPassStatus(null);
    if (!oldPassword) return setPassStatus({ tone: "bad", text: "Enter your current password." });
    if (newPassword.length < 8 || !/\d/.test(newPassword)) return setPassStatus({ tone: "bad", text: "The new password needs at least 8 characters and a number." });
    if (newPassword !== repeat) return setPassStatus({ tone: "bad", text: "The two new passwords do not match." });
    if (newPassword === oldPassword) return setPassStatus({ tone: "bad", text: "Choose a password different from the current one." });
    setPassBusy(true);
    try {
      await updateCredentials({ currentPassword: oldPassword, newPassword });
      setPassStatus({ tone: "ok", text: "Password changed. Use the new password next time you sign in." });
      setOldPassword(""); setNewPassword(""); setRepeat("");
    } catch (caught) { setPassStatus({ tone: "bad", text: (caught as Error).message }); }
    finally { setPassBusy(false); }
  };

  return (
    <>
      <AdminHeader title="My account" description="Change the username and password you use to sign in to the admin console." />

      <div className="grid max-w-4xl gap-6 lg:grid-cols-2">
        <form onSubmit={saveUsername} className="card grid content-start gap-4 p-6" noValidate>
          <h2 className="flex items-center gap-2 text-xl"><UserRound size={20} className="text-lagoon" /> Username</h2>
          <p className="-mt-2 text-sm text-ink-soft">You sign in as <strong className="text-ink">{current}</strong>.</p>
          <Field label="New username" htmlFor="new-username">
            <Input id="new-username" autoComplete="username" autoCapitalize="none" spellCheck={false} value={username} onChange={(event) => setUsername(event.target.value)} />
          </Field>
          <Field label="Current password" htmlFor="name-password" hint="To confirm it's you">
            <PasswordInput id="name-password" autoComplete="current-password" value={namePassword} onChange={setNamePassword} />
          </Field>
          {nameStatus && <Alert tone={nameStatus.tone}>{nameStatus.text}</Alert>}
          <Button type="submit" disabled={nameBusy}>{nameBusy && <Spinner />} Save username</Button>
        </form>

        <form onSubmit={savePassword} className="card grid content-start gap-4 p-6" noValidate>
          <h2 className="flex items-center gap-2 text-xl"><KeyRound size={20} className="text-lagoon" /> Password</h2>
          <p className="-mt-2 text-sm text-ink-soft">At least 8 characters, including a number.</p>
          <Field label="Current password" htmlFor="old-password">
            <PasswordInput id="old-password" autoComplete="current-password" value={oldPassword} onChange={setOldPassword} />
          </Field>
          <Field label="New password" htmlFor="new-password">
            <PasswordInput id="new-password" autoComplete="new-password" value={newPassword} onChange={setNewPassword} />
          </Field>
          <Field label="Repeat new password" htmlFor="repeat-password">
            <PasswordInput id="repeat-password" autoComplete="new-password" value={repeat} onChange={setRepeat} />
          </Field>
          {passStatus && <Alert tone={passStatus.tone}>{passStatus.text}</Alert>}
          <Button type="submit" disabled={passBusy}>{passBusy && <Spinner />} Change password</Button>
        </form>
      </div>
    </>
  );
}
