import { Link } from "react-router";
import Button from "@/components/ui/Button.tsx";
import Input from "@/components/ui/Input.tsx";
import { useLoginForm } from "@/pages/Auth/useAuthForms";

const Login = () => {
  const { form, errors, loading, setField, handleSubmit } = useLoginForm();

  return (
    <div className="animate-rise">
      <div className="mb-8">
        <p className="text-[13px] font-medium text-pine">Welcome back</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
          Sign in to TaskFlow
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Pick up where you left off.
        </p>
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

        <div className="mb-6 flex justify-end">
          <Link
            to="/forgot-password"
            className="text-[13px] font-medium text-pine transition-colors hover:text-pine-deep"
          >
            Forgot password?
          </Link>
        </div>

        <Button variant="primary" fullWidth type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign in"}
        </Button>
      </form>

      <p className="mt-8 text-center text-[13px] text-muted">
        Don&apos;t have an account?{" "}
        <Link
          to="/signup"
          className="font-semibold text-pine transition-colors hover:text-pine-deep"
        >
          Create one free
        </Link>
      </p>
    </div>
  );
};

export default Login;
