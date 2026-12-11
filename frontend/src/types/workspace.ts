export type MemberRole =
  | "owner"
  | "admin"
  | "project_manager"
  | "quality_assurance"
  | "developer"
  | "member";

export type WorkspaceOwner =
  | string
  | {
      _id: string;
      fullName: string;
      email: string;
    };

export type WorkspaceTenant =
  | string
  | {
      _id: string;
      name: string;
    };

export type Workspace = {
  _id: string;
  name: string;
  slug: string;
  owner: WorkspaceOwner;
  tenant: WorkspaceTenant;
  createdAt?: string;
  updatedAt?: string;
};

export type WorkspacePayload = {
  name: string;
  slug?: string;
};

export type UpdateWorkspacePayload = {
  name?: string;
  slug?: string;
};

export type MemberProfile = {
  bio?: string;
  avatarUrl?: string;
  phone?: string;
  timezone?: string;
  disableReason?: string;
};

export type WorkspaceMemberUser = {
  _id: string;
  fullName: string;
  email: string;
};

export type WorkspaceMember = {
  _id: string;
  workspaceId: string;
  userId: WorkspaceMemberUser | string;
  role: MemberRole;
  isActive: boolean;
  disabledAt?: string | null;
  disabledBy?: string | null;
  profile?: MemberProfile;
  createdAt?: string;
  updatedAt?: string;
};

/** The populated user when a member document comes from the members list. */
export const getMemberUser = (
  member: WorkspaceMember,
): WorkspaceMemberUser | null =>
  typeof member.userId === "string" ? null : member.userId;

export const getWorkspaceOwnerId = (owner: WorkspaceOwner): string =>
  typeof owner === "string" ? owner : owner._id;

export const getWorkspaceOwnerLabel = (owner: WorkspaceOwner): string =>
  typeof owner === "string" ? owner : owner.fullName;

export const isWorkspaceOwner = (workspace: Workspace, userId?: string) =>
  Boolean(userId) && getWorkspaceOwnerId(workspace.owner) === userId;
