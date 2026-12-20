import TaskModel from "@/models/task.model.js";
import type {TaskDocument, TaskType} from "@/types/task.js";
import type {ClientSession} from "mongoose";

export const createTask = async (
    data: TaskType,
    session?: ClientSession,
): Promise<TaskDocument | null> => {
    if (session) {
        const [task] = await TaskModel.create([data], {session});
        return task as TaskDocument;
    }

    return await TaskModel.create(data);
};

export const findTasksAssignedToUser = async (
    userId: string,
    workspaceIds: string[],
): Promise<TaskDocument[]> => {
    if (workspaceIds.length === 0) {
        return [];
    }

    return await TaskModel.find({
        assignee: userId,
        workspaceId: {$in: workspaceIds},
    }).exec();
};

export const countTasksByBoardIds = async (
    boardIds: string[],
    completedOnly = false,
): Promise<number> => {
    if (boardIds.length === 0) {
        return 0;
    }

    const query: Record<string, unknown> = {boardId: {$in: boardIds}};
    if (completedOnly) {
        query.status = "completed";
    }

    return await TaskModel.countDocuments(query).exec();
};

export const findTasksByBoard = async (
    boardId: string,
    columnId?: string,
): Promise<TaskDocument[]> => {
    const query = columnId ? {boardId, columnId} : {boardId};

    return await TaskModel.find(query).sort({position: 1}).exec();
};

export const findTaskById = async (taskId: string): Promise<TaskDocument | null> => {
    return await TaskModel.findById(taskId).exec();
};

export const updateTask = async (
    taskId: string,
    data: Partial<TaskType>,
): Promise<TaskDocument | null> => {
    return await TaskModel.findByIdAndUpdate(taskId, data, {
        returnDocument: "after",
        new: true,
    }).exec();
};

export const deleteTask = async (taskId: string): Promise<TaskDocument | null> => {
    return await TaskModel.findByIdAndDelete(taskId).exec();
};
