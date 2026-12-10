import {Router} from "express";
import * as WorkspaceController from "@/controllers/workspace.controller.js";
import * as WorkspaceMemberController from "@/controllers/workspace-member.controller.js";
import {validationMiddleware} from "@/middlewares/validation.middleware.js";
import {createWorkspaceSchema, updateWorkspaceSchema} from "@/validations/workspace.validation.js";
import {addWorkspaceMemberSchema, updateWorkspaceMemberSchema,} from "@/validations/workspace-member.validation.js";
import {workspaceOwnerOrAdminMiddleware} from "@/middlewares/rbac.middleware.js";

const workspaceRouter = Router();

workspaceRouter.get("/", WorkspaceController.getAllWorkspaces);
workspaceRouter.post(
    "/create",
    validationMiddleware(createWorkspaceSchema),
    WorkspaceController.createWorkspace,
);
workspaceRouter.put("/update/:id", validationMiddleware(updateWorkspaceSchema), WorkspaceController.updateWorkspace);
workspaceRouter.delete("/delete/:id", WorkspaceController.deleteWorkspace);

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

export default workspaceRouter;
