import type { InvitationType } from "@/types/invitation.js";
import { InvitationRoleEnum } from "@/types/invitation.js";
import mongoose, { Model, Schema } from "mongoose";
import { tenantQueryPlugin } from "@/plugin/tenantQueryPlugin.js";

const InvitationSchema = new Schema<InvitationType>(
  {
    tenant: {
      type: Schema.Types.ObjectId,
      ref: "Tenant",
      required: true,
    },
    workspace: {
      type: Schema.Types.ObjectId,
      ref: "Workspace",
      required: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    role: {
      type: String,
      required: true,
      trim: true,
      enum: Object.values(InvitationRoleEnum),
      default: InvitationRoleEnum.MEMBER,
    },
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      expires: 0,
    },
    acceptedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

InvitationSchema.index({ tenant: 1, workspace: 1, email: 1 });

InvitationSchema.plugin(tenantQueryPlugin);

const InvitationModel: Model<InvitationType> =
  mongoose.models.Invitation ??
  mongoose.model<InvitationType>("Invitation", InvitationSchema);

export default InvitationModel;
