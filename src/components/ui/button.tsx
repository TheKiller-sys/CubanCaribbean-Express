import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "gold" | "outlineInvert" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "bg-electric-600 text-white shadow-sm hover:bg-electric-700 active:bg-electric-800 border border-electric-700/40",
  secondary:
    "bg-white text-navy-900 border border-silver-300 hover:border-navy-300 hover:bg-silver-50",
  ghost: "bg-transparent text-navy-700 hover:bg-navy-50 border border-transparent",
  gold: "bg-gold-400 text-navy-950 hover:bg-gold-300 border border-gold-500/40",
  outlineInvert:
    "bg-white/5 text-white border border-white/25 hover:bg-white/10 hover:border-white/40 backdrop-blur-sm",
  danger: "bg-red-600 text-white border border-red-700 hover:bg-red-700",
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3.5 text-[0.8125rem] gap-1.5 rounded-md",
  md: "h-11 px-5 text-sm gap-2 rounded-lg",
  lg: "h-13 px-7 text-[0.9375rem] gap-2.5 rounded-lg",
};

const BASE =
  "inline-flex items-center justify-center font-medium tracking-[-0.01em] whitespace-nowrap transition-all duration-200 ease-premium disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-500 focus-visible:ring-offset-2";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

export function Button({ className, variant = "primary", size = "md", ...props }: ButtonProps) {
  return <button className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />;
}

export type ButtonLinkProps = React.ComponentProps<typeof Link> & {
  variant?: Variant;
  size?: Size;
};

export function ButtonLink({ className, variant = "primary", size = "md", ...props }: ButtonLinkProps) {
  return <Link className={cn(BASE, VARIANTS[variant], SIZES[size], className)} {...props} />;
}

export function buttonClasses(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cn(BASE, VARIANTS[variant], SIZES[size], extra);
}
