"use client";

import React, { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { safeFetch } from "@/lib/net";

/**
 * Sign-in state.
 *
 * The session itself is an httpOnly, Secure cookie set by the server: page scripts can't read it,
 * so it can't be stolen by injected code. The browser only keeps the non-secret profile (name,
 * email, roles) to draw the page quickly, and confirms it with the server on load and when the
 * tab comes back into focus.
 */
export interface AuthUser {
  userId: string;
  email: string;
  /** Sign-in name (the admin account uses a username instead of an email). */
  username?: string | null;
  fullName?: string | null;
  roles: string[];
}

interface AuthContextType {
  user: AuthUser | null;
  /** Always null: the token lives only in the httpOnly cookie. Kept for older callers. */
  token: null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (email: string, password: string, role?: string, fullName?: string) => Promise<AuthUser>;
  logout: () => void;
  /** Change the signed-in user's username and/or password (current password required). */
  updateCredentials: (input: { currentPassword: string; username?: string; newPassword?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const USER_KEY = "lts_user";
const LEGACY_TOKEN_KEY = "lts_jwt_token";
const GUEST_DRAFT_KEY = "lts_guest_trip_draft_id";
const JSON_HEADERS = { "Content-Type": "application/json" };

const subscribeToHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;

function readProfile(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    // Tokens were kept in the browser before: remove any that are left.
    localStorage.removeItem(LEGACY_TOKEN_KEY);
    const saved = localStorage.getItem(USER_KEY);
    if (!saved) return null;
    const user = JSON.parse(saved) as AuthUser;
    return typeof user.userId === "string" && Array.isArray(user.roles) ? user : null;
  } catch { return null; }
}
function storeProfile(user: AuthUser | null) {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user)); else localStorage.removeItem(USER_KEY);
  } catch { /* private mode: the cookie still works */ }
}
const toUser = (data: { userId?: string; id?: string; email?: string | null; username?: string | null; fullName?: string | null; roles?: string[] }): AuthUser => ({
  userId: String(data.userId ?? data.id ?? ""), email: data.email ?? "", username: data.username ?? data.email ?? null,
  fullName: data.fullName ?? null, roles: Array.isArray(data.roles) ? data.roles : [],
});
async function messageFrom(res: Response, fallback: string) {
  const body = await res.json().catch(() => ({})) as { message?: string; errors?: string[] };
  return Array.isArray(body.errors) ? body.errors.join(" ") : body.message || fallback;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(readProfile);
  const [checked, setChecked] = useState(false);

  const apply = useCallback((next: AuthUser | null) => { storeProfile(next); setUser(next); }, []);

  /** Ask the server who is signed in (the cookie decides). */
  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.status === 204) apply(null);
      else if (res.ok) apply(toUser(await res.json()));
      else if (res.status === 401 || res.status === 403 || res.status === 404) apply(null);
    } catch { /* offline: keep what we have */ }
    setChecked(true);
  }, [apply]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing with the server session on load
    void refresh();
    const onFocus = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", onFocus);
    return () => document.removeEventListener("visibilitychange", onFocus);
  }, [refresh]);

  const login = async (email: string, password: string) => {
    const guestTripDraftId = localStorage.getItem(GUEST_DRAFT_KEY);
    const res = await safeFetch("/api/auth/login", {
      method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ email, password, guestTripDraftId: guestTripDraftId || null }),
    });
    if (!res.ok) throw new Error(await messageFrom(res, "Invalid username/email or password."));
    const next = toUser(await res.json());
    localStorage.removeItem(GUEST_DRAFT_KEY);
    apply(next);
    return next;
  };

  const register = async (email: string, password: string, role = "Traveler", fullName?: string) => {
    const guestTripDraftId = localStorage.getItem(GUEST_DRAFT_KEY);
    const res = await safeFetch("/api/auth/register", {
      method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ email, password, role, fullName, guestTripDraftId: guestTripDraftId || null }),
    });
    if (!res.ok) throw new Error(await messageFrom(res, "Registration failed."));
    const next = toUser(await res.json());
    localStorage.removeItem(GUEST_DRAFT_KEY);
    apply(next);
    return next;
  };

  const updateCredentials = async (input: { currentPassword: string; username?: string; newPassword?: string }) => {
    const res = await safeFetch("/api/auth/me/credentials", { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify(input) });
    if (res.status === 401) { apply(null); throw new Error("Your session has ended. Sign in again."); }
    if (!res.ok) throw new Error(await messageFrom(res, "Could not save the changes."));
    const data = await res.json() as { username: string | null };
    if (user) apply({ ...user, username: data.username });
  };

  const logout = () => {
    apply(null);
    void fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
  };

  return (
    <AuthContext.Provider value={{ user, token: null, isLoading: !checked && !user, login, register, logout, updateCredentials }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  const hydrated = useSyncExternalStore(subscribeToHydration, getClientHydration, getServerHydration);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return hydrated ? ctx : { ...ctx, user: null, token: null, isLoading: true };
}
