import type {HydratedDocument, Schema} from "mongoose";

export interface ProjectType {
    tenant: string | typeof Schema.Types.ObjectId;
    workspaceId: string | typeof Schema.Types.ObjectId;
    name: string;
    slug: string;
    owner: string | typeof Schema.Types.ObjectId;
    color?: string;
    isActive?: boolean;
}

export type ProjectDocument = HydratedDocument<ProjectType>;

export enum ProjectMemberRoleEnum {
    OWNER = "owner",
    PROJECT_MANAGER = "project_manager",
    MEMBER = "member",
}

export interface ProjectMemberType {
    tenant: string | typeof Schema.Types.ObjectId;
    projectId: string | typeof Schema.Types.ObjectId;
    userId: string | typeof Schema.Types.ObjectId;
    role: ProjectMemberRoleEnum;
    isActive: boolean;
    disabledAt?: Date | null;
    disabledBy?: string | typeof Schema.Types.ObjectId | null;
    profile?: {
        bio?: string;
        avatarUrl?: string;
        phone?: string;
        timezone?: string;
    };
    createdAt?: Date;
    updatedAt?: Date;
}

export type ProjectMemberDocument = HydratedDocument<ProjectMemberType>;