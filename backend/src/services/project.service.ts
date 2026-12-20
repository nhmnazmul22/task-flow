import * as WorkspaceRepo from "@/repositories/workspace.repo.js";
import * as ProjectRepo from "@/repositories/project.repo.js";
import * as BoardRepo from "@/repositories/board.repo.js";
import * as TaskRepo from "@/repositories/task.repo.js";
import * as WorkspaceMemberRepo from "@/repositories/workspace-member.repo.js";
import {AppError} from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import type {Request} from "express";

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

const findProjectOrThrow = async (projectId?: string) => {
    if (!projectId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Project id not found.");
    }

    const project = await ProjectRepo.findProjectByQuery({_id: projectId});

    if (!project) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Project not found");
    }

    return project;
};

const findMemberInProjectOrThrow = async (
    projectId: string,
    userId?: string,
) => {
    if (!userId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Project member id not found.");
    }

    const member = await WorkspaceMemberRepo.findWorkspaceMemberByQuery({
        workspaceId: projectId,
        userId,
    });

    if (!member) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Project member not found");
    }

    return member;
};

const checkProjectOwnerOrAdminPermission = (req: Request) => {
    const requester = req.workspaceMember;
    if (!requester) {
        throw new AppError(ResponseStatus.FORBIDDEN, "Workspace member info not found");
    }

    const allowedRoles = ["owner", "admin"];

    if (!allowedRoles.includes(requester.role)) {
        throw new AppError(ResponseStatus.FORBIDDEN, "Only workspace owner or admin can perform this action");
    }
};

const checkProjectManagerOrOwnerPermission = (req: Request) => {
    const requester = req.workspaceMember;
    if (!requester) {
        throw new AppError(ResponseStatus.FORBIDDEN, "Workspace member info not found");
    }

    const allowedRoles = ["owner", "admin", "project_manager"];

    if (!allowedRoles.includes(requester.role)) {
        throw new AppError(
            ResponseStatus.FORBIDDEN,
            "Only workspace owner, admin, or project manager can perform this action",
        );
    }
};

export const getAllProjects = async (req: Request) => {
    const workspace = await findWorkspaceOrThrow(req.params.id as string);

    return await ProjectRepo.findProjectsByWorkspace(workspace._id.toString());
};

export const createProject = async (req: Request) => {
    const payload = req.body;
    const workspaceId = req.params.id as string;

    const workspace = await findWorkspaceOrThrow(workspaceId);

    checkProjectOwnerOrAdminPermission(req);

    const tenantId = req.authInfo?.tenantId as string;

    const project = await ProjectRepo.createProject({
        tenant: tenantId,
        workspaceId: workspace._id.toString(),
        name: payload.name,
        slug: payload.slug,
        owner: req.authInfo?.userId as string,
    });

    if (!project) {
        throw new AppError(ResponseStatus.INTERNAL_SERVER_ERROR, "Project create failed");
    }

    return project;
};

export const getProjectProgress = async (req: Request) => {
    const workspace = await findWorkspaceOrThrow(req.params.id as string);
    const project = await findProjectOrThrow(req.params.projectId as string);

    if (project.workspaceId.toString() !== workspace._id.toString()) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Project not found");
    }

    const boards = await BoardRepo.findBoardsByProject(
        workspace._id.toString(),
        project._id.toString(),
    );
    const boardIds = boards.map((board) => board._id.toString());
    const [totalTasks, completedTasks] = await Promise.all([
        TaskRepo.countTasksByBoardIds(boardIds),
        TaskRepo.countTasksByBoardIds(boardIds, true),
    ]);

    return {totalTasks, completedTasks};
};

export const getProjectMembers = async (req: Request) => {
    const workspace = await findWorkspaceOrThrow(req.params.id as string);
    const project = await findProjectOrThrow(req.params.projectId as string);

    if (project.workspaceId.toString() !== workspace._id.toString()) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Project not found");
    }

    return await WorkspaceMemberRepo.findAllWorkspaceMembersByQuery({
        workspaceId: project._id.toString(),
    });
};

export const addProjectMember = async (req: Request) => {
    const payload = req.body;
    const workspaceId = req.params.id as string;

    await findWorkspaceOrThrow(workspaceId);

    const projectId = req.params.projectId as string;
    const project = await findProjectOrThrow(projectId);

    checkProjectManagerOrOwnerPermission(req);

    // Check if member already exists in this project
    const existingMember = await WorkspaceMemberRepo.findWorkspaceMemberByQuery({
        workspaceId: project._id.toString(),
        userId: payload.userId,
    });

    if (existingMember) {
        throw new AppError(
            ResponseStatus.CONFLICT,
            "User is already a member of this project",
        );
    }

    const newMember = await WorkspaceMemberRepo.createWorkspaceMember({
        tenant: req.authInfo?.tenantId as string,
        workspaceId: project._id.toString(),
        userId: payload.userId,
        isActive: true, role: payload.role ?? "member",
    });

    if (!newMember) {
        throw new AppError(
            ResponseStatus.INTERNAL_SERVER_ERROR,
            "Project member create failed",
        );
    }

    return newMember;
};

export const removeProjectMember = async (req: Request) => {
    const workspaceId = req.params.id as string;
    const projectId = req.params.projectId as string;
    const memberId = req.params.memberId as string;

    await findWorkspaceOrThrow(workspaceId);
    await findProjectOrThrow(projectId);

    checkProjectManagerOrOwnerPermission(req);

    // Prevent a user from removing themselves
    const requester = req.workspaceMember!;
    if (memberId === requester.userId) {
        throw new AppError(ResponseStatus.FORBIDDEN, "You cannot remove yourself");
    }

    const member = await findMemberInProjectOrThrow(projectId, memberId);

    // Prevent removing another owner
    if (member.role === "owner") {
        throw new AppError(ResponseStatus.FORBIDDEN, "Cannot remove workspace owner from project");
    }

    return await WorkspaceMemberRepo.deleteWorkspaceMember(member._id.toString());
};

export const updateProject = async (req: Request) => {
    const projectId = req.params.projectId as string;
    const payload = req.body;

    await findProjectOrThrow(projectId);

    checkProjectOwnerOrAdminPermission(req);

    const updatedProject = await ProjectRepo.updateProject(projectId, payload);
    if (!updatedProject) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Project not found");
    }

    return updatedProject;
};

export const deleteProject = async (req: Request) => {
    const projectId = req.params.projectId as string;

    await findProjectOrThrow(projectId);

    checkProjectOwnerOrAdminPermission(req);

    const deletedProject = await ProjectRepo.deleteProject(projectId);

    if (!deletedProject) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Project not found");
    }

    return deletedProject;
};
