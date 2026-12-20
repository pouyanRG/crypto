"use client";

import clsx from "clsx";

const VARIANTS = {
  primary:
    "border border-white/15 [background-image:var(--gradient-primary)] text-[var(--color-on-primary)] shadow-[var(--shadow-glow-accent)] hover:-translate-y-px hover:brightness-110 active:translate-y-0 active:brightness-95",
  secondary:
    "border border-[var(--color-border)] bg-[var(--color-glass-strong)] text-[var(--color-text-primary)] backdrop-blur-xl hover:bg-[var(--color-surface-hover)] active:bg-[var(--color-surface-hover)]",
  outline: "border border-[var(--color-border)] bg-transparent text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)] active:bg-[var(--color-surface-hover)]",
  ghost: "bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]",
  destructive: "border border-transparent bg-[var(--color-down)] text-[var(--color-on-down)] hover:opacity-90 active:opacity-85",
};

const SIZES = {
  sm: "min-h-8 px-3 py-1 text-xs",
  md: "min-h-9 px-3.5 py-2 text-sm",
  lg: "min-h-11 px-5 py-2.5 text-base",
  icon: "size-9",
};

/** @param {{ variant?: string, size?: string, loading?: boolean, disabled?: boolean, type?: "button" | "submit" | "reset", children?: import("react").ReactNode, className?: string, [key: string]: any }} props */
export default function Button({ variant = "primary", size = "md", loading = false, disabled = false, type = "button", children = null, className = undefined, ...props }) {
  return (
    <button
      {...props}
      type={type}
      aria-busy={loading ? "true" : props["aria-busy"]}
      disabled={disabled || loading}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-[var(--radius-pill)] font-semibold tracking-[-0.01em] transition-[background-color,border-color,transform,opacity,box-shadow] duration-200 ease-[var(--ease-standard)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        VARIANTS[variant] ?? VARIANTS.primary,
        SIZES[size] ?? SIZES.md,
        className,
      )}
    >
      {loading && <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />}
      {children}
    </button>
  );
}
