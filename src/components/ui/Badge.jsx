import clsx from "clsx";

const VARIANTS = {
  up: "bg-[var(--color-up-muted)] text-[var(--color-up)]",
  down: "bg-[var(--color-down-muted)] text-[var(--color-down)]",
  neutral: "bg-[var(--color-neutral-muted)] text-[var(--color-neutral)]",
  warning: "bg-[var(--color-warning-muted)] text-[var(--color-warning)]",
};

export function changeVariant(value) { if (value > 0) return "up"; if (value < 0) return "down"; return "neutral"; }

export default function Badge({ variant = "neutral", children, className = undefined, "aria-label": ariaLabel = undefined, ...props }) {
  const resolvedVariant = VARIANTS[variant] ? variant : "neutral";
  return <span className={clsx("inline-flex items-center gap-1 rounded-[var(--radius-pill)] px-2 py-1 text-[11px] font-semibold leading-none tracking-[-0.01em] font-tabular tabular-nums", VARIANTS[resolvedVariant], className)} aria-label={ariaLabel} {...props}>{children}</span>;
}
