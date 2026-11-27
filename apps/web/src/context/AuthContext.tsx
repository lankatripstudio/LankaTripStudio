"use client";

import React, { createContext, useContext, useState, useSyncExternalStore } from "react";

export interface AuthUser {
  userId: string;
  email: string;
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
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const TOKEN_KEY = "lts_jwt_token";
const USER_KEY = "lts_user";
const GUEST_DRAFT_KEY = "lts_guest_trip_draft_id";

// A Suspense child can hydrate after the provider has restored localStorage.
// Give each consumer the same auth snapshot used by the server for its hydration render.
const subscribeToHydration = () => () => {};
const getClientHydration = () => true;
const getServerHydration = () => false;

function readStoredSession(): { user: AuthUser | null; token: string | null } {
  if (typeof window === "undefined") return { user: null, token: null };
  const token = localStorage.getItem(TOKEN_KEY);
  const savedUser = localStorage.getItem(USER_KEY);
  if (!token || !savedUser) return { user: null, token: null };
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
    fullName?: string | null;
    roles: string[];
  }) => {
    const authUser: AuthUser = {
      userId: data.userId,
      email: data.email,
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
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || "Invalid email or password.");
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

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setSession({ user: null, token: null });
  };

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, login, register, logout }}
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
