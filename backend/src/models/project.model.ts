import type {ProjectType} from "@/types/project.js";
import mongoose, {Model, Schema} from "mongoose";
import {tenantQueryPlugin} from "@/plugin/tenantQueryPlugin.js";

const ProjectSchema = new Schema<ProjectType>(
    {
        tenant: {
            type: Schema.Types.ObjectId,
            ref: "Tenant",
            required: true,
        },
        workspaceId: {
            type: Schema.Types.ObjectId,
            ref: "Workspace",
            required: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        slug: {
            type: String,
            required: true,
            trim: true,
        },
        owner: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        color: {
            type: String,
            trim: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

ProjectSchema.index({tenant: 1, workspaceId: 1, slug: 1}, {unique: true});

ProjectSchema.pre('find', function () {
    this.populate('tenant', 'name')
    this.populate('owner', 'fullName email')
});

ProjectSchema.pre('findOne', function () {
    this.populate('tenant', 'name')
    this.populate('owner', 'fullName email')
});

ProjectSchema.plugin(tenantQueryPlugin)

const ProjectModel: Model<ProjectType> =
    mongoose.models.Project ??
    mongoose.model<ProjectType>("Project", ProjectSchema);

export default ProjectModel;