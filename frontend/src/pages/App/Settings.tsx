import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { LogOut, ShieldCheck } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import { assetUrl } from "@/lib/assets";
import { profileSchema } from "@/lib/authValidation";
import { toFieldErrors } from "@/lib/validation";
import { useChangePasswordForm } from "@/pages/Auth/useAuthForms";
import { authService } from "@/services/auth.service";

const Settings = () => {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const { form, errors, loading, setField, handleSubmit } =
    useChangePasswordForm();

  const [profileName, setProfileName] = useState(user?.fullName ?? "");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [profileError, setProfileError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const avatar = avatarPreview ?? assetUrl(user?.avatarUrl);
  const initial = user?.fullName?.trim().charAt(0).toUpperCase() ?? "?";

  const handleAvatarChange = (file: File | null) => {
    const validTypes = ["image/png", "image/jpeg"];
    if (file && !validTypes.includes(file.type)) {
      setProfileError("Only PNG and JPEG images are allowed");
      return;
    }
    if (file && file.size > 10 * 1024 * 1024) {
      setProfileError("Maximum avatar size is 10 MB");
      return;
    }

    setProfileError("");
    setAvatarFile(file);
    setAvatarPreview(file ? URL.createObjectURL(file) : null);
  };

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = profileSchema.safeParse({ fullName: profileName });
    if (!result.success) {
      setProfileError(toFieldErrors(result.error).fullName ?? "");
      return;
    }

    setSavingProfile(true);
    try {
      const response = await authService.updateProfile({
        fullName: result.data.fullName,
        avatar: avatarFile,
      });
      if (!response.success) {
        toast.error(response.message);
        return;
      }

      await refreshUser();
      setProfileName(result.data.fullName);
      setAvatarFile(null);
      setAvatarPreview(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      toast.success("Profile updated");
    } catch (saveError) {
      toast.error(
        saveError instanceof Error ? saveError.message : "Profile could not be updated",
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Settings"
        description="Your profile, password, and the current browser session."
      />

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-sm font-semibold text-ink">Profile</h2>
            </div>
            <div className="px-5 py-5">
              <div className="flex items-center gap-4">
                {avatar ? (
                  <img
                    src={avatar}
                    alt={user?.fullName ?? "Profile"}
                    className="h-14 w-14 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-pine-tint text-lg font-semibold text-pine">
                    {initial}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-[15px] font-medium text-ink">
                    {user?.fullName}
                  </p>
                  <p className="truncate text-[13px] text-muted">
                    {user?.email}
                  </p>
                </div>
              </div>

              <dl className="mt-5 space-y-3 border-t border-line pt-4 text-[13px]">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted">Account role</dt>
                  <dd className="font-medium capitalize text-ink">
                    {user?.role}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted">Email status</dt>
                  <dd>
                    <Badge
                      variant={user?.isVerified ? "success" : "warning"}
                      dot
                    >
                      {user?.isVerified ? "Verified" : "Not verified"}
                    </Badge>
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="border-b border-line px-5 py-4">
              <h2 className="text-sm font-semibold text-ink">Session</h2>
            </div>
            <div className="px-5 py-5">
              <p className="flex items-center gap-2 text-[13px] font-medium text-ink">
                <ShieldCheck className="h-4 w-4 text-pine" />
                Signed in on this browser
              </p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                Signing out clears the secure session cookie for this device.
              </p>
              <Button
                type="button"
                variant="secondary"
                className="mt-4"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </Button>
            </div>
          </section>
        </div>

        <div className="space-y-6">
            <section className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">Edit profile</h2>
                <p className="mt-1 text-[13px] text-muted">
                  Update your display name or upload a new PNG or JPEG photo.
                </p>
              </div>
              <form onSubmit={handleProfileSubmit} className="px-5 py-5" noValidate>
                <div className="mb-4 flex items-center gap-4">
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={profileName || "Profile"}
                      className="h-14 w-14 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-pine-tint text-lg font-semibold text-pine">
                      {initial}
                    </span>
                  )}
                  <div>
                    <input
                      ref={fileInputRef}
                      id="avatar"
                      type="file"
                      accept="image/png,image/jpeg"
                      className="sr-only"
                      onChange={(event) =>
                        handleAvatarChange(event.target.files?.[0] ?? null)
                      }
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Choose photo
                    </Button>
                    {avatarFile && (
                      <Button
                        type="button"
                        variant="ghost"
                        className="ml-2 text-muted"
                        onClick={() => handleAvatarChange(null)}
                      >
                        Remove
                      </Button>
                    )}
                    <p className="mt-1.5 text-[12px] text-muted">
                      {avatarFile?.name ?? "PNG or JPEG, up to 10 MB"}
                    </p>
                  </div>
                </div>

                <Input
                  id="fullName"
                  label="Full name"
                  value={profileName}
                  onChange={(event) => {
                    setProfileName(event.target.value);
                    setProfileError("");
                  }}
                  error={profileError}
                  required
                />
                <div className="mt-2 flex justify-end">
                  <Button type="submit" variant="primary" disabled={savingProfile}>
                    {savingProfile ? "Saving..." : "Save profile"}
                  </Button>
                </div>
              </form>
            </section>

            <section className="overflow-hidden rounded-xl border border-line bg-surface">
              <div className="border-b border-line px-5 py-4">
                <h2 className="text-sm font-semibold text-ink">Change password</h2>
              <p className="mt-1 text-[13px] text-muted">
                Use at least 8 characters. You stay signed in after the change.
              </p>
            </div>
            <form onSubmit={handleSubmit} className="px-5 py-5" noValidate>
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
              <div className="mt-2 flex justify-end">
                <Button type="submit" variant="primary" disabled={loading}>
                  {loading ? "Updating..." : "Update password"}
                </Button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Settings;
