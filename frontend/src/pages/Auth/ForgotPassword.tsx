import { Link } from "react-router";
import Button from "@/components/ui/Button.tsx";
import Input from "@/components/ui/Input.tsx";
import { useForgotPasswordForm } from "@/pages/Auth/useAuthForms";

const ForgotPassword = () => {
  const { email, error, loading, sent, setEmail, setError, handleSubmit } =
    useForgotPasswordForm();

  return (
    <div className="animate-rise">
      <div className="mb-8">
        <p className="text-[13px] font-medium text-pine">Account recovery</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
          Reset your password
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Enter your email and we will send you a reset link.
        </p>
      </div>

      {sent ? (
        <div className="space-y-6">
          <div className="rounded-lg border border-line bg-canvas p-4 text-[13px] leading-relaxed text-ink-soft">
            If an account exists for{" "}
            <span className="font-medium text-ink">{email}</span>, a reset link
            is on its way.
          </div>
          <Link
            to="/login"
            className="block text-center text-[13px] font-semibold text-pine transition-colors hover:text-pine-deep"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-1" noValidate>
          <Input
            id="email"
            label="Email"
            type="email"
            placeholder="you@company.com"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            error={error}
            required
          />

          <Button variant="primary" fullWidth type="submit" disabled={loading}>
            {loading ? "Sending..." : "Send reset link"}
          </Button>

          <p className="mt-6 text-center text-[13px] text-muted">
            Remembered it?{" "}
            <Link
              to="/login"
              className="font-semibold text-pine transition-colors hover:text-pine-deep"
            >
              Sign in
            </Link>
          </p>
        </form>
      )}
    </div>
  );
};

export default ForgotPassword;
