import type {TaskPriority} from "@/types/task.js";

export type AssignedTaskSummary = {
    _id: string;
    workspaceId: string;
    workspaceName: string;
    boardId: string;
    boardName: string;
    title: string;
    priority: TaskPriority;
    status: string;
    dueDate?: string | null;
};

export type PersonalTasksSummary = {
    counts: {
        assigned: number;
        dueToday: number;
        overdue: number;
        completedThisWeek: number;
    };
    groups: {
        dueToday: AssignedTaskSummary[];
        overdue: AssignedTaskSummary[];
        upcoming: AssignedTaskSummary[];
    };
};
