import type { MemberRole } from "@/types/workspace";

export const memberRoleLabels: Record<MemberRole, string> = {
  owner: "Owner",
  admin: "Admin",
  project_manager: "Project manager",
  quality_assurance: "Quality assurance",
  developer: "Developer",
  member: "Member",
};

export const memberRoleValues: MemberRole[] = [
  "owner",
  "admin",
  "project_manager",
  "quality_assurance",
  "developer",
  "member",
];

/** Roles an owner or admin can assign to another member. */
export const assignableRoleValues: MemberRole[] = [
  "admin",
  "project_manager",
  "quality_assurance",
  "developer",
  "member",
];

export const canManageMembers = (role?: MemberRole | null): boolean =>
  role === "owner" || role === "admin";

export const canManageBoards = (role?: MemberRole | null): boolean =>
  role === "owner" ||
  role === "admin" ||
  role === "project_manager" ||
  role === "quality_assurance";

export const canManageProjects = (role?: MemberRole | null): boolean =>
  role === "owner" || role === "admin";

export const canManageProjectMembers = (role?: MemberRole | null): boolean =>
  role === "owner" || role === "admin" || role === "project_manager";

export const getRoleLabel = (role: MemberRole): string =>
  memberRoleLabels[role];
