import type { TextareaHTMLAttributes } from "react";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string;
};

const Textarea = ({
  label,
  id,
  error,
  className = "",
  ...props
}: TextareaProps) => {
  return (
    <div className="mb-4">
      <label
        className="mb-1.5 block text-[13px] font-medium text-ink-soft"
        htmlFor={id}
      >
        {label}
      </label>
      <textarea
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full rounded-lg border bg-surface px-3 py-2.5 text-sm text-ink transition-colors placeholder:text-muted/60 focus:outline-none focus:ring-2 ${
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

export default Textarea;
