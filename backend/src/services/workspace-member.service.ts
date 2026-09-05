import * as WorkspaceRepo from "@/repositories/workspace.repo.js";
import * as WorkspaceMemberRepo from "@/repositories/workspace-member.repo.js";
import {AppError} from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import type {Request} from "express";
import type {updateWorkspaceMemberPayloadType} from "@/validations/workspace-member.validation.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";

const findWorkspaceOrThrow = async (workspaceId?: string) => {
    if (!workspaceId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Workspace id not found.");
    }

    const workspace = await WorkspaceRepo.findWorkspaceByQuery({_id: workspaceId});

    if (!workspace) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Workspace not found");
    }

    return workspace;
};

const findMemberInWorkspaceOrThrow = async (
    workspaceId: string,
    memberId?: string,
) => {
    if (!memberId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Workspace member id not found.");
    }

    const member = await WorkspaceMemberRepo.findWorkspaceMemberByQuery({
        _id: memberId,
        workspaceId,
    });

    if (!member) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Workspace member not found");
    }

    return member;
};

export const getAllWorkspaceMembers = async (req: Request) => {
    const workspace = await findWorkspaceOrThrow(req.params.id as string);

    return await WorkspaceMemberRepo.findAllWorkspaceMembersByQuery({
        workspaceId: workspace._id.toString(),
    });
};

export const getWorkspaceMember = async (req: Request) => {
    const workspace = await findWorkspaceOrThrow(req.params.id as string);

    return await findMemberInWorkspaceOrThrow(
        workspace._id.toString(),
        req.params.memberId as string,
    );
};

export const addWorkspaceMember = async (req: Request) => {
    const payload = req.body;

    const workspace = await findWorkspaceOrThrow(payload.workspaceId);
    const workspaceId = workspace._id.toString();

    const existingMember = await WorkspaceMemberRepo.findWorkspaceMemberByQuery({
        workspaceId,
        userId: payload.userId,
    });

    if (existingMember) {
        throw new AppError(
            ResponseStatus.CONFLICT,
            "User is already a member of this workspace",
        );
    }

    const member = await WorkspaceMemberRepo.createWorkspaceMember({
        tenantId: req.authInfo?.tenantId as string,
        workspaceId,
        userId: payload.userId,
        role: payload.role ?? WorkspaceMemberRoleEnum.MEMBER,
    });

    if (!member) {
        throw new AppError(
            ResponseStatus.INTERNAL_SERVER_ERROR,
            "Workspace member create failed",
        );
    }

    return member;
};

export const updateWorkspaceMember = async (req: Request) => {
    const payload: updateWorkspaceMemberPayloadType = req.body;

    const workspace = await findWorkspaceOrThrow(req.params.id as string);

    const member = await findMemberInWorkspaceOrThrow(
        workspace._id.toString(),
        req.params.memberId as string,
    );

    const updatedMember = await WorkspaceMemberRepo.updateWorkspaceMember(
        member._id.toString(),
        payload,
    );

    if (!updatedMember) {
        throw new AppError(
            ResponseStatus.INTERNAL_SERVER_ERROR,
            "Workspace member update failed",
        );
    }

    return updatedMember;
};

export const removeWorkspaceMember = async (req: Request) => {
    const workspace = await findWorkspaceOrThrow(req.params.id as string);

    const member = await findMemberInWorkspaceOrThrow(
        workspace._id.toString(),
        req.params.memberId as string,
    );

    return await WorkspaceMemberRepo.deleteWorkspaceMember(member._id.toString());
};
