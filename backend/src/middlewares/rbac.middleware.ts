import { AppError } from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import * as WorkspaceRepo from "@/repositories/workspace.repo.js";
import * as WorkspaceMemberRepo from "@/repositories/workspace-member.repo.js";
import { WorkspaceMemberRoleEnum } from "@/types/workspace.js";
import type { NextFunction, Request, Response } from "express";

const allowedRoles = [WorkspaceMemberRoleEnum.OWNER, WorkspaceMemberRoleEnum.ADMIN];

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
  const workspace = await WorkspaceRepo.findWorkspaceByQuery({ _id: workspaceId });

  if (!workspace) {
    throw new AppError(ResponseStatus.NOT_FOUND, "Workspace not found");
  }

  const member = await WorkspaceMemberRepo.findWorkspaceMemberByQuery({
    workspaceId,
    userId,
  });

  if (!member) {
    throw new AppError(ResponseStatus.FORBIDDEN, "User is not a member of this workspace");
  }

  if (!allowedRoles.includes(member.role as WorkspaceMemberRoleEnum)) {
    throw new AppError(
      ResponseStatus.FORBIDDEN,
      "Only workspace owner or admin can perform this action",
    );
  }

  req.workspaceMember = member;
  next();
};

declare global {
  namespace Express {
    interface Request {
      workspaceMember?: {
        _id: string;
        workspaceId: string;
        userId: string;
        role: WorkspaceMemberRoleEnum;
        tenant: string;
      };
    }
  }
}