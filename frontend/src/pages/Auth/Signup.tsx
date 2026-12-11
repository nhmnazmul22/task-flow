import { Link } from "react-router";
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
      <div className="auth-slide-up">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-1">
            Check your email
          </h2>
          <p className="text-gray-500 text-sm">
            We sent a verification link to{" "}
            <span className="font-medium text-gray-700">{form.email}</span>.
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 mb-6">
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

        <p className="mt-8 text-center text-sm text-gray-500">
          Already verified?{" "}
          <Link
            to="/login"
            className="text-emerald-600 hover:text-emerald-500 font-semibold transition-colors"
          >
            Sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="auth-slide-up">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-1">
          Create your account
        </h2>
        <p className="text-gray-500 text-sm">
          Start managing tasks with your team today
        </p>
      </div>

      <div className="flex flex-col items-start mb-6">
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
          className="relative group w-20 h-20 rounded-full overflow-hidden border-2 border-dashed border-gray-300 hover:border-emerald-400 transition-colors duration-200"
        >
          {avatarPreview ? (
            <>
              <img
                src={avatarPreview}
                alt="Avatar preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
                <svg
                  className="w-5 h-5 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                  />
                </svg>
              </div>
            </>
          ) : (
            <div className="w-full h-full bg-gray-100 flex flex-col items-center justify-center gap-1 group-hover:bg-gray-50 transition-colors">
              <svg
                className="w-6 h-6 text-gray-400 group-hover:text-emerald-500 transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                />
              </svg>
              <span className="text-[10px] text-gray-400 font-medium">
                Upload
              </span>
            </div>
          )}
        </button>
        {avatarPreview && (
          <button
            type="button"
            onClick={removeAvatar}
            className="mt-2 text-xs text-gray-400 hover:text-red-500 transition-colors"
          >
            Remove photo
          </button>
        )}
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

        <div className="flex items-start gap-2 mb-6 mt-2">
          <input
            type="checkbox"
            id="terms"
            className="w-4 h-4 mt-0.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
            required
          />
          <label htmlFor="terms" className="text-sm text-gray-500 leading-snug">
            I agree to the{" "}
            <a
              href="#"
              className="text-emerald-600 hover:text-emerald-500 font-medium"
            >
              Terms of Service
            </a>{" "}
            and{" "}
            <a
              href="#"
              className="text-emerald-600 hover:text-emerald-500 font-medium"
            >
              Privacy Policy
            </a>
          </label>
        </div>

        <Button variant="primary" fullWidth type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-gray-500">
        Already have an account?{" "}
        <Link
          to="/login"
          className="text-emerald-600 hover:text-emerald-500 font-semibold transition-colors"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default Signup;
