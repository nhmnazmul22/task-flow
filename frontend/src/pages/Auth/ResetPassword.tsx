import { Link, useSearchParams } from "react-router";
import Button from "@/components/ui/Button.tsx";
import Input from "@/components/ui/Input.tsx";
import { useResetPasswordForm } from "@/pages/Auth/useAuthForms";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const { form, errors, loading, setField, handleSubmit } =
    useResetPasswordForm(token);

  return (
    <div className="animate-rise">
      <div className="mb-8">
        <p className="text-[13px] font-medium text-pine">Account recovery</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
          Set a new password
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Choose a new password for your TaskFlow account.
        </p>
      </div>

      {!token && (
        <div className="mb-6 rounded-lg border border-danger/15 bg-danger-tint p-4 text-[13px] leading-relaxed text-danger">
          This reset link is missing a token. Request a new link.
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-1" noValidate>
        <Input
          id="newPassword"
          label="New password"
          type="password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          value={form.newPassword}
          onChange={(e) => setField("newPassword", e.target.value)}
          error={errors.newPassword}
          required
        />
        <Input
          id="confirmNewPassword"
          label="Confirm new password"
          type="password"
          placeholder="Repeat your new password"
          autoComplete="new-password"
          value={form.confirmNewPassword}
          onChange={(e) => setField("confirmNewPassword", e.target.value)}
          error={errors.confirmNewPassword}
          required
        />

        <Button
          variant="primary"
          fullWidth
          type="submit"
          disabled={loading || !token}
        >
          {loading ? "Updating..." : "Update password"}
        </Button>
      </form>

      <p className="mt-8 text-center text-[13px] text-muted">
        Need a new link?{" "}
        <Link
          to="/forgot-password"
          className="font-semibold text-pine transition-colors hover:text-pine-deep"
        >
          Request another
        </Link>
      </p>
    </div>
  );
};

export default ResetPassword;
