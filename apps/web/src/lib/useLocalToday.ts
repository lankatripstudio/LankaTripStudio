"use client";

import { useSyncExternalStore } from "react";
import { todayLocalYYYYMMDD } from "@/lib/tripDates";

const subscribe = (notify: () => void) => {
  const timer = window.setInterval(notify, 60_000);
  return () => window.clearInterval(timer);
};
const serverSnapshot = () => "";

// The server renders an empty minimum, then the browser supplies its local date after hydration.
export function useLocalToday(): string {
  return useSyncExternalStore(subscribe, todayLocalYYYYMMDD, serverSnapshot);
}
