import z from "zod";

export const createProjectSchema = z.object({
    name: z.string().trim().min(1, "Project name is required"),
    slug: z
        .string()
        .trim()
        .regex(
            /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
            "Slug must be lowercase alphanumeric with hyphens",
        ),
    workspaceId: z.string().trim().optional(),
});

export type createProjectPayloadType = z.infer<typeof createProjectSchema>;

export const updateProjectSchema = z.object({
    name: z.string().trim().optional(),
    slug: z
        .string()
        .trim()
        .regex(
            /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
            "Slug must be lowercase alphanumeric with hyphens",
        )
        .optional(),
    isActive: z.boolean().optional(),
});

export type updateProjectPayloadType = z.infer<typeof updateProjectSchema>;