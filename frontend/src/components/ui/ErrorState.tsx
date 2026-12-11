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
    <div className="rounded-xl border border-red-200 bg-red-50 p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
          <Icon className="w-5 h-5" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-red-700">
            {forbidden ? "You do not have access" : "Something went wrong"}
          </p>
          <p className="mt-1 text-sm text-red-600">
            {forbidden
              ? "Your workspace role does not allow this. Ask an owner or admin for access."
              : message}
          </p>
          {(onRetry && !forbidden) || action ? (
            <div className="mt-3 flex items-center gap-3">
              {onRetry && !forbidden && (
                <Button variant="secondary" onClick={onRetry}>
                  <span className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4" />
                    {retryLabel}
                  </span>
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
