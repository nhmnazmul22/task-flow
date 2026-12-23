export const BOARD_COLUMN_STATUSES = [
  "backlog",
  "task",
  "inProgress",
  "QA",
  "completed",
] as const;

export type BoardColumnStatus = (typeof BOARD_COLUMN_STATUSES)[number];

export type Board = {
  _id: string;
  tenant: string;
  workspaceId: string;
  name: string;
  projectId?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type BoardColumn = {
  _id: string;
  tenant: string;
  boardId: string;
  title: string;
  status: BoardColumnStatus;
  cards: string[];
  position: number;
  createdAt?: string;
  updatedAt?: string;
};

export type BoardWithColumns = Board & {
  columns: BoardColumn[];
};

export type BoardPayload = {
  name: string;
  projectId?: string | null;
};

export type BoardColumnPayload = {
  title: string;
  status: BoardColumnStatus;
};

export const columnStatusLabels: Record<BoardColumnStatus, string> = {
  backlog: "Backlog",
  task: "Task",
  inProgress: "In progress",
  QA: "QA",
  completed: "Completed",
};
