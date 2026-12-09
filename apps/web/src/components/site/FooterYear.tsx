"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** Current year on the client (the server render uses a stable fallback). */
export function useYear() {
  return useSyncExternalStore(subscribe, () => new Date().getFullYear(), () => 2026);
}

export function FooterYear() {
  return <>{useYear()}</>;
}
