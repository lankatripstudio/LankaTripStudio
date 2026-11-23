"use client";

import { useSyncExternalStore } from "react";

function formatGreeting(
  hour: number | null,
  fullName?: string | null,
  email?: string | null
): string {
  const period =
    hour === null
      ? "Hello"
      : hour < 12
        ? "Good morning"
        : hour < 18
          ? "Good afternoon"
          : "Good evening";

  const displayName =
    fullName?.trim().split(/\s+/)[0] ||
    (email ? email.split("@")[0].replace(/[._-]/g, " ") : "there");

  const formattedName =
    displayName.charAt(0).toUpperCase() + displayName.slice(1);

  return `${period}, ${formattedName}.`;
}

export function getTimeGreeting(
  fullName?: string | null,
  email?: string | null
): string {
  return formatGreeting(new Date().getHours(), fullName, email);
}

function subscribeToTime(onChange: () => void): () => void {
  const interval = window.setInterval(onChange, 60_000);
  return () => window.clearInterval(interval);
}

function getClientHour(): number {
  return new Date().getHours();
}

function getServerHour(): null {
  return null;
}

export function useTimeGreeting(
  fullName?: string | null,
  email?: string | null
): string {
  const hour = useSyncExternalStore(subscribeToTime, getClientHour, getServerHour);
  return formatGreeting(hour, fullName, email);
}
