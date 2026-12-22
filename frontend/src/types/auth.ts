export type UserRole = "admin" | "user";

export type Organization = {
  _id: string;
  name: string;
};

export type User = {
  _id: string;
  fullName: string;
  email: string;
  role: UserRole;
  tenantId?: string | Organization;
  avatarUrl?: string;
  isVerified: boolean;
  verifiedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export const getUserTenantId = (
  tenantId?: string | Organization,
): string | null => {
  if (!tenantId) {
    return null;
  }
  if (typeof tenantId === "string") {
    return tenantId;
  }
  return tenantId._id;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type RegisterPayload = {
  fullName: string;
  email: string;
  password: string;
  avatar?: File | null;
};

export type UpdateProfilePayload = {
  fullName: string;
  avatar?: File | null;
};

export type ChangePasswordPayload = {
  oldPassword: string;
  newPassword: string;
  confirmNewPassword: string;
};

export type ResetPasswordPayload = {
  newPassword: string;
  confirmNewPassword: string;
};
