import type {Request, Response} from "express";
import * as ProjectService from "@/services/project.service.js";
import ResponseStatus from "@/config/status.js";

export const getAllProjects = async (req: Request, res: Response) => {
    const result = await ProjectService.getAllProjects(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Projects retrieved successfully",
        data: result,
    });
};

export const createProject = async (req: Request, res: Response) => {
    const result = await ProjectService.createProject(req);

    return res.status(ResponseStatus.CREATED).json({
        success: true,
        message: "Project created successfully",
        data: result,
    });
};

export const getProjectProgress = async (req: Request, res: Response) => {
    const result = await ProjectService.getProjectProgress(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Project progress retrieved successfully",
        data: result,
    });
};

export const getProjectMembers = async (req: Request, res: Response) => {
    const result = await ProjectService.getProjectMembers(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Project members retrieved successfully",
        data: result,
    });
};

export const addProjectMember = async (req: Request, res: Response) => {
    const result = await ProjectService.addProjectMember(req);

    return res.status(ResponseStatus.CREATED).json({
        success: true,
        message: "Project member added successfully",
        data: result,
    });
};

export const removeProjectMember = async (req: Request, res: Response) => {
    const result = await ProjectService.removeProjectMember(req);

    return res.status(ResponseStatus.NO_CONTENT).json({
        success: true,
        message: "Project member removed successfully",
        data: result,
    });
};
export const updateProject = async (req: Request, res: Response) => {
    const result = await ProjectService.updateProject(req);

    return res.status(200).json({
        success: true,
        message: "Project updated successfully",
        data: result,
    });
};

export const deleteProject = async (req: Request, res: Response) => {
    const result = await ProjectService.deleteProject(req);

    return res.status(ResponseStatus.NO_CONTENT).json({
        success: true,
        message: "Project deleted successfully",
        data: result,
    });
};
