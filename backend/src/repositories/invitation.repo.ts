import InvitationModel from "@/models/invitationModel.js";
import type {InvitationDocument, InvitationType} from "@/types/invitation.js";
import type {ClientSession} from "mongoose";

export const createInvitations = async (
    invitations: InvitationType[],
    session?: ClientSession,
): Promise<InvitationDocument[]> => {
    if (session) {
        return await InvitationModel.create(invitations, {session});
    }

    return await InvitationModel.create(invitations);
};

export const findActiveInvitation = async (
    workspaceId: string,
    email: string,
): Promise<InvitationDocument | null> => {
    return await InvitationModel.findOne({
        workspace: workspaceId,
        email,
        acceptedAt: null,
        expiresAt: {$gt: new Date()},
    }).exec();
};

export const findInvitationsByWorkspace = async (
    workspaceId: string,
): Promise<InvitationDocument[]> => {
    return await InvitationModel.find({workspace: workspaceId})
        .sort({createdAt: -1})
        .exec();
};

export const findInvitationById = async (
    invitationId: string,
): Promise<InvitationDocument | null> => {
    return await InvitationModel.findById(invitationId).exec();
};

export const updateInvitation = async (
    invitationId: string,
    data: Partial<InvitationType>,
): Promise<InvitationDocument | null> => {
    return await InvitationModel.findByIdAndUpdate(invitationId, data, {
        returnDocument: "after",
        new: true,
    }).exec();
};

export const deleteInvitation = async (
    invitationId: string,
): Promise<InvitationDocument | null> => {
    return await InvitationModel.findByIdAndDelete(invitationId).exec();
};

/**
 * Invitation acceptance is cross-tenant by nature: the invited user may belong
 * to a different tenant than the workspace. The unguessable token is the
 * authority here, so this lookup intentionally bypasses the tenant filter.
 */
export const findInvitationByTokenAcrossTenants = async (
    token: string,
): Promise<InvitationDocument | null> => {
    const document = await InvitationModel.collection.findOne({token});

    return document ? (InvitationModel.hydrate(document) as InvitationDocument) : null;
};
