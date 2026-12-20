"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { toast } from "@/components/ui/Toast";
import { useT, type TKey } from "@/lib/i18n";

const MESSAGES: Record<string, { tone: "warn" | "bad"; title: TKey; text: TKey }> = {
  unavailable: { tone: "warn", title: "qn.un.t", text: "qn.un.x" },
  busy: { tone: "warn", title: "qn.busy.t", text: "qn.busy.x" },
  check: { tone: "bad", title: "qn.check.t", text: "qn.check.x" },
};

/** Shows a pop-up for ?notice=… (set when a booking button couldn't continue), then removes it from the address. */
export function QueryNotice() {
  const pathname = usePathname();
  const { t, ready } = useT();
  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    const code = url.searchParams.get("notice");
    if (!code) return;
    const message = MESSAGES[code];
    if (message) toast(message.tone, t(message.text), t(message.title));
    url.searchParams.delete("notice");
    window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
  }, [pathname, ready, t]);
  return null;
}
