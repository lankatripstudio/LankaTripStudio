"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import { cx } from "@/lib/cx";

/** Input with an icon inside, as on the sign-in card. Passwords get a show/hide button. */
export function AuthField({ icon: Icon, label, type = "text", className, ...rest }: { icon: LucideIcon; label: string } & ComponentProps<"input">) {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <span className="relative block">
        <Icon size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
        <input type={isPassword && show ? "text" : type} placeholder={label} aria-label={label}
          className={cx("h-13 w-full rounded-xl border border-line bg-white pl-11 text-[0.95rem] text-ink placeholder:text-ink-faint transition focus:border-lagoon focus:outline-none focus:ring-4 focus:ring-lagoon-soft",
            isPassword ? "pr-12" : "pr-4", className)} {...rest} />
        {isPassword && (
          <button type="button" onClick={() => setShow((value) => !value)} aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink-faint hover:text-lagoon">
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </span>
    </label>
  );
}
