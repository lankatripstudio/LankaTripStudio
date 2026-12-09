import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/cx";

type Variant = "primary" | "sun" | "secondary" | "ghost" | "light" | "outlineLight" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-55 whitespace-nowrap";
const variants: Record<Variant, string> = {
  primary: "bg-lagoon text-white hover:bg-lagoon-deep shadow-[0_8px_20px_-10px_rgb(19_89_85/0.8)]",
  sun: "bg-sun text-ink hover:bg-[#ffbd3a] shadow-[0_8px_20px_-10px_rgb(217_139_6/0.9)]",
  secondary: "bg-shell text-ink border border-line hover:border-lagoon hover:text-lagoon",
  ghost: "text-ink-soft hover:text-lagoon hover:bg-lagoon-soft/60",
  light: "bg-white text-ink hover:bg-sand-soft",
  outlineLight: "border border-white/60 text-white hover:bg-white hover:text-ink",
  danger: "bg-bad-soft text-bad hover:bg-bad hover:text-white",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-11 px-5 text-[0.95rem]",
  lg: "h-13 px-7 text-base",
};

interface Common { variant?: Variant; size?: Size; className?: string; children: ReactNode }

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cx(base, variants[variant], sizes[size], className);
}

export function Button({ variant, size, className, children, type = "button", ...rest }: Common & ComponentProps<"button">) {
  return <button type={type} className={buttonClass(variant, size, className)} {...rest}>{children}</button>;
}

export function ButtonLink({ variant, size, className, children, href, ...rest }: Common & ComponentProps<typeof Link>) {
  return <Link href={href} className={buttonClass(variant, size, className)} {...rest}>{children}</Link>;
}
