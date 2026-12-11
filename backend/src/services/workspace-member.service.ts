import * as WorkspaceRepo from "@/repositories/workspace.repo.js";
import * as WorkspaceMemberRepo from "@/repositories/workspace-member.repo.js";
import {AppError} from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import type {Request} from "express";
import type {updateWorkspaceMemberPayloadType, updateMemberProfilePayloadType, disableMemberPayloadType} from "@/validations/workspace-member.validation.js";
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

const checkProfileUpdatePermission = (req: Request, targetMemberId: string) => {
    const requester = req.workspaceMember;
    if (!requester) {
        throw new AppError(ResponseStatus.FORBIDDEN, "Workspace member info not found");
    }
    
    const isOwnerOrAdmin = [WorkspaceMemberRoleEnum.OWNER, WorkspaceMemberRoleEnum.ADMIN].includes(requester.role);
    const isSelf = requester.userId.toString() === targetMemberId.toString();
    
    if (!isOwnerOrAdmin && !isSelf) {
        throw new AppError(ResponseStatus.FORBIDDEN, "You can only update your own profile");
    }
};

const checkOwnerAdminPermission = (req: Request) => {
    const requester = req.workspaceMember;
    if (!requester) {
        throw new AppError(ResponseStatus.FORBIDDEN, "Workspace member info not found");
    }
    
    if (![WorkspaceMemberRoleEnum.OWNER, WorkspaceMemberRoleEnum.ADMIN].includes(requester.role)) {
        throw new AppError(ResponseStatus.FORBIDDEN, "Only workspace owner or admin can perform this action");
    }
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
        tenant: req.authInfo?.tenantId as string,
        workspaceId,
        userId: payload.userId,
        role: payload.role ?? WorkspaceMemberRoleEnum.MEMBER,
        isActive: true,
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

export const updateMemberProfile = async (req: Request) => {
    const payload: updateMemberProfilePayloadType = req.body;
    const workspaceId = req.params.id as string;
    const targetMemberId = req.params.memberId as string;

    const workspace = await findWorkspaceOrThrow(workspaceId);

    const member = await findMemberInWorkspaceOrThrow(
        workspace._id.toString(),
        targetMemberId,
    );

    checkProfileUpdatePermission(req, member.userId.toString());

    const updatedMember = await WorkspaceMemberRepo.updateMemberProfile(
        member._id.toString(),
        payload,
    );

    if (!updatedMember) {
        throw new AppError(
            ResponseStatus.INTERNAL_SERVER_ERROR,
            "Member profile update failed",
        );
    }

    return updatedMember;
};

export const disableWorkspaceMember = async (req: Request) => {
    const workspaceId = req.params.id as string;
    const targetMemberId = req.params.memberId as string;
    const payload: disableMemberPayloadType = req.body;

    const workspace = await findWorkspaceOrThrow(workspaceId);

    const member = await findMemberInWorkspaceOrThrow(
        workspace._id.toString(),
        targetMemberId,
    );

    checkOwnerAdminPermission(req);

    const requester = req.workspaceMember!;
    
    // Prevent owner from disabling themselves
    if (member.userId.toString() === requester.userId.toString()) {
        throw new AppError(ResponseStatus.FORBIDDEN, "Owner cannot disable themselves");
    }
    
    // Prevent disabling another owner
    if (member.role === WorkspaceMemberRoleEnum.OWNER) {
        throw new AppError(ResponseStatus.FORBIDDEN, "Cannot disable workspace owner");
    }

    const updatedMember = await WorkspaceMemberRepo.disableWorkspaceMember(
        member._id.toString(),
        requester.userId,
        payload.reason,
    );

    if (!updatedMember) {
        throw new AppError(
            ResponseStatus.INTERNAL_SERVER_ERROR,
            "Member disable failed",
        );
    }

    return updatedMember;
};

export const enableWorkspaceMember = async (req: Request) => {
    const workspaceId = req.params.id as string;
    const targetMemberId = req.params.memberId as string;

    const workspace = await findWorkspaceOrThrow(workspaceId);

    const member = await findMemberInWorkspaceOrThrow(
        workspace._id.toString(),
        targetMemberId,
    );

    checkOwnerAdminPermission(req);

    if (member.isActive) {
        throw new AppError(ResponseStatus.BAD_REQUEST, "Member is already active");
    }

    const updatedMember = await WorkspaceMemberRepo.enableWorkspaceMember(
        member._id.toString(),
    );

    if (!updatedMember) {
        throw new AppError(
            ResponseStatus.INTERNAL_SERVER_ERROR,
            "Member enable failed",
        );
    }

    return updatedMember;
};

export const hardDeleteWorkspaceMember = async (req: Request) => {
    const workspaceId = req.params.id as string;
    const targetMemberId = req.params.memberId as string;

    const workspace = await findWorkspaceOrThrow(workspaceId);

    const member = await findMemberInWorkspaceOrThrow(
        workspace._id.toString(),
        targetMemberId,
    );

    checkOwnerAdminPermission(req);

    const requester = req.workspaceMember!;
    
    // Prevent owner from deleting themselves
    if (member.userId.toString() === requester.userId.toString()) {
        throw new AppError(ResponseStatus.FORBIDDEN, "Owner cannot delete themselves");
    }
    
    // Prevent deleting another owner
    if (member.role === WorkspaceMemberRoleEnum.OWNER) {
        throw new AppError(ResponseStatus.FORBIDDEN, "Cannot delete workspace owner");
    }

    return await WorkspaceMemberRepo.deleteWorkspaceMember(member._id.toString());
};

export const removeWorkspaceMember = async (req: Request) => {
    const workspace = await findWorkspaceOrThrow(req.params.id as string);

    const member = await findMemberInWorkspaceOrThrow(
        workspace._id.toString(),
        req.params.memberId as string,
    );

    return await WorkspaceMemberRepo.deleteWorkspaceMember(member._id.toString());
};
