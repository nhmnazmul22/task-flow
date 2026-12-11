import z from "zod";

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const projectMemberSchema = z.object({
  userId: z.string().trim().min(1, "User ID is required"),
  role: z.enum(["project_manager", "member"]),
});

export type ProjectMemberFormData = z.infer<typeof projectMemberSchema>;

export const projectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .regex(slugPattern, "Slug must be lowercase letters, numbers, and hyphens"),
});

export type ProjectFormData = z.infer<typeof projectSchema>;
