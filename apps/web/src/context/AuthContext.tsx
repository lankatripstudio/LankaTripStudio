"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export interface AuthUser {
  userId: string;
  email: string;
  roles: string[];
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, role?: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
const TOKEN_KEY = "lts_jwt_token";
const USER_KEY = "lts_user";
const GUEST_DRAFT_KEY = "lts_guest_trip_draft_id";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    const savedUser = localStorage.getItem(USER_KEY);
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setIsLoading(false);
  }, []);

  const persistSession = (data: {
    token: string;
    userId: string;
    email: string;
    roles: string[];
  }) => {
    const authUser: AuthUser = {
      userId: data.userId,
      email: data.email,
      roles: data.roles,
    };
    localStorage.setItem(TOKEN_KEY, data.token);
    localStorage.setItem(USER_KEY, JSON.stringify(authUser));
    localStorage.removeItem(GUEST_DRAFT_KEY);
    setToken(data.token);
    setUser(authUser);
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
    role: string = "Traveler"
  ) => {
    const guestTripDraftId = localStorage.getItem(GUEST_DRAFT_KEY);
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password,
        role,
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
    setToken(null);
    setUser(null);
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
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}