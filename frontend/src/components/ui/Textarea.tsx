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
        className="block text-gray-700 text-sm font-medium mb-2"
        htmlFor={id}
      >
        {label}
      </label>
      <textarea
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full px-4 py-2.5 border rounded-lg text-gray-800 transition-all duration-200
                focus:outline-none focus:ring-2 ${
                  error
                    ? "border-red-400 focus:ring-red-400"
                    : "border-gray-300 focus:ring-emerald-400"
                } ${className}`}
        {...props}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-xs text-red-500">
          {error}
        </p>
      )}
    </div>
  );
};

export default Textarea;
