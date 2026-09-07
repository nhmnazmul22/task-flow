import type { HydratedDocument, Schema } from "mongoose";

/**
 * Invitation types
 */
export enum InvitationRoleEnum {
  MEMBER = "member",
  ADMIN = "admin",
}

export interface InvitationType {
  tenant: string | typeof Schema.Types.ObjectId;
  workspace: string | typeof Schema.Types.ObjectId;
  email: string;
  role: InvitationRoleEnum;
  token: string;
  invitedBy: string | typeof Schema.Types.ObjectId;
  expiresAt: Date;
  acceptedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type InvitationDocument = HydratedDocument<InvitationType>;
