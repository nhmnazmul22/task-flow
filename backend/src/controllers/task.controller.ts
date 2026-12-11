import * as TaskService from "@/services/task.service.js";
import ResponseStatus from "@/config/status.js";
import type {Request, Response} from "express";

export const getBoardTasks = async (req: Request, res: Response) => {
    const result = await TaskService.getBoardTasks(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Tasks fetched successfully",
        data: result,
    });
};

export const getTask = async (req: Request, res: Response) => {
    const result = await TaskService.getTask(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Task fetched successfully",
        data: result,
    });
};

export const createTask = async (req: Request, res: Response) => {
    const result = await TaskService.createTask(req);

    return res.status(ResponseStatus.CREATED).json({
        success: true,
        message: "Task created successfully",
        data: result,
    });
};

export const updateTask = async (req: Request, res: Response) => {
    const result = await TaskService.updateTask(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Task updated successfully",
        data: result,
    });
};

export const deleteTask = async (req: Request, res: Response) => {
    await TaskService.deleteTask(req);

    return res.status(ResponseStatus.NO_CONTENT).send();
};
