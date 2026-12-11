import z from "zod";
import { TASK_PRIORITIES } from "@/types/task";

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Task title is required"),
  description: z.string().trim().optional(),
  columnId: z.string().trim().min(1, "Column is required"),
  priority: z.enum(TASK_PRIORITIES),
  assignee: z.string().trim().optional(),
  dueDate: z.string().trim().optional(),
});

export type TaskFormData = z.infer<typeof taskSchema>;
