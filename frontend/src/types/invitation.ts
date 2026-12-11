import type { WorkspaceMember } from "@/types/workspace";

export type InvitationRole = "member" | "admin";

export type InvitationStatus = "pending" | "accepted" | "expired";

export type Invitation = {
  _id: string;
  tenant: string;
  workspace: string;
  email: string;
  role: InvitationRole;
  invitedBy: string;
  expiresAt: string;
  acceptedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type SendInvitationsPayload = {
  emails: string[];
  role?: InvitationRole;
};

export type SendInvitationsResult = {
  created: number;
  skipped: string[];
  invitations: Invitation[];
};

export type AcceptInvitationResult = {
  invitation: Invitation;
  member: WorkspaceMember;
};

export const getInvitationStatus = (
  invitation: Invitation,
): InvitationStatus => {
  if (invitation.acceptedAt) {
    return "accepted";
  }

  if (new Date(invitation.expiresAt).getTime() <= Date.now()) {
    return "expired";
  }

  return "pending";
};
