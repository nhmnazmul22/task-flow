import type {BoardType} from "@/types/board.js";
import mongoose, {Model, Schema} from "mongoose";
import {tenantQueryPlugin} from "@/plugin/tenantQueryPlugin.js";

const BoardSchema = new Schema<BoardType>(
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
        columns: {
            type: [{
                id: {
                    type: String,
                    required: true,
                },
                title: {
                    type: String,
                    required: true,
                },
                status: {
                    type: String,
                    enum: ["backlog", "task", "inProgress", "QA", "completed"],
                    required: true,
                },
                cards: {
                    type: [String],
                    default: [],
                },
                position: {
                    type: Number,
                    default: 0,
                },
            }],
            default: [],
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

BoardSchema.index({tenant: 1, workspaceId: 1, name: 1}, {unique: true});

BoardSchema.plugin(tenantQueryPlugin)

const BoardModel: Model<BoardType> =
    mongoose.models.Board ??
    mongoose.model<BoardType>("Board", BoardSchema);

export default BoardModel;