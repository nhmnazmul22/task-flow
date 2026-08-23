import type {Request, Response} from "express";
import * as WorkspaceService from "@/services/workspace.service.js";
import ResponseStatus from "@/config/status.js";

export const getAllWorkspaces = async (req: Request, res: Response) => {
    const result = await WorkspaceService.getAllWorkspaces();

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Workspaces retrieved successfully",
        data: result,
    });
};

export const createWorkspace = async (req: Request, res: Response) => {
    const result = await WorkspaceService.createWorkspace(req);

    return res.status(ResponseStatus.CREATED).json({
        success: true,
        message: "Workspace created successfully",
        data: result,
    });
};

export const updateWorkspace = async (req: Request, res: Response) => {
    const result =
        await WorkspaceService.updateWorkspace(req.params.id as string, req.body);

    return res.status(ResponseStatus.ACCEPTED).json({
        success: true,
        message: "Workspace updated successfully",
        data: result,
    });
};

export const deleteWorkspace = async (req: Request, res: Response) => {
    const result =
        await WorkspaceService.deleteWorkspace(req.params.id as string);

    return res.status(ResponseStatus.NO_CONTENT).json({
        success: true,
        message: "Workspace deleted successfully",
        data: result,
    });

};

