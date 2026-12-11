import { useNavigate } from "react-router";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { useAuth } from "@/hooks/useAuth";
import { assetUrl } from "@/lib/assets";
import { useChangePasswordForm } from "@/pages/Auth/useAuthForms";

const Settings = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { form, errors, loading, setField, handleSubmit } =
    useChangePasswordForm();

  const avatar = assetUrl(user?.avatarUrl);
  const initial = user?.fullName?.trim().charAt(0).toUpperCase() ?? "?";

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your profile and security.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">Profile</h2>
        <div className="mt-4 flex items-center gap-4">
          {avatar ? (
            <img
              src={avatar}
              alt={user?.fullName ?? "Profile"}
              className="w-14 h-14 rounded-full object-cover"
            />
          ) : (
            <span className="w-14 h-14 rounded-full bg-slate-200 flex items-center justify-center text-lg font-semibold text-slate-600">
              {initial}
            </span>
          )}
          <div>
            <p className="font-medium text-slate-900">{user?.fullName}</p>
            <p className="text-sm text-slate-500">{user?.email}</p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">
          Change password
        </h2>
        <form
          onSubmit={handleSubmit}
          className="mt-4 max-w-md space-y-1"
          noValidate
        >
          <Input
            id="oldPassword"
            label="Current password"
            type="password"
            autoComplete="current-password"
            value={form.oldPassword}
            onChange={(e) => setField("oldPassword", e.target.value)}
            error={errors.oldPassword}
            required
          />
          <Input
            id="newPassword"
            label="New password"
            type="password"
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
            autoComplete="new-password"
            value={form.confirmNewPassword}
            onChange={(e) => setField("confirmNewPassword", e.target.value)}
            error={errors.confirmNewPassword}
            required
          />
          <Button type="submit" variant="primary" disabled={loading}>
            {loading ? "Updating..." : "Update password"}
          </Button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">Session</h2>
        <p className="mt-1 text-sm text-slate-500">
          Sign out of this browser.
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-4"
          onClick={handleLogout}
        >
          Sign out
        </Button>
      </section>
    </div>
  );
};

export default Settings;
