import { AppError } from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import * as WorkspaceRepo from "@/repositories/workspace.repo.js";
import * as WorkspaceMemberRepo from "@/repositories/workspace-member.repo.js";
import { WorkspaceMemberRoleEnum } from "@/types/workspace.js";
import type { NextFunction, Request, Response } from "express";

const allowedRoles = [
  WorkspaceMemberRoleEnum.OWNER,
  WorkspaceMemberRoleEnum.ADMIN,
];

export const workspaceOwnerOrAdminMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const workspaceId = req.params.id ?? req.body?.workspaceId;

  if (!workspaceId) {
    throw new AppError(ResponseStatus.BAD_REQUEST, "Workspace id is required");
  }

  const userId = req.authInfo?.userId;

  if (!userId) {
    throw new AppError(ResponseStatus.UNAUTHORIZED, "User not authenticated");
  }

  // Check if workspace exists first
  const workspace = await WorkspaceRepo.findWorkspaceByQuery({
    _id: workspaceId,
  });

  if (!workspace) {
    throw new AppError(ResponseStatus.NOT_FOUND, "Workspace not found");
  }

  const member = await WorkspaceMemberRepo.findWorkspaceMemberByQuery({
    workspaceId,
    userId,
  });

  if (!member) {
    throw new AppError(
      ResponseStatus.FORBIDDEN,
      "User is not a member of this workspace",
    );
  }

  if (!allowedRoles.includes(member.role as WorkspaceMemberRoleEnum)) {
    throw new AppError(
      ResponseStatus.FORBIDDEN,
      "Only workspace owner or admin can perform this action",
    );
  }

  req.workspaceMember = {
    _id: member._id.toString(),
    workspaceId: member.workspaceId.toString(),
    userId: member.userId.toString(),
    role: member.role,
    tenant: member.tenant?.toString() ?? "",
  } as const;
  next();
};

const loadWorkspaceMember = async (req: Request) => {
  const workspaceId = req.params.id ?? req.body?.workspaceId;

  if (!workspaceId) {
    throw new AppError(ResponseStatus.BAD_REQUEST, "Workspace id is required");
  }

  const userId = req.authInfo?.userId;

  if (!userId) {
    throw new AppError(ResponseStatus.UNAUTHORIZED, "User not authenticated");
  }

  const workspace = await WorkspaceRepo.findWorkspaceByQuery({
    _id: workspaceId,
  });

  if (!workspace) {
    throw new AppError(ResponseStatus.NOT_FOUND, "Workspace not found");
  }

  const member = await WorkspaceMemberRepo.findWorkspaceMemberByQuery({
    workspaceId,
    userId,
  });

  if (!member) {
    throw new AppError(
      ResponseStatus.FORBIDDEN,
      "User is not a member of this workspace",
    );
  }

  req.workspaceMember = {
    _id: member._id.toString(),
    workspaceId: member.workspaceId.toString(),
    userId: member.userId.toString(),
    role: member.role,
    tenant: member.tenant?.toString() ?? "",
  } as const;

  return member;
};

export const workspaceMemberOnlyMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  await loadWorkspaceMember(req);
  next();
};

export const workspaceBoardManagerMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const member = await loadWorkspaceMember(req);

  const allowedBoardRoles = [
    WorkspaceMemberRoleEnum.OWNER,
    WorkspaceMemberRoleEnum.ADMIN,
    WorkspaceMemberRoleEnum.PROJECT_MANAGER,
    WorkspaceMemberRoleEnum.QUALITY_ASSURANCE,
  ];

  if (!allowedBoardRoles.includes(member.role)) {
    throw new AppError(
      ResponseStatus.FORBIDDEN,
      "Only workspace owner, admin, project manager, or QA can manage boards",
    );
  }

  next();
};

export const workspaceMemberProfileMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const workspaceId = req.params.id as string;
  const targetMemberId = req.params.memberId as string;

  if (!workspaceId) {
    throw new AppError(ResponseStatus.BAD_REQUEST, "Workspace id is required");
  }

  if (!targetMemberId) {
    throw new AppError(ResponseStatus.BAD_REQUEST, "Member id is required");
  }

  const userId = req.authInfo?.userId;

  if (!userId) {
    throw new AppError(ResponseStatus.UNAUTHORIZED, "User not authenticated");
  }

  // Check if workspace exists first
  const workspace = await WorkspaceRepo.findWorkspaceByQuery({
    _id: workspaceId,
  });

  if (!workspace) {
    throw new AppError(ResponseStatus.NOT_FOUND, "Workspace not found");
  }

  // Find requester's membership
  const requester = await WorkspaceMemberRepo.findWorkspaceMemberByQuery({
    workspaceId,
    userId,
  });

  if (!requester) {
    throw new AppError(
      ResponseStatus.FORBIDDEN,
      "User is not a member of this workspace",
    );
  }

  // Find target member first to get their userId
  const targetMember = await WorkspaceMemberRepo.findWorkspaceMemberByQuery({
    workspaceId,
    _id: targetMemberId,
  });

  if (!targetMember) {
    throw new AppError(ResponseStatus.NOT_FOUND, "Workspace member not found");
  }

  // Allow if requester is owner/admin OR if requester is updating their own profile
  const isOwnerOrAdmin = [
    WorkspaceMemberRoleEnum.OWNER,
    WorkspaceMemberRoleEnum.ADMIN,
  ].includes(requester.role);
  const isSelf = requester.userId.toString() === targetMember.userId.toString();

  if (!isOwnerOrAdmin && !isSelf) {
    throw new AppError(
      ResponseStatus.FORBIDDEN,
      "You can only update your own profile",
    );
  }

  req.workspaceMember = {
    _id: requester._id.toString(),
    workspaceId: requester.workspaceId.toString(),
    userId: requester.userId.toString(),
    role: requester.role,
    tenant: requester.tenant?.toString() ?? "",
  } as const;
  next();
};

export const projectManagerOrOwnerAdminMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const workspaceId = req.params.id as string;

  if (!workspaceId) {
    throw new AppError(ResponseStatus.BAD_REQUEST, "Workspace id is required");
  }

  const userId = req.authInfo?.userId;

  if (!userId) {
    throw new AppError(ResponseStatus.UNAUTHORIZED, "User not authenticated");
  }

  // Check if workspace exists first
  const workspace = await WorkspaceRepo.findWorkspaceByQuery({
    _id: workspaceId,
  });

  if (!workspace) {
    throw new AppError(ResponseStatus.NOT_FOUND, "Workspace not found");
  }

  const member = await WorkspaceMemberRepo.findWorkspaceMemberByQuery({
    workspaceId,
    userId,
  });

  if (!member) {
    throw new AppError(
      ResponseStatus.FORBIDDEN,
      "User is not a member of this workspace",
    );
  }

  const allowedRoles = [
    WorkspaceMemberRoleEnum.OWNER,
    WorkspaceMemberRoleEnum.ADMIN,
    "project_manager",
  ] as [string, ...string[]];

  if (!allowedRoles.includes(member.role as WorkspaceMemberRoleEnum)) {
    throw new AppError(
      ResponseStatus.FORBIDDEN,
      "Only workspace owner, admin, or project manager can perform this action",
    );
  }

  req.workspaceMember = {
    _id: member._id.toString(),
    workspaceId: member.workspaceId.toString(),
    userId: member.userId.toString(),
    role: member.role,
    tenant: member.tenant?.toString() ?? "",
  } as const;
  next();
};


