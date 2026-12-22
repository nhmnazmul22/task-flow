import * as InvitationService from "@/services/invitation.service.js";
import ResponseStatus from "@/config/status.js";
import type {Request, Response} from "express";

export const sendInvitations = async (req: Request, res: Response) => {
    const result = await InvitationService.sendInvitations(req);

    return res.status(ResponseStatus.CREATED).json({
        success: true,
        message: "Invitations sent successfully",
        data: result,
    });
};

export const getWorkspaceInvitations = async (req: Request, res: Response) => {
    const result = await InvitationService.getWorkspaceInvitations(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Invitations fetched successfully",
        data: result,
    });
};

export const resendInvitation = async (req: Request, res: Response) => {
    const result = await InvitationService.resendInvitation(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Invitation resent successfully",
        data: result,
    });
};

export const cancelInvitation = async (req: Request, res: Response) => {
    const result = await InvitationService.cancelInvitation(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Invitation cancelled successfully",
        data: result,
    });
};

export const acceptInvitation = async (req: Request, res: Response) => {
    const result = await InvitationService.acceptInvitation(req, res);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Invitation accepted successfully",
        data: result,
    });
};
