export type UserRole = "admin" | "user";

export type User = {
  _id: string;
  fullName: string;
  email: string;
  role: UserRole;
  tenantId?: string;
  avatarUrl?: string;
  isVerified: boolean;
  verifiedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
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
