import type {Request, Response} from "express";
import * as WorkspaceMemberService from "@/services/workspace-member.service.js";
import ResponseStatus from "@/config/status.js";

export const getAllWorkspaceMembers = async (req: Request, res: Response) => {
    const result = await WorkspaceMemberService.getAllWorkspaceMembers(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Workspace members retrieved successfully",
        data: result,
    });
};

export const getWorkspaceMember = async (req: Request, res: Response) => {
    const result = await WorkspaceMemberService.getWorkspaceMember(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Workspace member retrieved successfully",
        data: result,
    });
};

export const addWorkspaceMember = async (req: Request, res: Response) => {
    const result = await WorkspaceMemberService.addWorkspaceMember(req);

    return res.status(ResponseStatus.CREATED).json({
        success: true,
        message: "Workspace member added successfully",
        data: result,
    });
};

export const updateWorkspaceMember = async (req: Request, res: Response) => {
    const result = await WorkspaceMemberService.updateWorkspaceMember(req);

    return res.status(ResponseStatus.ACCEPTED).json({
        success: true,
        message: "Workspace member updated successfully",
        data: result,
    });
};

export const updateMemberProfile = async (req: Request, res: Response) => {
    const result = await WorkspaceMemberService.updateMemberProfile(req);

    return res.status(ResponseStatus.ACCEPTED).json({
        success: true,
        message: "Member profile updated successfully",
        data: result,
    });
};

export const disableWorkspaceMember = async (req: Request, res: Response) => {
    const result = await WorkspaceMemberService.disableWorkspaceMember(req);

    return res.status(ResponseStatus.ACCEPTED).json({
        success: true,
        message: "Workspace member disabled successfully",
        data: result,
    });
};

export const enableWorkspaceMember = async (req: Request, res: Response) => {
    const result = await WorkspaceMemberService.enableWorkspaceMember(req);

    return res.status(ResponseStatus.ACCEPTED).json({
        success: true,
        message: "Workspace member enabled successfully",
        data: result,
    });
};

export const hardDeleteWorkspaceMember = async (req: Request, res: Response) => {
    const result = await WorkspaceMemberService.hardDeleteWorkspaceMember(req);

    return res.status(ResponseStatus.NO_CONTENT).json({
        success: true,
        message: "Workspace member deleted successfully",
        data: result,
    });
};

export const removeWorkspaceMember = async (req: Request, res: Response) => {
    const result = await WorkspaceMemberService.removeWorkspaceMember(req);

    return res.status(ResponseStatus.NO_CONTENT).json({
        success: true,
        message: "Workspace member removed successfully",
        data: result,
    });
};
