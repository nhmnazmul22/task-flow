import z from "zod";

const invitationRoleValues = ["member", "admin"] as const;

export const inviteSchema = z.object({
  emails: z
    .string()
    .trim()
    .min(1, "At least one email is required")
    .transform((value) =>
      value
        .split(/[\s,;]+/)
        .map((email) => email.trim())
        .filter(Boolean),
    )
    .pipe(
      z
        .array(z.email("Invalid email address"))
        .min(1, "At least one email is required"),
    ),
  role: z.enum(invitationRoleValues),
});

export type InviteFormData = z.infer<typeof inviteSchema>;

export const addMemberSchema = z.object({
  userId: z.string().trim().min(1, "User ID is required"),
  role: z.enum([
    "admin",
    "project_manager",
    "quality_assurance",
    "developer",
    "member",
  ]),
});

export type AddMemberFormData = z.infer<typeof addMemberSchema>;

export const memberProfileSchema = z.object({
  bio: z
    .string()
    .max(500, "Bio must be at most 500 characters")
    .optional(),
  avatarUrl: z
    .union([z.literal(""), z.url("Avatar URL must be a valid URL")])
    .optional(),
  phone: z
    .union([
      z.literal(""),
      z.string().regex(/^\+?[1-9]\d{1,14}$/, "Invalid phone number format"),
    ])
    .optional(),
  timezone: z
    .string()
    .max(50, "Timezone must be at most 50 characters")
    .optional(),
});

export type MemberProfileFormData = z.infer<typeof memberProfileSchema>;
