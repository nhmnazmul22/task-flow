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

export const updateMemberProfileSchema = z.object({
    bio: z.string().max(500, "Bio must be at most 500 characters").optional(),
    avatarUrl: z.string().url("Avatar URL must be a valid URL").optional().or(z.literal("")),
    phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format").optional().or(z.literal("")),
    timezone: z.string().max(50, "Timezone must be at most 50 characters").optional().or(z.literal("")),
});

export type updateMemberProfilePayloadType = z.infer<typeof updateMemberProfileSchema>;

export const disableMemberSchema = z.object({
    reason: z.string().max(200, "Reason must be at most 200 characters").optional(),
});

export type disableMemberPayloadType = z.infer<typeof disableMemberSchema>;
