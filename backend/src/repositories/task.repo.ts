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
