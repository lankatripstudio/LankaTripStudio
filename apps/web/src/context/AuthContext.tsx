"use client";

import React, { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";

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
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, role?: string, fullName?: string) => Promise<void>;
  logout: () => void;
  /** Change the signed-in user's username and/or password (current password required). */
  updateCredentials: (input: { currentPassword: string; username?: string; newPassword?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5158";
const TOKEN_KEY = "lts_jwt_token";
const USER_KEY = "lts_user";
const GUEST_DRAFT_KEY = "lts_guest_trip_draft_id";

// A Suspense child can hydrate after the provider has restored localStorage.
// Give each consumer the same auth snapshot used by the server for its hydration render.
const subscribeToHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;

/** When the sign-in token stops working (ms since 1970), or null if it can't be read. */
function tokenExpiry(token: string): number | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const payload = JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

function clearStoredSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function readStoredSession(): { user: AuthUser | null; token: string | null } {
  if (typeof window === "undefined") return { user: null, token: null };
  const token = localStorage.getItem(TOKEN_KEY);
  const savedUser = localStorage.getItem(USER_KEY);
  if (!token || !savedUser) return { user: null, token: null };
  // An expired token only produces 401s: forget it so the admin sends you to sign in.
  const expires = tokenExpiry(token);
  if (expires !== null && expires <= Date.now()) {
    clearStoredSession();
    return { user: null, token: null };
  }
  try {
    const user = JSON.parse(savedUser) as AuthUser;
    if (typeof user.userId !== "string" || !Array.isArray(user.roles)) {
      return { user: null, token: null };
    }
    return { user, token };
  } catch {
    return { user: null, token: null };
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState(readStoredSession);
  const { user, token } = session;
  const isLoading = false;

  const persistSession = (data: {
    token: string;
    userId: string;
    email: string;
    username?: string | null;
    fullName?: string | null;
    roles: string[];
  }) => {
    const authUser: AuthUser = {
      userId: data.userId,
      email: data.email ?? "",
      username: data.username ?? data.email,
      fullName: data.fullName,
      roles: data.roles,
    };
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(authUser));
    localStorage.removeItem(GUEST_DRAFT_KEY);
    setSession({ user: authUser, token: data.token });
  };

  const login = async (email: string, password: string) => {
    const guestTripDraftId = localStorage.getItem(GUEST_DRAFT_KEY);
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        guestTripDraftId: guestTripDraftId || null,
      }),
    }).catch(() => {
      throw new Error(`Can't reach the server at ${API_BASE}. Start the backend (start-backend.ps1) and try again.`);
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Invalid username/email or password.");
    }

    const data = await res.json();
    persistSession(data);
  };

  const register = async (
    email: string,
    password: string,
    role: string = "Traveler",
    fullName?: string
  ) => {
    const guestTripDraftId = localStorage.getItem(GUEST_DRAFT_KEY);
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        role,
        fullName,
        guestTripDraftId: guestTripDraftId || null,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      const msg = Array.isArray(err.errors)
        ? err.errors.join(" ")
        : err.message || "Registration failed.";
      throw new Error(msg);
    }

    const data = await res.json();
    persistSession(data);
  };

  const updateCredentials = async (input: { currentPassword: string; username?: string; newPassword?: string }) => {
    const res = await fetch(`${API_BASE}/api/auth/me/credentials`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(input),
    }).catch(() => null);
    if (!res) throw new Error("The API is not reachable.");
    if (res.status === 401) throw new Error("Your session has ended. Sign in again.");
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Could not save the changes.");
    }
    const data = await res.json() as { username: string | null };
    if (user) {
      const next = { ...user, username: data.username };
      localStorage.setItem(USER_KEY, JSON.stringify(next));
      setSession({ user: next, token });
    }
  };

  const logout = () => {
    clearStoredSession();
    setSession({ user: null, token: null });
  };

  // Sign out the moment the token expires, instead of leaving pages that only get 401s.
  useEffect(() => {
    if (!token) return;
    const expires = tokenExpiry(token);
    if (expires === null) return;
    const end = () => { clearStoredSession(); setSession({ user: null, token: null }); };
    const wait = expires - Date.now();
    if (wait <= 0) { end(); return; }
    const timer = window.setTimeout(end, Math.min(wait, 2_147_000_000));
    return () => window.clearTimeout(timer);
  }, [token]);

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, login, register, logout, updateCredentials }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientHydration,
    getServerHydration
  );
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return hydrated
    ? ctx
    : { ...ctx, user: null, token: null, isLoading: true };
}
