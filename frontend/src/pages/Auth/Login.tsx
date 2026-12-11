import { Link } from "react-router";
import Button from "@/components/ui/Button.tsx";
import Input from "@/components/ui/Input.tsx";
import { useLoginForm } from "@/pages/Auth/useAuthForms";

const Login = () => {
  const { form, errors, loading, setField, handleSubmit } = useLoginForm();

  return (
    <div className="auth-slide-up">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-1">Welcome back</h2>
        <p className="text-gray-500 text-sm">Sign in to continue to TaskFlow</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-1" noValidate>
        <Input
          id="email"
          label="Email"
          type="email"
          placeholder="you@company.com"
          autoComplete="email"
          value={form.email}
          onChange={(e) => setField("email", e.target.value)}
          error={errors.email}
          required
        />
        <Input
          id="password"
          label="Password"
          type="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          value={form.password}
          onChange={(e) => setField("password", e.target.value)}
          error={errors.password}
          required
        />

        <div className="flex justify-end mb-6">
          <Link
            to="/forgot-password"
            className="text-sm text-emerald-600 hover:text-emerald-500 font-medium transition-colors"
          >
            Forgot password?
          </Link>
        </div>

        <Button variant="primary" fullWidth type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-gray-500">
        Don't have an account?{" "}
        <Link
          to="/signup"
          className="text-emerald-600 hover:text-emerald-500 font-semibold transition-colors"
        >
          Create one free
        </Link>
      </p>
    </div>
  );
};

export default Login;
