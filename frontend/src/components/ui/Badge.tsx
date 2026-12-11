import type { ReactNode } from "react";

type BadgeVariant = "neutral" | "success" | "warning" | "danger" | "info";

type BadgeProps = {
  variant?: BadgeVariant;
  dot?: boolean;
  children: ReactNode;
};

const variants: Record<BadgeVariant, string> = {
  neutral: "border-line bg-canvas text-ink-soft",
  success: "border-pine/15 bg-pine-tint text-pine",
  warning: "border-amber/15 bg-amber-tint text-amber",
  danger: "border-danger/15 bg-danger-tint text-danger",
  info: "border-plum/15 bg-plum-tint text-plum",
};

const Badge = ({ variant = "neutral", dot = false, children }: BadgeProps) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${variants[variant]}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
        />
      )}
      {children}
    </span>
  );
};

export default Badge;
