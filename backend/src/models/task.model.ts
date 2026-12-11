import {BOARD_COLUMN_STATUSES} from "@/types/board.js";
import {TASK_PRIORITIES, type TaskType} from "@/types/task.js";
import mongoose, {Model, Schema} from "mongoose";
import {tenantQueryPlugin} from "@/plugin/tenantQueryPlugin.js";

const TaskSchema = new Schema<TaskType>(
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
        boardId: {
            type: Schema.Types.ObjectId,
            ref: "Board",
            required: true,
        },
        columnId: {
            type: Schema.Types.ObjectId,
            ref: "BoardColumn",
            required: true,
        },
        title: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            trim: true,
        },
        status: {
            type: String,
            enum: BOARD_COLUMN_STATUSES,
            required: true,
        },
        priority: {
            type: String,
            enum: TASK_PRIORITIES,
            default: "medium",
        },
        assignee: {
            type: Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
        dueDate: {
            type: Date,
            default: null,
        },
        createdBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        position: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    },
);

TaskSchema.index({tenant: 1, boardId: 1, columnId: 1, position: 1});

TaskSchema.plugin(tenantQueryPlugin);

const TaskModel: Model<TaskType> =
    mongoose.models.Task ?? mongoose.model<TaskType>("Task", TaskSchema);

export default TaskModel;
