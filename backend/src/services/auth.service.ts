import bcrypt from "bcryptjs";
import type {
  loginDataType,
  passwordChangePayloadType,
  passwordResetPayloadType,
  registerDataType,
  sendVerifyEmailType,
  updateProfileDataType,
} from "@/validations/auth.validation.js";
import type {UserType} from "@/types/users.js";
import * as UserRepository from "@/repositories/user.repo.js";
import {AppError} from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import {removeFiles} from "@/utils/upload.js";
import {generateToken} from "@/lib/jwtToken.js";
import type {Response} from "express";
import {saveCookie} from "@/utils/cookies.js";
import {sendMail} from "@/lib/mail.js";
import emailVerification from "@/templates/emails/verification.js";
import {type IToken, TokenEnum} from "@/types/auth.js";
import {UserRoleEnum} from "@/types/users.js";
import passwordReset from "@/templates/emails/resetPassword.js";
import {generateHashToken} from "@/utils/token.js";
import * as TokenRepo from "@/repositories/token.repo.js";
import mongoose from "mongoose";
import * as TenantRepo from "@/repositories/tenant.repo.js";
import {createNewTenant} from "@/services/tenant.service.js";

export const register = async (payload: registerDataType) => {
    const session = await mongoose.startSession();
    const uploadedFiles: string[] = [];

    try {
        let avatarUrl = "";
        if (
            payload.files &&
            Array.isArray(payload.files?.avatar) &&
            payload.files?.avatar?.length > 0
        ) {
            avatarUrl = payload.files?.avatar[0]?.path ?? "";
            uploadedFiles.push(avatarUrl);
        }

        const existUser = await UserRepository.findOneByQuery({
            email: payload.email,
        });

        if (existUser) {
            throw new AppError(ResponseStatus.BAD_REQUEST, "Email already register with another account");
        }

        const hashedPassword = await bcrypt.hash(payload.password, 10);
        const data: UserType = {
            fullName: payload.fullName,
            email: payload.email,
            role: UserRoleEnum.USER,
            isVerified: false,
            password: hashedPassword,
            avatarUrl,
        };

        const user = await UserRepository.createNewUser(data, session);

        if (!user) {
            throw new AppError(ResponseStatus.INTERNAL_SERVER_ERROR, "User creation failed");
        }

        // Create new Tenant from the user
        const tenant = await createNewTenant(
            {
                userId: user._id.toString(),
                userName: user.fullName,
            },
            session,
        );

        user.tenantId = tenant._id.toString();
        await user.save();

        return {
            user,
            tenant,
        };
    } catch (error) {
        if (uploadedFiles.length > 0) {
            await removeFiles(uploadedFiles);
        }
        throw error;
    }
};

const extractTenantId = (tenantId: unknown): string | null => {
    if (!tenantId) {
        return null;
    }

    if (typeof tenantId === "string") {
        return tenantId;
    }

    if (typeof tenantId === "object" && "_id" in tenantId && tenantId._id) {
        return String(tenantId._id);
    }

    return String(tenantId);
};

export const login = async (res: Response, payload: loginDataType) => {
    const user = await UserRepository.findOneByQuery({
        email: payload.email,
    });

    if (!user) {
        throw new AppError(ResponseStatus.UNAUTHORIZED, "Unauthorized");
    }

    if (user && !user.isVerified) {
        throw new AppError(
            403,
            "You account not verified. Please, verify your email address.",
        );
    }

    const isPasswordMatch = await bcrypt.compare(payload.password, user.password);

    if (!isPasswordMatch) {
        throw new AppError(ResponseStatus.UNAUTHORIZED, "Unauthorized");
    }

    let tenantId = extractTenantId(user.tenantId);

    if (!tenantId) {
        const existingTenant = await TenantRepo.findTenantByOwnerId(
            user._id.toString(),
        );
        const tenant =
            existingTenant ??
            (await createNewTenant({
                userId: user._id.toString(),
                userName: user.fullName,
            }));
        tenantId = tenant._id.toString();
        user.tenantId = tenantId;
        await user.save();
    }

    // Generate the token and return it along with user data
    const token = generateToken({
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
        tenantId,
    });

    // Set the token in the response header
    saveCookie(res, "authToken", token);

    return {
        token,
    };
};

export const getProfile = async (userId: string) => {
    const user = await UserRepository.findUserById(userId);
    if (!user) {
        throw new AppError(ResponseStatus.NOT_FOUND, "User not found");
    }

    const { password: _password, ...profile } = user.toObject();
    return profile;
};

export const updateProfile = async (
    userId: string,
    payload: updateProfileDataType,
) => {
    const newAvatar = payload.files?.avatar?.[0]?.path;
    const uploadedFiles = newAvatar ? [newAvatar] : [];

    try {
        const currentUser = await UserRepository.findUserById(userId);
        if (!currentUser) {
            throw new AppError(ResponseStatus.NOT_FOUND, "User not found");
        }

        const data: Partial<UserType> = {};
        if (payload.fullName) {
            data.fullName = payload.fullName;
        }
        if (newAvatar) {
            data.avatarUrl = newAvatar;
        }

        await UserRepository.updateOne({_id: userId}, data);

        if (newAvatar && currentUser.avatarUrl && currentUser.avatarUrl !== newAvatar) {
            await removeFiles([currentUser.avatarUrl]);
        }

        return await getProfile(userId);
    } catch (error) {
        if (uploadedFiles.length > 0) {
            await removeFiles(uploadedFiles);
        }
        throw error;
    }
};

export const sendMailForVerify = async ({
                                            name,
                                            email,
                                        }: sendVerifyEmailType) => {
    const tokenHash = generateHashToken();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await TokenRepo.createNewToken({
        email,
        tokenHash,
        expiresAt,
        type: TokenEnum.EMAIL_VERIFICATION,
    });

    const html = emailVerification(
        `${process.env.FRONTEND_DOMAIN}/verify-email?token=${TokenEnum.EMAIL_VERIFICATION}:${tokenHash}`,
        name,
    );

    const result = await sendMail(email, "Email Verification", html);

    if (result && !result.id) {
        throw new AppError(ResponseStatus.INTERNAL_SERVER_ERROR, "Verification mail send failed, try again.");
    }

    return {
        emailId: result?.id ?? "",
    };
};

export const verifyEmail = async (tokenInfo: IToken) => {
    if (!tokenInfo.email) {
        throw new AppError(ResponseStatus.BAD_REQUEST, "Invalid reset token");
    }

    const tokenRecord = await TokenRepo.findOneByQuery({
        tokenHash: tokenInfo.tokenHash,
        type: TokenEnum.EMAIL_VERIFICATION,
    });

    if (!tokenRecord) {
        throw new AppError(ResponseStatus.BAD_REQUEST, "Invalid or expired verification token");
    }

    if (tokenRecord.expiresAt < new Date()) {
        throw new AppError(ResponseStatus.BAD_REQUEST, "Verification token expired");
    }

    const user = await UserRepository.updateOne(
        {email: tokenRecord.email as string},
        {isVerified: true, verifiedAt: new Date(Date.now())},
    );

    if (!user) {
        throw new AppError(ResponseStatus.NOT_FOUND, "User not found");
    }

    return {
        success: true,
    };
};

export const changePassword = async (
    userId: string,
    payload: passwordChangePayloadType,
) => {
    const user = await UserRepository.findUserById(userId);

    if (!user) {
        throw new AppError(ResponseStatus.NOT_FOUND, "User not found");
    }

    const isPasswordCorrect = await bcrypt.compare(payload.oldPassword, user.password);
    if (!isPasswordCorrect) {
        throw new AppError(ResponseStatus.UNPROCESSABLE_ENTITY, "Old Password mismatch");
    }

    user.password = await bcrypt.hash(payload.newPassword, 10);
    await user.save();
    return null;
};

export const sendResetPasswordMail = async (email?: string) => {
    if (!email) {
        throw new AppError(ResponseStatus.UNPROCESSABLE_ENTITY, "Email is required to reset password");
    }

    const tokenHash = generateHashToken();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await TokenRepo.createNewToken({
        email,
        tokenHash,
        expiresAt,
        type: TokenEnum.PASSWORD_RESET,
    });

    const html = passwordReset(
        `${process.env.FRONTEND_DOMAIN}/reset-password?token=${TokenEnum.PASSWORD_RESET}:${tokenHash}`,
    );

    const result = await sendMail(email, "Password Reset", html);

    if (result && !result.id) {
        throw new AppError(ResponseStatus.INTERNAL_SERVER_ERROR, "Password reset mail send failed, try again.");
    }

    return {
        emailId: result?.id ?? "",
    };
};

export const resetPassword = async (
    tokenInfo: IToken,
    payload: passwordResetPayloadType,
) => {
    if (!tokenInfo.email) {
        throw new AppError(ResponseStatus.BAD_REQUEST, "Invalid reset token");
    }

    const hashedPassword = await bcrypt.hash(payload.newPassword, 10);

    const user = await UserRepository.updateOne(
        {email: tokenInfo.email as string},
        {password: hashedPassword},
    );

    if (!user) {
        throw new AppError(ResponseStatus.NOT_FOUND, "User not found");
    }

    return null;
};
