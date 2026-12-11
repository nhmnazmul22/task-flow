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
    <div className="auth-slide-up">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-1">
          Set a new password
        </h2>
        <p className="text-gray-500 text-sm">
          Choose a new password for your TaskFlow account.
        </p>
      </div>

      {!token && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600 mb-6">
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

      <p className="mt-8 text-center text-sm text-gray-500">
        Need a new link?{" "}
        <Link
          to="/forgot-password"
          className="text-emerald-600 hover:text-emerald-500 font-semibold transition-colors"
        >
          Request another
        </Link>
      </p>
    </div>
  );
};

export default ResetPassword;
