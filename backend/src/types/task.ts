import type {HydratedDocument, Schema} from "mongoose";
import type {BoardColumnStatus} from "@/types/board.js";

export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export interface TaskType {
    tenant: string | typeof Schema.Types.ObjectId;
    workspaceId: string | typeof Schema.Types.ObjectId;
    boardId: string | typeof Schema.Types.ObjectId;
    columnId: string | typeof Schema.Types.ObjectId;
    title: string;
    description?: string;
    status: BoardColumnStatus;
    priority: TaskPriority;
    assignee?: string | typeof Schema.Types.ObjectId | null;
    dueDate?: Date | null;
    createdBy: string | typeof Schema.Types.ObjectId;
    position: number;
    createdAt?: Date;
    updatedAt?: Date;
}

export type TaskDocument = HydratedDocument<TaskType>;
