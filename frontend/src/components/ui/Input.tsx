import type { InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hideLabel?: boolean;
  wrapperClassName?: string;
};

const Input = ({
  label,
  id,
  error,
  hideLabel = false,
  wrapperClassName = "mb-4",
  className = "",
  ...props
}: InputProps) => {
  return (
    <div className={wrapperClassName}>
      <label
        className={`${hideLabel ? "sr-only" : "mb-1.5 block text-[13px] font-medium text-ink-soft"}`}
        htmlFor={id}
      >
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`h-10 w-full rounded-lg border bg-surface px-3 text-sm text-ink transition-colors placeholder:text-muted/60 focus:outline-none focus:ring-2 ${
          error
            ? "border-danger/50 focus:border-danger focus:ring-danger/15"
            : "border-line hover:border-ink/20 focus:border-pine focus:ring-pine/15"
        } ${className}`}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
};

export default Input;
