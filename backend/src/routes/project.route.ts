import {Router} from "express";
import * as ProjectController from "@/controllers/project.controller.js";
import {validationMiddleware} from "@/middlewares/validation.middleware.js";
import {createProjectSchema} from "@/validations/project.validation.js";
import {projectManagerOrOwnerAdminMiddleware} from "@/middlewares/rbac.middleware.js";
import {workspaceOwnerOrAdminMiddleware} from "@/middlewares/rbac.middleware.js";

const projectRouter = Router();

// Project Create Route: POST /workspaces/:id/projects/create
projectRouter.post(
    "/:id/projects/create",
    workspaceOwnerOrAdminMiddleware,
    validationMiddleware(createProjectSchema),
    ProjectController.createProject,
);

/**
 * Project Members
 * - POST /workspaces/:id/projects/:projectId/members - add member
 * - DELETE /workspaces/:id/projects/:projectId/members/:memberId - remove member
 */
projectRouter.post(
    "/:id/projects/:projectId/members",
    projectManagerOrOwnerAdminMiddleware,
    ProjectController.addProjectMember,
);

projectRouter.delete(
    "/:id/projects/:projectId/members/:memberId",
    projectManagerOrOwnerAdminMiddleware,
    ProjectController.removeProjectMember,
);

export default projectRouter;

/**
 * Project Update
 * - PUT /workspaces/:id/projects/:projectId - update project (owner/admin only)
 */
projectRouter.put(
    "/:projectId",
    workspaceOwnerOrAdminMiddleware,
    ProjectController.updateProject,
);

/**
 * Project Delete
 * - DELETE /workspaces/:id/projects/:projectId - delete project (owner/admin only)
 */
projectRouter.delete(
    "/:projectId",
    workspaceOwnerOrAdminMiddleware,
    ProjectController.deleteProject,
);
