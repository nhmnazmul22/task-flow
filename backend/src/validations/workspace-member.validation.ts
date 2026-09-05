import z from "zod";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";

const workspaceMemberRoleValues = Object.values(
    WorkspaceMemberRoleEnum,
) as [string, ...string[]];

export const addWorkspaceMemberSchema = z.object({
    workspaceId: z.string().trim().min(1, "Workspace id is required"),
    userId: z.string().trim().min(1, "User id is required"),
    role: z.enum(workspaceMemberRoleValues).optional(),
});

export type addWorkspaceMemberPayloadType = z.infer<typeof addWorkspaceMemberSchema>;

export const updateWorkspaceMemberSchema = z.object({
    role: z.enum(workspaceMemberRoleValues),
});

export type updateWorkspaceMemberPayloadType = z.infer<typeof updateWorkspaceMemberSchema>;
