import {Router} from "express";
import * as InvitationController from "@/controllers/invitation.controller.js";
import {validationMiddleware} from "@/middlewares/validation.middleware.js";
import {
    acceptInvitationSchema,
    sendInvitationsSchema,
} from "@/validations/invitation.validation.js";
import {workspaceOwnerOrAdminMiddleware} from "@/middlewares/rbac.middleware.js";

const invitationRouter = Router();

invitationRouter.post(
    "/invitations/accept",
    validationMiddleware(acceptInvitationSchema),
    InvitationController.acceptInvitation,
);

invitationRouter.post(
    "/:id/invitations",
    workspaceOwnerOrAdminMiddleware,
    validationMiddleware(sendInvitationsSchema),
    InvitationController.sendInvitations,
);

invitationRouter.get(
    "/:id/invitations",
    workspaceOwnerOrAdminMiddleware,
    InvitationController.getWorkspaceInvitations,
);

invitationRouter.post(
    "/:id/invitations/:invitationId/resend",
    workspaceOwnerOrAdminMiddleware,
    InvitationController.resendInvitation,
);

invitationRouter.delete(
    "/:id/invitations/:invitationId",
    workspaceOwnerOrAdminMiddleware,
    InvitationController.cancelInvitation,
);

export default invitationRouter;
