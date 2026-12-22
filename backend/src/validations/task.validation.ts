import z from "zod";
import {TASK_PRIORITIES} from "@/types/task.js";

export const createTaskSchema = z.object({
    title: z.string().trim().min(1, "Task title is required"),
    description: z.string().trim().optional(),
    columnId: z.string().trim().min(1, "Column id is required"),
    priority: z.enum(TASK_PRIORITIES).optional(),
    assignee: z.string().trim().min(1).optional(),
    dueDate: z.coerce.date().optional(),
});

export type createTaskPayloadType = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z.object({
    title: z.string().trim().min(1, "Task title is required").optional(),
    description: z.string().trim().optional(),
    columnId: z.string().trim().min(1, "Column id is required").optional(),
    position: z.number().int().min(0).optional(),
    priority: z.enum(TASK_PRIORITIES).optional(),
    assignee: z.string().trim().min(1).optional(),
    dueDate: z.coerce.date().optional(),
});

export type updateTaskPayloadType = z.infer<typeof updateTaskSchema>;
