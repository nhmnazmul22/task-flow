import type { Request, Response } from "express";
import * as AuthServices from "@/services/auth.service.js";
import * as OrganizationService from "@/services/organization.service.js";
import type { sendVerifyEmailType } from "@/validations/auth.validation.js";
import type { IToken, TokenPayloadType } from "@/types/auth.js";
import ResponseStatus from "@/config/status.js";

export const register = async (req: Request, res: Response) => {
  const result = await AuthServices.register({
    ...req.body,
    files: req.files,
  });

  return res.status(ResponseStatus.CREATED).json({
    success: true,
    message: "User registered successfully",
    data: result,
  });
};

export const login = async (req: Request, res: Response) => {
  const result = await AuthServices.login(res, req.body);

  return res.status(ResponseStatus.SUCCESS).json({
    success: true,
    message: "Login successful",
    data: result,
  });
};

export const logout = async (_req: Request, res: Response) => {
  res.clearCookie("authToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

  return res.status(ResponseStatus.SUCCESS).json({
    success: true,
    message: "Logout successful",
  });
};

export const profile = async (req: Request, res: Response) => {
  const user = await AuthServices.getProfile(req?.authInfo?.userId ?? "");

  return res.status(ResponseStatus.SUCCESS).json({
    success: true,
    message: "Profile retrieved successfully",
    data: user,
  });
};

export const sendVerifyEmail = async (req: Request, res: Response) => {
  const result = await AuthServices.sendMailForVerify(
    req.body as sendVerifyEmailType,
  );

  return res.status(ResponseStatus.SUCCESS).json({
    success: true,
    message: "Verification mail send successful",
    data: result,
  });
};

export const verifyEmail = async (req: Request, res: Response) => {
  const result = await AuthServices.verifyEmail(req.tokenInfo as IToken);

  return res.status(ResponseStatus.SUCCESS).json({
    success: true,
    message: "Email verification successful",
    data: result,
  });
};

export const getOrganizations = async (req: Request, res: Response) => {
  const result = await OrganizationService.getOrganizations(
    req?.authInfo?.userId ?? "",
  );

  return res.status(ResponseStatus.SUCCESS).json({
    success: true,
    message: "Organizations retrieved successfully",
    data: result,
  });
};

export const switchOrganization = async (req: Request, res: Response) => {
  const result = await OrganizationService.switchOrganization(
    res,
    req.authInfo as TokenPayloadType,
    req.body.tenantId,
  );

  return res.status(ResponseStatus.SUCCESS).json({
    success: true,
    message: "Organization switched successfully",
    data: result,
  });
};

export const updateProfile = async (req: Request, res: Response) => {
  const result = await AuthServices.updateProfile(
    req?.authInfo?.userId ?? "",
    req.body,
  );

  return res.status(ResponseStatus.SUCCESS).json({
    success: true,
    message: "Profile updated successfully",
    data: result,
  });
};

export const changePassword = async (req: Request, res: Response) => {
  const result = await AuthServices.changePassword(
    req?.authInfo?.userId ?? "",
    req.body,
  );

  return res.status(ResponseStatus.SUCCESS).json({
    success: true,
    message: "Password change successful",
    data: result,
  });
};

export const sendResetPasswordMail = async (req: Request, res: Response) => {
  const result = await AuthServices.sendResetPasswordMail(
    req.authInfo?.email ?? req.body.email,
  );

  return res.status(ResponseStatus.SUCCESS).json({
    success: true,
    message: "Password reset mail send successfully",
    data: result,
  });
};

export const resetPassword = async (req: Request, res: Response) => {
  const result = await AuthServices.resetPassword(
    req.tokenInfo as IToken,
    req.body,
  );

  return res.status(ResponseStatus.SUCCESS).json({
    success: true,
    message: "Password reset successfully",
    data: result,
  });
};
