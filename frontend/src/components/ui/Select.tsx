import type { SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  error?: string;
  hideLabel?: boolean;
};

const Select = ({
  label,
  id,
  error,
  hideLabel = false,
  className = "",
  children,
  ...props
}: SelectProps) => {
  return (
    <div className="mb-4">
      <label
        className={`${hideLabel ? "sr-only" : "mb-1.5 block text-[13px] font-medium text-ink-soft"}`}
        htmlFor={id}
      >
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`h-10 w-full appearance-none rounded-lg border bg-surface pr-9 pl-3 text-sm text-ink transition-colors focus:outline-none focus:ring-2 ${
            error
              ? "border-danger/50 focus:border-danger focus:ring-danger/15"
              : "border-line hover:border-ink/20 focus:border-pine focus:ring-pine/15"
          } ${className}`}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted"
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
};

export default Select;
