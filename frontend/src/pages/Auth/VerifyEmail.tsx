import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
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
    <div className="auth-slide-up">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-1">
          Email verification
        </h2>
        <p
          className={`text-sm ${
            state === "error" ? "text-red-500" : "text-gray-500"
          }`}
        >
          {message}
        </p>
      </div>

      {state === "success" && (
        <Link
          to="/login"
          className="inline-block w-full text-center rounded-lg bg-gradient-to-r from-emerald-400 to-emerald-600 hover:from-emerald-500 hover:to-emerald-700 text-white font-medium px-4 py-2 transition-all duration-200"
        >
          Continue to sign in
        </Link>
      )}

      {state === "error" && (
        <div className="space-y-3">
          <Link
            to="/login"
            className="inline-block w-full text-center rounded-lg border-2 border-emerald-400 text-emerald-500 hover:bg-emerald-50 font-medium px-4 py-2 transition-all duration-200"
          >
            Back to sign in
          </Link>
          <p className="text-center text-sm text-gray-500">
            Sign in and request a new verification email from your account.
          </p>
        </div>
      )}
    </div>
  );
};

export default VerifyEmail;
