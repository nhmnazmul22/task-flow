export type ProjectOwner =
  | string
  | {
      _id: string;
      fullName: string;
      email: string;
    };

export type ProjectTenant =
  | string
  | {
      _id: string;
      name: string;
    };

export type Project = {
  _id: string;
  tenant: ProjectTenant;
  workspaceId: string;
  name: string;
  slug: string;
  owner: ProjectOwner;
  color?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type ProjectPayload = {
  name: string;
  slug: string;
};

export type UpdateProjectPayload = {
  name?: string;
  slug?: string;
  isActive?: boolean;
};

export type ProjectProgress = {
  totalTasks: number;
  completedTasks: number;
};

export type ProjectMemberRole = "owner" | "project_manager" | "member";

export type ProjectMemberUser = {
  _id: string;
  fullName: string;
  email: string;
};

export type ProjectMember = {
  _id: string;
  userId: ProjectMemberUser | string;
  role: ProjectMemberRole;
  isActive: boolean;
  createdAt?: string;
};

export const getProjectMemberUser = (
  member: ProjectMember,
): ProjectMemberUser | null =>
  typeof member.userId === "string" ? null : member.userId;
