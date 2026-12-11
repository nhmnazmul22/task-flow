/* eslint-disable react-refresh/only-export-components */
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";

type ToastVariant = "success" | "error" | "info" | "warning";

type ToastType = {
  id: string;
  type: ToastVariant;
  title: string;
  description?: string;
  duration?: number;
  actionProps?: {
    children: ReactNode;
    onClick: () => void;
  };
};

type Listener = () => void;

let toasts: ToastType[] = [];
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return toasts;
}

function addToast(toast: Omit<ToastType, "id">) {
  const id = crypto.randomUUID();
  toasts = [...toasts, { ...toast, id }]; // new array ref - required for useSyncExternalStore to detect change
  notify();
  return id;
}

function closeToast(id: string) {
  toasts = toasts.filter((t) => t.id !== id);
  notify();
}

export const toast = {
  success: (
    title: string,
    opts?: Partial<Omit<ToastType, "id" | "type" | "title">>,
  ) => addToast({ type: "success", title, ...opts }),
  error: (
    title: string,
    opts?: Partial<Omit<ToastType, "id" | "type" | "title">>,
  ) => addToast({ type: "error", title, ...opts }),
  info: (
    title: string,
    opts?: Partial<Omit<ToastType, "id" | "type" | "title">>,
  ) => addToast({ type: "info", title, ...opts }),
  warning: (
    title: string,
    opts?: Partial<Omit<ToastType, "id" | "type" | "title">>,
  ) => addToast({ type: "warning", title, ...opts }),
  dismiss: (id: string) => closeToast(id),
};

type ToasterProps = {
  direction?: "top-left" | "top-right" | "bottom-left" | "bottom-right";
  className?: string;
  timeoutTimeInMS?: number;
};

const directionClasses: Record<string, string> = {
  "top-left": "top-4 left-4 items-start",
  "top-right": "top-4 right-4 items-end",
  "bottom-left": "bottom-4 left-4 items-start",
  "bottom-right": "bottom-4 right-4 items-end",
};

export const Toaster = ({
  direction = "bottom-right",
  className = "",
  timeoutTimeInMS = 3000,
}: ToasterProps) => {
  const currentToasts = useSyncExternalStore(subscribe, getSnapshot);

  return (
    <div
      aria-live="polite"
      className={`fixed z-[60] flex flex-col gap-2 ${directionClasses[direction]} ${className}`}
    >
      {currentToasts.map((t) => (
        <Toast
          key={t.id}
          toast={t}
          onClose={closeToast}
          defaultDuration={timeoutTimeInMS}
        />
      ))}
    </div>
  );
};

type ToastItemProps = {
  toast: ToastType;
  onClose: (id: string) => void;
  defaultDuration: number;
};

const variantStyles: Record<
  ToastVariant,
  { icon: typeof Info; plate: string }
> = {
  success: { icon: CheckCircle2, plate: "bg-pine-tint text-pine" },
  error: { icon: AlertCircle, plate: "bg-danger-tint text-danger" },
  info: { icon: Info, plate: "bg-plum-tint text-plum" },
  warning: { icon: AlertTriangle, plate: "bg-amber-tint text-amber" },
};

const Toast = ({ toast, onClose, defaultDuration }: ToastItemProps) => {
  const duration = toast.duration ?? defaultDuration;
  const { icon: Icon, plate } = variantStyles[toast.type];

  useEffect(() => {
    if (duration <= 0) return;
    const timer = setTimeout(() => onClose(toast.id), duration);
    return () => clearTimeout(timer);
  }, [toast.id, duration, onClose]);

  return (
    <div
      role="status"
      className="flex w-full min-w-70 max-w-sm animate-pop items-start gap-3 rounded-lg border border-line bg-surface p-3.5 shadow-lift"
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${plate}`}
      >
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-ink">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-[13px] leading-snug text-muted">
            {toast.description}
          </p>
        )}
        {toast.actionProps && (
          <button
            type="button"
            onClick={toast.actionProps.onClick}
            className="mt-1.5 text-[13px] font-semibold text-pine underline-offset-2 hover:underline"
          >
            {toast.actionProps.children}
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => onClose(toast.id)}
        className="rounded p-1 text-muted transition-colors hover:bg-canvas hover:text-ink"
        aria-label="Dismiss"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
