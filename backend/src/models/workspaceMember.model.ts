import type {WorkspaceMemberType} from "@/types/workspace.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";
import mongoose, {Model, Schema} from "mongoose";
import {tenantQueryPlugin} from "@/plugin/tenantQueryPlugin.js";

const WorkspaceMemberSchema = new Schema<WorkspaceMemberType>(
    {
        tenantId: {
            type: Schema.Types.ObjectId,
            ref: "Tenant",
            required: true,
        },
        workspaceId: {
            type: Schema.Types.ObjectId,
            ref: "Workspace",
            required: true,
        },
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        role: {
            type: String,
            required: true,
            trim: true,
            enum: Object.values(WorkspaceMemberRoleEnum),
            default: WorkspaceMemberRoleEnum.MEMBER,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

WorkspaceMemberSchema.index({workspaceId: 1, userId: 1}, {unique: true});

WorkspaceMemberSchema.plugin(tenantQueryPlugin)

const WorkspaceMemberModel: Model<WorkspaceMemberType> =
    mongoose.models.WorkspaceMember ??
    mongoose.model<WorkspaceMemberType>("WorkspaceMember", WorkspaceMemberSchema);

export default WorkspaceMemberModel;
