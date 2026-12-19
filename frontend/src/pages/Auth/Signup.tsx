import { Link } from "react-router";
import { Camera } from "lucide-react";
import Button from "@/components/ui/Button.tsx";
import Input from "@/components/ui/Input.tsx";
import { useSignupForm } from "@/pages/Auth/useAuthForms";

const Signup = () => {
  const {
    form,
    avatarPreview,
    errors,
    loading,
    registered,
    resending,
    fileInputRef,
    setField,
    handleAvatarChange,
    removeAvatar,
    resendVerification,
    handleSubmit,
  } = useSignupForm();

  if (registered) {
    return (
      <div className="animate-rise">
        <div className="mb-8">
          <p className="text-[13px] font-medium text-pine">One last step</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
            Check your email
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            We sent a verification link to{" "}
            <span className="font-medium text-ink">{form.email}</span>.
          </p>
        </div>

        <div className="mb-6 rounded-lg border border-line bg-canvas p-4 text-[13px] leading-relaxed text-ink-soft">
          Open the link in the email to verify your account, then sign in.
        </div>

        <Button
          variant="secondary"
          fullWidth
          type="button"
          onClick={resendVerification}
          disabled={resending}
        >
          {resending ? "Sending..." : "Resend verification email"}
        </Button>

        <p className="mt-8 text-center text-[13px] text-muted">
          Already verified?{" "}
          <Link
            to="/login"
            className="font-semibold text-pine transition-colors hover:text-pine-deep"
          >
            Sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="animate-rise">
      <div className="mb-8">
        <p className="text-[13px] font-medium text-pine">Get started</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">
          Create your account
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Set up your space and bring the team in.
        </p>
      </div>

      <div className="mb-6 flex items-center gap-4">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleAvatarChange}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="group relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-line bg-canvas transition-colors hover:border-pine/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine/25"
        >
          {avatarPreview ? (
            <>
              <img
                src={avatarPreview}
                alt="Avatar preview"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-ink/40 opacity-0 transition-opacity group-hover:opacity-100">
                <Camera className="h-4 w-4 text-white" />
              </div>
            </>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted transition-colors group-hover:text-pine">
              <Camera className="h-5 w-5" />
            </div>
          )}
        </button>
        <div>
          <p className="text-[13px] font-medium text-ink">Profile photo</p>
          <p className="mt-0.5 text-xs text-muted">
            Optional. You can add it later.
          </p>
          {avatarPreview && (
            <button
              type="button"
              onClick={removeAvatar}
              className="mt-1 text-xs font-medium text-muted transition-colors hover:text-danger"
            >
              Remove photo
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-1" noValidate>
        <Input
          id="fullName"
          label="Full name"
          type="text"
          placeholder="Alex Johnson"
          autoComplete="name"
          value={form.fullName}
          onChange={(e) => setField("fullName", e.target.value)}
          error={errors.fullName}
          required
        />
        <Input
          id="email"
          label="Work email"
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
          placeholder="At least 8 characters"
          autoComplete="new-password"
          value={form.password}
          onChange={(e) => setField("password", e.target.value)}
          error={errors.password}
          required
        />

        <label className="mb-6 mt-2 flex items-start gap-2.5 text-[13px] leading-snug text-muted">
          <input
            type="checkbox"
            id="terms"
            className="mt-0.5 h-4 w-4 rounded border-line text-pine focus:ring-pine/25"
            required
          />
          <span>
            I agree to the{" "}
            <a href="#" className="font-medium text-pine hover:underline">
              Terms of Service
            </a>{" "}
            and{" "}
            <a href="#" className="font-medium text-pine hover:underline">
              Privacy Policy
            </a>
          </span>
        </label>

        <Button variant="primary" fullWidth type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <p className="mt-8 text-center text-[13px] text-muted">
        Already have an account?{" "}
        <Link
          to="/login"
          className="font-semibold text-pine transition-colors hover:text-pine-deep"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default Signup;
