"use client";

import { useEffect } from "react";
import { markBooted } from "@/lib/boot";

/** Mounted in the root layout. Its effect runs after the first page's effects, then marks the app as booted. */
export function BootMarker() {
  useEffect(() => { markBooted(); }, []);
  return null;
}
