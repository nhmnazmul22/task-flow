import mongoose from "mongoose";
import type {Response} from "express";
import TenantModel from "@/models/tenants.model.js";
import WorkspaceMemberModel from "@/models/workspaceMember.model.js";
import * as UserRepo from "@/repositories/user.repo.js";
import {AppError} from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import {generateToken} from "@/lib/jwtToken.js";
import {saveCookie} from "@/utils/cookies.js";
import type {TokenPayloadType} from "@/types/auth.js";

export type Organization = {
    _id: string;
    name: string;
};

export const getOrganizations = async (userId: string): Promise<Organization[]> => {
    const memberships = await WorkspaceMemberModel.collection
        .find({userId: new mongoose.Types.ObjectId(userId), isActive: true})
        .project({tenant: 1})
        .toArray();

    const tenantIds = new Set<string>(
        memberships.map((membership) => membership.tenant.toString()),
    );

    const ownedTenants = await TenantModel.find({ownerId: userId})
        .select("name")
        .exec();

    for (const tenant of ownedTenants) {
        tenantIds.add(tenant._id.toString());
    }

    const tenants = await TenantModel.find({_id: {$in: [...tenantIds]}})
        .select("name")
        .sort({createdAt: 1})
        .exec();

    return tenants.map((tenant) => ({
        _id: tenant._id.toString(),
        name: tenant.name,
    }));
};

export const switchOrganization = async (
    res: Response,
    authInfo: TokenPayloadType,
    tenantId: string,
) => {
    const organizations = await getOrganizations(authInfo.userId);

    if (!organizations.some((organization) => organization._id === tenantId)) {
        throw new AppError(
            ResponseStatus.FORBIDDEN,
            "You do not belong to this organization",
        );
    }

    await UserRepo.updateOne({_id: authInfo.userId}, {tenantId});

    saveCookie(
        res,
        "authToken",
        generateToken({
            userId: authInfo.userId,
            email: authInfo.email,
            role: authInfo.role,
            tenantId,
        }),
    );

    return {tenantId};
};
