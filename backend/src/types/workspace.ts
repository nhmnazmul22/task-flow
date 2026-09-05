import type {HydratedDocument, Schema} from "mongoose";

/**
 * Workspace types
 */
export interface WorkspaceType {
    tenant: string | typeof Schema.Types.ObjectId;
    name: string;
    slug: string;
    owner: string | typeof Schema.Types.ObjectId;
}

export type WorkspaceDocument = HydratedDocument<WorkspaceType>;

/**
 * Workspace Member types
 */

export enum WorkspaceMemberRoleEnum {
    OWNER = "owner",
    ADMIN = "admin",
    PROJECT_MANAGER = "project_manager",
    QUALITY_ASSURANCE = "quality_assurance",
    DEVELOPER = "developer",
    MEMBER = "member",
}

export interface WorkspaceMemberType {
    tenantId: string | typeof Schema.Types.ObjectId;
    workspaceId: string | typeof Schema.Types.ObjectId;
    userId: string | typeof Schema.Types.ObjectId;
    role: WorkspaceMemberRoleEnum;
    createdAt?: Date;
    updatedAt?: Date;
}

export type WorkspaceMemberDocument = HydratedDocument<WorkspaceMemberType>;
