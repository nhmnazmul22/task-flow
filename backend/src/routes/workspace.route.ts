import {Router} from "express";
import * as WorkspaceController from "@/controllers/workspace.controller.js";
import * as WorkspaceMemberController from "@/controllers/workspace-member.controller.js";
import {validationMiddleware} from "@/middlewares/validation.middleware.js";
import {createWorkspaceSchema, updateWorkspaceSchema} from "@/validations/workspace.validation.js";
import {addWorkspaceMemberSchema, updateWorkspaceMemberSchema, updateMemberProfileSchema, disableMemberSchema,} from "@/validations/workspace-member.validation.js";
import {workspaceOwnerOrAdminMiddleware, workspaceMemberProfileMiddleware} from "@/middlewares/rbac.middleware.js";

const workspaceRouter = Router();

workspaceRouter.get("/", WorkspaceController.getAllWorkspaces);
workspaceRouter.post(
    "/create",
    validationMiddleware(createWorkspaceSchema),
    WorkspaceController.createWorkspace,
);
workspaceRouter.put(
    "/update/:id",
    workspaceOwnerOrAdminMiddleware,
    validationMiddleware(updateWorkspaceSchema),
    WorkspaceController.updateWorkspace,
);
workspaceRouter.delete(
    "/delete/:id",
    workspaceOwnerOrAdminMiddleware,
    WorkspaceController.deleteWorkspace,
);

/**
 * Workspace Members
 */
workspaceRouter.get("/members/:id", WorkspaceMemberController.getAllWorkspaceMembers);
workspaceRouter.get(
    "/member/:id/:memberId",
    WorkspaceMemberController.getWorkspaceMember,
);
workspaceRouter.post(
    "/add-member",
    workspaceOwnerOrAdminMiddleware,
    validationMiddleware(addWorkspaceMemberSchema),
    WorkspaceMemberController.addWorkspaceMember,
);
workspaceRouter.put(
    "/update-member/:id/:memberId",
    workspaceOwnerOrAdminMiddleware,
    validationMiddleware(updateWorkspaceMemberSchema),
    WorkspaceMemberController.updateWorkspaceMember,
);
workspaceRouter.delete(
    "/remove-member/:id/:memberId",
    workspaceOwnerOrAdminMiddleware,
    WorkspaceMemberController.removeWorkspaceMember,
);

/**
 * Workspace Member Profile & Status Management
 */
// Profile update - member can update own, owner/admin can update any
workspaceRouter.put(
    "/member/profile/:id/:memberId",
    workspaceMemberProfileMiddleware,
    validationMiddleware(updateMemberProfileSchema),
    WorkspaceMemberController.updateMemberProfile,
);
// Disable member - owner/admin only
workspaceRouter.put(
    "/member/disable/:id/:memberId",
    workspaceOwnerOrAdminMiddleware,
    validationMiddleware(disableMemberSchema),
    WorkspaceMemberController.disableWorkspaceMember,
);
// Enable member - owner/admin only
workspaceRouter.put(
    "/member/enable/:id/:memberId",
    workspaceOwnerOrAdminMiddleware,
    WorkspaceMemberController.enableWorkspaceMember,
);
// Hard delete member - owner/admin only
workspaceRouter.delete(
    "/member/delete/:id/:memberId",
    workspaceOwnerOrAdminMiddleware,
    WorkspaceMemberController.hardDeleteWorkspaceMember,
);

export default workspaceRouter;
