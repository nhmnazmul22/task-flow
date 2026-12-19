import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import Button from "@/components/ui/Button";
import { authService } from "@/services/auth.service";

type VerifyState = "loading" | "success" | "error";

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [state, setState] = useState<VerifyState>(token ? "loading" : "error");
  const [message, setMessage] = useState(
    token
      ? "Verifying your email..."
      : "This verification link is missing a token.",
  );
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) {
      return;
    }
    started.current = true;

    authService
      .verifyEmail(token)
      .then((response) => {
        setState("success");
        setMessage(response.message);
      })
      .catch((error: unknown) => {
        setState("error");
        setMessage(
          error instanceof Error ? error.message : "Verification failed",
        );
      });
  }, [token]);

  return (
    <div className="animate-rise">
      <div className="mb-8">
        <p className="text-[13px] font-medium text-pine">Account verification</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
          Email verification
        </h1>
        <p
          className={`mt-2 text-sm leading-relaxed ${
            state === "error" ? "text-danger" : "text-muted"
          }`}
        >
          {message}
        </p>
      </div>

      {state === "success" && (
        <Link to="/login">
          <Button fullWidth variant="primary" type="button">
            Continue to sign in
          </Button>
        </Link>
      )}

      {state === "loading" && (
        <div className="rounded-lg border border-line bg-canvas px-4 py-3 text-[13px] text-muted">
          Checking your verification link...
        </div>
      )}

      {state === "error" && (
        <div className="space-y-4">
          <div className="rounded-lg border border-danger/15 bg-danger-tint p-4 text-[13px] leading-relaxed text-danger">
            We could not verify this link. Sign in and request a new one from
            your account.
          </div>
          <Link
            to="/login"
            className="block text-center text-[13px] font-semibold text-pine transition-colors hover:text-pine-deep"
          >
            Back to sign in
          </Link>
        </div>
      )}
    </div>
  );
};

export default VerifyEmail;
