"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      router.push("/");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl bg-white p-8 shadow-sm border border-[#123a4a]/10">
        <span className="inline-block rounded-full bg-[#b6fce1] px-3 py-1 text-xs font-semibold text-[#0c0f12]">
          Welcome back
        </span>
        <h1 className="mt-3 text-2xl font-bold text-[#0c0f12]">
          Sign in to Lanka Trip Studio
        </h1>
        <p className="mt-1 text-sm text-[#46636c]">
          Access your itineraries, quotes, and confirmed Sri Lanka bookings.
        </p>

        {error && (
          <div className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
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
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-lg border border-[#46636c]/30 bg-white px-3.5 py-2.5 text-sm text-[#0c0f12] focus:border-[#0c0f12] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#0c0f12] px-4 py-2.5 text-sm font-semibold text-[#f6ff52] transition hover:bg-[#123a4a] disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#46636c]">
          New to Lanka Trip Studio?{" "}
          <Link
            href="/register"
            className="font-semibold text-[#0c0f12] underline decoration-[#b6fce1] decoration-2 underline-offset-4"
          >
            Create an account
          </Link>
        </p>
      </div>
    </main>
  );
}