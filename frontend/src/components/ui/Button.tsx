import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant =
  | "default"
  | "primary"
  | "secondary"
  | "danger"
  | "success"
  | "ghost"
  | "outline";

type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
  fullWidth?: boolean;
};

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-[background-color,border-color,color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/25 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50 active:translate-y-px";

const variants: Record<ButtonVariant, string> = {
  default: "bg-ink text-white hover:bg-ink-soft",
  primary: "bg-pine text-white shadow-card hover:bg-pine-deep",
  secondary:
    "border border-line bg-surface text-ink hover:border-ink/25 hover:bg-canvas",
  danger: "bg-danger text-white hover:bg-danger/90",
  success: "bg-pine text-white shadow-card hover:bg-pine-deep",
  ghost: "text-ink-soft hover:bg-ink/5 hover:text-ink",
  outline: "border border-pine/25 text-pine hover:bg-pine-tint",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 rounded-md px-3 text-[13px]",
  md: "h-9.5 rounded-lg px-4 text-sm",
  lg: "h-11 rounded-lg px-5 text-sm",
};

const Button = ({
  variant = "primary",
  size = "md",
  children,
  fullWidth = false,
  className = "",
  ...props
}: ButtonProps) => {
  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${
        fullWidth ? "w-full" : ""
      } ${className}`}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
