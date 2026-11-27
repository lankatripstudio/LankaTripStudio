"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

const ACCOUNT_ROLES = [
  { value: "Traveler", label: "Traveler — Plan & book Sri Lanka trips" },
  { value: "Planner", label: "Trip Planner — Curate custom itineraries" },
  { value: "Agency", label: "Travel Agency — Manage group bookings" },
  { value: "Supplier", label: "Local Supplier — List stays, tours & transport" },
];

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Traveler");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await register(email, password, role, fullName);
      router.push("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl bg-white p-8 shadow-sm border border-[#123a4a]/10">
        <span className="inline-block rounded-full bg-[#f6ff52] px-3 py-1 text-xs font-semibold text-[#0c0f12]">
          Start your journey
        </span>
        <h1 className="mt-3 text-2xl font-bold text-[#0c0f12]">
          Create your account
        </h1>
        <p className="mt-1 text-sm text-[#46636c]">
          Save trip drafts, request live supplier quotes, and unlock digital vouchers.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium text-[#123a4a]">Full name
            <input required minLength={2} maxLength={120} autoComplete="name" value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="mt-1 w-full rounded-lg border border-[#46636c]/30 bg-white px-3.5 py-2.5 text-sm text-[#0c0f12] focus:border-[#0c0f12] focus:outline-none" />
          </label>
          <div>
            <label className="block text-sm font-medium text-[#123a4a]">
              Account type
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#46636c]/30 bg-white px-3.5 py-2.5 text-sm text-[#0c0f12] focus:border-[#0c0f12] focus:outline-none"
            >
              {ACCOUNT_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#123a4a]">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1 w-full rounded-lg border border-[#46636c]/30 bg-white px-3.5 py-2.5 text-sm text-[#0c0f12] focus:border-[#0c0f12] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#123a4a]">
              Password (min 8 chars, include a number)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-lg border border-[#46636c]/30 bg-white px-3.5 py-2.5 text-sm text-[#0c0f12] focus:border-[#0c0f12] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#f6ff52] px-4 py-2.5 text-sm font-bold text-[#0c0f12] transition hover:brightness-95 disabled:opacity-60"
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#46636c]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#0c0f12] underline decoration-[#b6fce1] decoration-2 underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
