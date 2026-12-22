import * as InvitationRepo from "@/repositories/invitation.repo.js";
import * as WorkspaceRepo from "@/repositories/workspace.repo.js";
import * as WorkspaceMemberRepo from "@/repositories/workspace-member.repo.js";
import {AppError} from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import {getTenantId, tenantContext} from "@/lib/asyncStore.js";
import {generateCryptoToken} from "@/utils/token.js";
import {sendMail} from "@/lib/mail.js";
import invitationEmail from "@/templates/emails/invitation.js";
import {InvitationRoleEnum} from "@/types/invitation.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";
import type {Request, Response} from "express";
import {generateToken} from "@/lib/jwtToken.js";
import {saveCookie} from "@/utils/cookies.js";
import * as UserRepo from "@/repositories/user.repo.js";

const INVITATION_VALIDITY_MS = 7 * 24 * 60 * 60 * 1000;

const findWorkspaceOrThrow = async (workspaceId?: string) => {
    if (!workspaceId) {
        throw new AppError(ResponseStatus.BAD_REQUEST, "Workspace id is required");
    }

    const workspace = await WorkspaceRepo.findWorkspaceByQuery({_id: workspaceId});

    if (!workspace) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Workspace not found");
    }

    return workspace;
};

const buildInvitationUrl = (token: string) => {
    const frontendUrl = process.env.FRONTEND_URL ?? "http://localhost:5173";

    return `${frontendUrl}/invitations/accept?token=${token}`;
};

export const sendInvitations = async (req: Request) => {
    const workspaceId = req.params.id as string;
    const workspace = await findWorkspaceOrThrow(workspaceId);

    const emails = [
        ...new Set<string>(
            (req.body.emails as string[]).map((email) => email.toLowerCase()),
        ),
    ];
    const role = (req.body.role ?? InvitationRoleEnum.MEMBER) as InvitationRoleEnum;
    const tenantId = getTenantId();
    const invitedBy = req.authInfo?.userId as string;
    const expiresAt = new Date(Date.now() + INVITATION_VALIDITY_MS);

    const invitations = [];
    const skipped: string[] = [];

    for (const email of emails) {
        const activeInvitation = await InvitationRepo.findActiveInvitation(
            workspaceId,
            email,
        );

        if (activeInvitation) {
            skipped.push(email);
            continue;
        }

        const token = generateCryptoToken();

        const [invitation] = await InvitationRepo.createInvitations([
            {
                tenant: tenantId,
                workspace: workspaceId,
                email,
                role,
                token,
                invitedBy,
                expiresAt,
                acceptedAt: null,
            },
        ]);

        if (!invitation) {
            throw new AppError(
                ResponseStatus.INTERNAL_SERVER_ERROR,
                "Invitation create failed",
            );
        }

        invitations.push(invitation);
    }

    await Promise.all(
        invitations.map((invitation) =>
            sendInvitationEmail(invitation, workspace.name),
        ),
    );

    return {
        created: invitations.length,
        skipped,
        invitations,
    };
};

export const getWorkspaceInvitations = async (req: Request) => {
    const workspaceId = req.params.id as string;
    const workspace = await findWorkspaceOrThrow(workspaceId);

    return await InvitationRepo.findInvitationsByWorkspace(workspace._id.toString());
};

const findPendingWorkspaceInvitation = async (
    workspaceId: string,
    invitationId: string,
) => {
    const invitation = await InvitationRepo.findInvitationById(invitationId);

    if (
        !invitation ||
        invitation.workspace.toString() !== workspaceId ||
        invitation.acceptedAt
    ) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Pending invitation not found");
    }

    return invitation;
};

const sendInvitationEmail = async (invitation: {
    email: string;
    role: InvitationRoleEnum;
    token: string;
}, workspaceName: string) => {
    await sendMail(
        invitation.email,
        `You are invited to join ${workspaceName}`,
        invitationEmail(
            workspaceName,
            buildInvitationUrl(invitation.token),
            invitation.role,
        ),
    );
};

export const resendInvitation = async (req: Request) => {
    const workspaceId = req.params.id as string;
    const workspace = await findWorkspaceOrThrow(workspaceId);
    const invitation = await findPendingWorkspaceInvitation(
        workspaceId,
        req.params.invitationId as string,
    );

    const updated = await InvitationRepo.updateInvitation(
        invitation._id.toString(),
        {
            token: generateCryptoToken(),
            expiresAt: new Date(Date.now() + INVITATION_VALIDITY_MS),
        },
    );

    if (!updated) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Pending invitation not found");
    }

    await sendInvitationEmail(updated, workspace.name);

    return updated;
};

export const cancelInvitation = async (req: Request) => {
    const workspaceId = req.params.id as string;
    await findWorkspaceOrThrow(workspaceId);
    const invitation = await findPendingWorkspaceInvitation(
        workspaceId,
        req.params.invitationId as string,
    );

    await InvitationRepo.deleteInvitation(invitation._id.toString());

    return {invitationId: invitation._id.toString()};
};

export const acceptInvitation = async (req: Request, res: Response) => {
    const invitation = await InvitationRepo.findInvitationByTokenAcrossTenants(
        req.body.token,
    );

    if (!invitation) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Invitation not found");
    }

    if (invitation.acceptedAt) {
        throw new AppError(
            ResponseStatus.CONFLICT,
            "Invitation has already been accepted",
        );
    }

    if (invitation.expiresAt.getTime() <= Date.now()) {
        throw new AppError(ResponseStatus.BAD_REQUEST, "Invitation has expired");
    }

    const authenticatedEmail = req.authInfo?.email?.toLowerCase();

    if (!authenticatedEmail || authenticatedEmail !== invitation.email.toLowerCase()) {
        throw new AppError(
            ResponseStatus.FORBIDDEN,
            "This invitation was sent to a different email address",
        );
    }

    const tenantId = invitation.tenant.toString();
    const workspaceId = invitation.workspace.toString();
    const userId = req.authInfo?.userId as string;

    return await tenantContext.run({tenantId, userId}, async () => {
        const existingMember = await WorkspaceMemberRepo.findWorkspaceMemberByQuery({
            workspaceId,
            userId,
        });

        if (existingMember) {
            throw new AppError(
                ResponseStatus.CONFLICT,
                "User is already a member of this workspace",
            );
        }

        const member = await WorkspaceMemberRepo.createWorkspaceMember({
            tenant: tenantId,
            workspaceId,
            userId,
            role:
                invitation.role === InvitationRoleEnum.ADMIN
                    ? WorkspaceMemberRoleEnum.ADMIN
                    : WorkspaceMemberRoleEnum.MEMBER,
            isActive: true,
        });

        const updatedInvitation = await InvitationRepo.updateInvitation(
            invitation._id.toString(),
            {acceptedAt: new Date()},
        );

        const {email, role} = req.authInfo!;
        await UserRepo.updateOne({_id: userId}, {tenantId});

        saveCookie(
            res,
            "authToken",
            generateToken({userId, email, role, tenantId}),
        );

        return {invitation: updatedInvitation, member};
    });
};
