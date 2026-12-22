import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { useNavigate } from "react-router";
import { toast } from "@/components/ui/Toast";
import { useAuth } from "@/hooks/useAuth";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/authValidation";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";
import { getPendingInvitationToken } from "@/lib/pendingInvitation";
import { authService } from "@/services/auth.service";
import { ApiError } from "@/types/api";

const getErrorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Something went wrong";

const toServerFieldErrors = (error: unknown): FieldErrors => {
  if (!(error instanceof ApiError) || !error.errors) {
    return {};
  }

  const result: FieldErrors = {};
  for (const [field, messages] of Object.entries(error.errors)) {
    if (messages && messages.length > 0) {
      result[field] = messages[0];
    }
  }

  return result;
};

type LoginFields = {
  email: string;
  password: string;
};

export const useLoginForm = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState<LoginFields>({ email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);

  const setField = (field: keyof LoginFields, value: string) => {
    setNeedsVerification(false);
    setVerificationSent(false);
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = loginSchema.safeParse(form);
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    setLoading(true);
    setNeedsVerification(false);
    setVerificationSent(false);
    try {
      const user = await login(result.data);
      toast.success(user ? `Welcome back, ${user.fullName}` : "Welcome back");

      const pendingInvitation = getPendingInvitationToken();
      if (pendingInvitation) {
        navigate(
          `/invitations/accept?token=${encodeURIComponent(pendingInvitation)}`,
          { replace: true },
        );
        return;
      }

      navigate("/app", { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.status === 403) {
        setNeedsVerification(true);
      } else {
        setErrors(toServerFieldErrors(error));
      }
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  const resendVerification = async () => {
    setResendingVerification(true);
    try {
      const response = await authService.sendVerificationEmail({
        email: form.email,
      });
      if (!response.success) {
        toast.error(response.message);
        return;
      }

      setVerificationSent(true);
      toast.success("Verification email sent");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setResendingVerification(false);
    }
  };

  return {
    form,
    errors,
    loading,
    needsVerification,
    verificationSent,
    resendingVerification,
    setField,
    handleSubmit,
    resendVerification,
  };
};

type SignupFields = {
  fullName: string;
  email: string;
  password: string;
};

export const useSignupForm = () => {
  const { register } = useAuth();
  const [form, setForm] = useState<SignupFields>({
    fullName: "",
    email: "",
    password: "",
  });
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [registered, setRegistered] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const setField = (field: keyof SignupFields, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setAvatar(file);
    setAvatarPreview(file ? URL.createObjectURL(file) : null);
  };

  const removeAvatar = () => {
    setAvatar(null);
    setAvatarPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const resendVerification = async () => {
    setResending(true);
    try {
      await authService.sendVerificationEmail({
        email: form.email,
        name: form.fullName,
      });
      toast.success("Verification email sent");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = signupSchema.safeParse(form);
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    setLoading(true);
    try {
      await register({ ...result.data, avatar });
      setRegistered(true);
      toast.success("Account created", {
        description: "Check your inbox to verify your email.",
      });

      try {
        await authService.sendVerificationEmail({
          email: result.data.email,
          name: result.data.fullName,
        });
      } catch {
        // Registration succeeded; the user can resend the verification mail.
      }
    } catch (error) {
      setErrors(toServerFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return {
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
  };
};

export const useForgotPasswordForm = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = forgotPasswordSchema.safeParse({ email });
    if (!result.success) {
      setError(toFieldErrors(result.error).email ?? "");
      return;
    }

    setLoading(true);
    try {
      await authService.sendPasswordResetMail(result.data.email);
      setSent(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return { email, error, loading, sent, setEmail, setError, handleSubmit };
};

export const useResetPasswordForm = (token: string) => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    newPassword: "",
    confirmNewPassword: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);

  const setField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!token) {
      toast.error("Reset link is missing a token");
      return;
    }

    const result = resetPasswordSchema.safeParse(form);
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    setLoading(true);
    try {
      await authService.resetPassword(token, result.data);
      toast.success("Password updated", {
        description: "Sign in with your new password.",
      });
      navigate("/login", { replace: true });
    } catch (error) {
      setErrors(toServerFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return { form, errors, loading, setField, handleSubmit };
};

export const useChangePasswordForm = () => {
  const [form, setForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);

  const setField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const result = changePasswordSchema.safeParse(form);
    if (!result.success) {
      setErrors(toFieldErrors(result.error));
      return;
    }

    setLoading(true);
    try {
      await authService.changePassword(result.data);
      setForm({
        oldPassword: "",
        newPassword: "",
        confirmNewPassword: "",
      });
      toast.success("Password changed");
    } catch (error) {
      setErrors(toServerFieldErrors(error));
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return { form, errors, loading, setField, handleSubmit };
};
