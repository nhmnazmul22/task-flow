import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { CheckCircle2, MailX, RefreshCw, Users } from "lucide-react";
import Button from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import {
  clearPendingInvitationToken,
  setPendingInvitationToken,
} from "@/lib/pendingInvitation";
import { invitationService } from "@/services/invitation.service";
import { ApiError } from "@/types/api";
import type { AcceptInvitationResult } from "@/types/invitation";

type AcceptState =
  | { kind: "accepting" }
  | { kind: "success"; result: AcceptInvitationResult }
  | { kind: "error"; message: string; status?: number };

const AcceptInvitation = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const { status, logout } = useAuth();
  const navigate = useNavigate();
  const startedRef = useRef(false);

  const [state, setState] = useState<AcceptState>(
    token
      ? { kind: "accepting" }
      : { kind: "error", message: "This invitation link is missing its token." },
  );

  useEffect(() => {
    if (status === "anonymous" && token) {
      setPendingInvitationToken(token);
    }
  }, [status, token]);

  useEffect(() => {
    if (status !== "authenticated" || !token || startedRef.current) {
      return;
    }

    startedRef.current = true;

    invitationService
      .accept(token)
      .then((response) => {
        if (!response.success) {
          throw new Error(response.message);
        }
        clearPendingInvitationToken();
        setState({ kind: "success", result: response.data });
      })
      .catch((error: unknown) => {
        const status =
          error instanceof ApiError ? error.status : undefined;
        const message =
          error instanceof Error
            ? error.message
            : "The invitation could not be accepted";

        if (status === 409) {
          clearPendingInvitationToken();
        }

        setState({ kind: "error", message, status });
      });
  }, [status, token]);

  if (status === "loading") {
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-500" />
        <p className="text-sm text-slate-500">Checking your session...</p>
      </div>
    );
  }

  if (status === "anonymous") {
    return <Navigate to="/login" replace />;
  }

  if (!token && state.kind === "error") {
    return <ErrorCard title="Invitation link invalid" message={state.message} />;
  }

  if (state.kind === "accepting") {
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-emerald-500" />
        <p className="text-sm text-slate-500">Accepting your invitation...</p>
      </div>
    );
  }

  if (state.kind === "success") {
    const { result } = state;
    return (
      <div className="text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="w-7 h-7" />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">
          Invitation accepted
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          You joined the workspace as{" "}
          <span className="font-medium text-slate-800">
            {result.member.role}
          </span>
          .
        </p>
        <div className="mt-6 flex flex-col items-center gap-3">
          <Link to={`/app/workspaces/${result.member.workspaceId}`}>
            <Button variant="primary">
              <span className="flex items-center gap-2">
                <Users className="w-4 h-4" />
                Open workspace
              </span>
            </Button>
          </Link>
          <Link
            to="/app/workspaces"
            className="text-sm font-medium text-slate-500 hover:text-slate-700"
          >
            View all workspaces
          </Link>
        </div>
      </div>
    );
  }

  const handleSwitchAccount = async () => {
    setPendingInvitationToken(token);
    await logout();
    toast.success("Signed out", {
      description: "Sign in with the invited email address.",
    });
    navigate("/login", { replace: true });
  };

  return (
    <div className="text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <MailX className="w-7 h-7" />
      </span>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">
        Invitation could not be accepted
      </h1>
      <p className="mt-2 text-sm text-slate-600">{state.message}</p>

      <div className="mt-6 flex flex-col items-center gap-3">
        {state.status === 403 && (
          <Button variant="primary" onClick={handleSwitchAccount}>
            <span className="flex items-center gap-2">
              <RefreshCw className="w-4 h-4" />
              Sign in with another account
            </span>
          </Button>
        )}
        {(state.status === 409 || state.status === 400) && (
          <Link to="/app/workspaces">
            <Button variant="primary">Go to your workspaces</Button>
          </Link>
        )}
        <Link
          to="/app"
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          Back to the app
        </Link>
      </div>
    </div>
  );
};

const ErrorCard = ({
  title,
  message,
}: {
  title: string;
  message: string;
}) => {
  return (
    <div className="text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
        <MailX className="w-7 h-7" />
      </span>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 text-sm text-slate-600">{message}</p>
      <Link
        to="/app/workspaces"
        className="mt-6 inline-block text-sm font-medium text-emerald-700 hover:underline"
      >
        Go to your workspaces
      </Link>
    </div>
  );
};

export default AcceptInvitation;
