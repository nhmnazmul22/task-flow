import z from "zod";
import {InvitationRoleEnum} from "@/types/invitation.js";

const invitationRoleValues = Object.values(InvitationRoleEnum) as [string, ...string[]];

export const sendInvitationsSchema = z.object({
    emails: z
        .array(z.string().trim().email("Invalid email address"))
        .min(1, "At least one email is required")
        .max(50, "At most 50 emails can be invited at once"),
    role: z.enum(invitationRoleValues).optional(),
});

export type sendInvitationsPayloadType = z.infer<typeof sendInvitationsSchema>;

export const acceptInvitationSchema = z.object({
    token: z.string().trim().min(1, "Invitation token is required"),
});

export type acceptInvitationPayloadType = z.infer<typeof acceptInvitationSchema>;
