import type {Request, Response} from "express";
import * as ProjectService from "@/services/project.service.js";
import ResponseStatus from "@/config/status.js";

export const createProject = async (req: Request, res: Response) => {
    const result = await ProjectService.createProject(req);

    return res.status(ResponseStatus.CREATED).json({
        success: true,
        message: "Project created successfully",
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