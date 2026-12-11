import z from "zod";

export const createBoardSchema = z.object({
    name: z.string().trim().min(1, "Board name is required"),
    workspaceId: z.string().trim().min(1, "Workspace id is required"),
});

export type createBoardPayloadType = z.infer<typeof createBoardSchema>;

export const updateBoardSchema = z.object({
    name: z.string().trim().optional(),
    isActive: z.boolean().optional(),
});

export type updateBoardPayloadType = z.infer<typeof updateBoardSchema>;

export const createBoardColumnSchema = z.object({
    title: z.string().trim().min(1, "Column title is required"),
    status: z.enum(["backlog", "task", "inProgress", "QA", "completed"]),
});

export type createBoardColumnPayloadType = z.infer<typeof createBoardColumnSchema>;

export const updateBoardColumnSchema = z.object({
    title: z.string().trim().optional(),
    status: z.enum(["backlog", "task", "inProgress", "QA", "completed"]).optional(),
});

export type updateBoardColumnPayloadType = z.infer<typeof updateBoardColumnSchema>;