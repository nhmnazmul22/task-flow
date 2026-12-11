import z from "zod";

export const workspaceSchema = z.object({
  name: z.string().trim().min(1, "Workspace name is required"),
  slug: z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .regex(
          /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
          "Slug must be lowercase letters, numbers, and hyphens",
        ),
    ])
    .optional(),
});

export type WorkspaceFormData = z.infer<typeof workspaceSchema>;
