import type { ReactNode } from "react";
import { AlertTriangle, RefreshCw, ShieldAlert } from "lucide-react";
import Button from "@/components/ui/Button";

type ErrorStateProps = {
  message: string;
  status?: number | null;
  onRetry?: () => void;
  retryLabel?: string;
  action?: ReactNode;
};

const ErrorState = ({
  message,
  status,
  onRetry,
  retryLabel = "Try again",
  action,
}: ErrorStateProps) => {
  const forbidden = status === 403;
  const Icon = forbidden ? ShieldAlert : AlertTriangle;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-start gap-3 border-l-2 border-danger px-5 py-4">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-danger-tint text-danger">
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">
            {forbidden ? "You do not have access" : "Something went wrong"}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {forbidden
              ? "Your workspace role does not allow this. Ask an owner or admin for access."
              : message}
          </p>
          {(onRetry && !forbidden) || action ? (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {onRetry && !forbidden && (
                <Button variant="secondary" size="sm" onClick={onRetry}>
                  <RefreshCw className="h-3.5 w-3.5" />
                  {retryLabel}
                </Button>
              )}
              {action}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default ErrorState;
