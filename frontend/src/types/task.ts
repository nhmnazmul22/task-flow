export const TASK_PRIORITIES = ["low", "medium", "high", "urgent"] as const;

export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export type Task = {
  _id: string;
  tenant: string;
  workspaceId: string;
  boardId: string;
  columnId: string;
  title: string;
  description?: string;
  status: string;
  priority: TaskPriority;
  assignee?: string | null;
  dueDate?: string | null;
  createdBy: string;
  position: number;
  createdAt?: string;
  updatedAt?: string;
};

export type TaskPayload = {
  title: string;
  description?: string;
  columnId: string;
  priority?: TaskPriority;
  assignee?: string;
  dueDate?: string;
};

export type UpdateTaskPayload = Partial<TaskPayload> & {
  position?: number;
};

export const priorityLabels: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const priorityVariants: Record<
  TaskPriority,
  "neutral" | "info" | "warning" | "danger"
> = {
  low: "neutral",
  medium: "info",
  high: "warning",
  urgent: "danger",
};
