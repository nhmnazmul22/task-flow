import { apiRequest } from "@/lib/apiClient";
import type { ApiResponse } from "@/types/api";
import type {
  ChangePasswordPayload,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
  Organization,
  UpdateProfilePayload,
  User,
} from "@/types/auth";

type MessageData = {
  success?: boolean;
  emailId?: string;
};

export const authService = {
  register(payload: RegisterPayload) {
    const formData = new FormData();
    formData.append("fullName", payload.fullName);
    formData.append("email", payload.email);
    formData.append("password", payload.password);
    if (payload.avatar) {
      formData.append("avatar", payload.avatar);
    }

    return apiRequest<ApiResponse<{ user: User; tenant: unknown }>>(
      "/auth/register",
      {
        method: "POST",
        body: formData,
      },
    );
  },

  login(payload: LoginPayload) {
    return apiRequest<ApiResponse<{ token: string }>>("/auth/login", {
      method: "POST",
      body: payload,
    });
  },

  logout() {
    return apiRequest<ApiResponse<null>>("/auth/logout", {
      method: "POST",
    });
  },

  me() {
    return apiRequest<ApiResponse<User>>("/auth/me");
  },

  organizations() {
    return apiRequest<ApiResponse<Organization[]>>("/auth/organizations");
  },

  switchOrganization(tenantId: string) {
    return apiRequest<ApiResponse<{ tenantId: string }>>(
      "/auth/switch-organization",
      {
        method: "POST",
        body: { tenantId },
      },
    );
  },

  updateProfile(payload: UpdateProfilePayload) {
    const formData = new FormData();
    formData.append("fullName", payload.fullName);
    if (payload.avatar) {
      formData.append("avatar", payload.avatar);
    }

    return apiRequest<ApiResponse<User>>("/auth/profile", {
      method: "PUT",
      body: formData,
    });
  },

  sendVerificationEmail(payload: { email: string; name?: string }) {
    return apiRequest<ApiResponse<MessageData>>("/auth/send-verification-email", {
      method: "POST",
      body: payload,
    });
  },

  verifyEmail(token: string) {
    return apiRequest<ApiResponse<MessageData>>(
      `/auth/verify-email?token=${encodeURIComponent(token)}`,
      {
        method: "POST",
      },
    );
  },

  sendPasswordResetMail(email?: string) {
    return apiRequest<ApiResponse<MessageData>>("/auth/password-reset-mail", {
      method: "POST",
      body: email ? { email } : {},
    });
  },

  resetPassword(token: string, payload: ResetPasswordPayload) {
    return apiRequest<ApiResponse<MessageData>>(
      `/auth/reset-password?token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        body: payload,
      },
    );
  },

  changePassword(payload: ChangePasswordPayload) {
    return apiRequest<ApiResponse<null>>("/auth/change-password", {
      method: "POST",
      body: payload,
    });
  },
};
