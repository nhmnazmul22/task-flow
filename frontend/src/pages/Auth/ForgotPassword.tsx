import { Link } from "react-router";
import Button from "@/components/ui/Button.tsx";
import Input from "@/components/ui/Input.tsx";
import { useForgotPasswordForm } from "@/pages/Auth/useAuthForms";

const ForgotPassword = () => {
  const { email, error, loading, sent, setEmail, setError, handleSubmit } =
    useForgotPasswordForm();

  return (
    <div className="auth-slide-up">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-1">
          Forgot password?
        </h2>
        <p className="text-gray-500 text-sm">
          Enter your email and we will send you a reset link.
        </p>
      </div>

      {sent ? (
        <div className="space-y-6">
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
            If an account exists for{" "}
            <span className="font-medium">{email}</span>, a reset link is on its
            way.
          </div>
          <Link
            to="/login"
            className="block text-center text-sm text-emerald-600 hover:text-emerald-500 font-semibold transition-colors"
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

          <p className="mt-6 text-center text-sm text-gray-500">
            Remembered it?{" "}
            <Link
              to="/login"
              className="text-emerald-600 hover:text-emerald-500 font-semibold transition-colors"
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
