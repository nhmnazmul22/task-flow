import {Router} from "express";
import * as ProjectController from "@/controllers/project.controller.js";
import {validationMiddleware} from "@/middlewares/validation.middleware.js";
import {createProjectSchema, updateProjectSchema} from "@/validations/project.validation.js";
import {projectManagerOrOwnerAdminMiddleware} from "@/middlewares/rbac.middleware.js";
import {
    workspaceMemberOnlyMiddleware,
    workspaceOwnerOrAdminMiddleware,
} from "@/middlewares/rbac.middleware.js";

const projectRouter = Router();

// Project routes: /workspaces/:id/projects
projectRouter.get(
    "/:id/projects",
    ProjectController.getAllProjects,
);

// Project Create Route: POST /workspaces/:id/projects/create
projectRouter.post(
    "/:id/projects/create",
    workspaceOwnerOrAdminMiddleware,
    validationMiddleware(createProjectSchema),
    ProjectController.createProject,
);

/**
 * Project Update
 * - PUT /workspaces/:id/projects/:projectId - update project (owner/admin only)
 */
projectRouter.put(
    "/:id/projects/:projectId",
    workspaceOwnerOrAdminMiddleware,
    validationMiddleware(updateProjectSchema),
    ProjectController.updateProject,
);

/**
 * Project Delete
 * - DELETE /workspaces/:id/projects/:projectId - delete project (owner/admin only)
 */
projectRouter.delete(
    "/:id/projects/:projectId",
    workspaceOwnerOrAdminMiddleware,
    ProjectController.deleteProject,
);

projectRouter.get(
    "/:id/projects/:projectId/progress",
    workspaceMemberOnlyMiddleware,
    ProjectController.getProjectProgress,
);

/**
 * Project Members
 * - GET /workspaces/:id/projects/:projectId/members - list members
 * - POST /workspaces/:id/projects/:projectId/members - add member
 * - DELETE /workspaces/:id/projects/:projectId/members/:memberId - remove member
 */
projectRouter.get(
    "/:id/projects/:projectId/members",
    ProjectController.getProjectMembers,
);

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
