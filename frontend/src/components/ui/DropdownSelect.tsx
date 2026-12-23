import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";

export type DropdownOption<T extends string = string> = {
  value: T;
  label: string;
};

type DropdownSelectProps<T extends string = string> = {
  id: string;
  label: string;
  options: DropdownOption<T>[];
  onSelect: (value: T) => void;
  value: T | "";
  action?: { label: string; onSelect: () => void };
  hideLabel?: boolean;
  labelClassName?: string;
  wrapperClassName?: string;
  ariaLabel?: string;
  emptyLabel?: string;
  disabled?: boolean;
  compact?: boolean;
};

const DropdownSelect = <T extends string = string>({
  id,
  label,
  options,
  onSelect,
  value,
  action,
  hideLabel = false,
  labelClassName,
  wrapperClassName = "",
  ariaLabel,
  emptyLabel = "No options",
  disabled = false,
  compact = true,
}: DropdownSelectProps<T>) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    if (!open) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleSelect = (optionValue: T) => {
    setOpen(false);
    onSelect(optionValue);
  };

  const handleAction = () => {
    setOpen(false);
    action?.onSelect();
  };

  return (
    <div ref={wrapperRef} className={`relative ${wrapperClassName}`}>
      <label
        id={`${id}-label`}
        htmlFor={id}
        className={
          hideLabel
            ? "sr-only"
            : (labelClassName ??
              "mb-1.5 block text-[13px] font-medium text-ink-soft")
        }
      >
        {label}
      </label>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabel ? undefined : `${id}-label`}
        onClick={() => setOpen((current) => !current)}
        className={`flex w-full cursor-pointer appearance-none items-center justify-between gap-2 rounded-lg border bg-surface text-left text-ink transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
          compact
            ? "h-9 pr-3 pl-3 text-[13px] font-medium shadow-card hover:border-pine/40"
            : "h-10 pr-3 pl-3 text-sm hover:border-ink/20"
        } ${open ? "border-pine ring-2 ring-pine/15" : "border-line"}`}
      >
        <span className="truncate">{selected?.label ?? emptyLabel}</span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-labelledby={`${id}-label`}
          className="absolute right-0 left-0 z-40 mt-1.5 overflow-hidden rounded-lg border border-line bg-surface p-1 shadow-lift"
        >
          <div className="max-h-64 overflow-y-auto">
            {options.length === 0 && (
              <p className="px-3 py-2 text-[13px] text-muted">{emptyLabel}</p>
            )}
            {options.map((option) => {
              const active = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelect(option.value)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-[13px] transition-colors ${
                    active
                      ? "bg-pine-tint font-semibold text-pine"
                      : "text-ink-soft hover:bg-canvas hover:text-ink"
                  }`}
                >
                  <span className="truncate">{option.label}</span>
                  {active && <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
          {action && (
            <div className="mt-1 border-t border-line pt-1">
              <button
                type="button"
                onClick={handleAction}
                className="flex w-full cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-left text-[13px] font-medium text-pine transition-colors hover:bg-pine-tint"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                {action.label}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DropdownSelect;
