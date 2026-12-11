import type { User } from "@/types/auth";
import type { Board, BoardColumn } from "@/types/board";
import type { Invitation } from "@/types/invitation";
import type { Project } from "@/types/project";
import type { Task } from "@/types/task";
import type { Workspace, WorkspaceMember } from "@/types/workspace";

export const USER_ID = "user-1";
export const TEAMMATE_ID = "user-2";
export const WORKSPACE_ID = "workspace-1";
export const PROJECT_ID = "project-1";
export const BOARD_ID = "board-1";
export const TASK_ID = "task-1";

const TENANT_ID = "tenant-1";
const FUTURE_DATE = "2030-01-01T00:00:00.000Z";

export const testUser: User = {
  _id: USER_ID,
  fullName: "Ada Lovelace",
  email: "ada@example.com",
  role: "user",
  tenantId: TENANT_ID,
  isVerified: true,
};

export const teammateUser: User = {
  _id: TEAMMATE_ID,
  fullName: "Grace Hopper",
  email: "grace@example.com",
  role: "user",
  tenantId: TENANT_ID,
  isVerified: true,
};

export const workspace: Workspace = {
  _id: WORKSPACE_ID,
  name: "Acme",
  slug: "acme",
  owner: USER_ID,
  tenant: TENANT_ID,
  createdAt: FUTURE_DATE,
};

export const ownerMember: WorkspaceMember = {
  _id: "member-1",
  workspaceId: WORKSPACE_ID,
  userId: {
    _id: testUser._id,
    fullName: testUser.fullName,
    email: testUser.email,
  },
  role: "owner",
  isActive: true,
};

export const developerMember: WorkspaceMember = {
  _id: "member-2",
  workspaceId: WORKSPACE_ID,
  userId: {
    _id: teammateUser._id,
    fullName: teammateUser.fullName,
    email: teammateUser.email,
  },
  role: "developer",
  isActive: true,
};

export const project: Project = {
  _id: PROJECT_ID,
  tenant: TENANT_ID,
  workspaceId: WORKSPACE_ID,
  name: "Website redesign",
  slug: "website-redesign",
  owner: USER_ID,
  isActive: true,
  createdAt: FUTURE_DATE,
};

export const board: Board = {
  _id: BOARD_ID,
  tenant: TENANT_ID,
  workspaceId: WORKSPACE_ID,
  name: "Sprint board",
  isActive: true,
  createdAt: FUTURE_DATE,
};

const createColumn = (
  id: string,
  title: string,
  status: BoardColumn["status"],
  position: number,
  cards: string[] = [],
): BoardColumn => ({
  _id: id,
  tenant: TENANT_ID,
  boardId: BOARD_ID,
  title,
  status,
  position,
  cards,
});

export const backlogColumn = createColumn(
  "column-backlog",
  "Backlog",
  "backlog",
  0,
  [TASK_ID],
);
export const todoColumn = createColumn("column-todo", "To do", "task", 1);
export const inProgressColumn = createColumn(
  "column-progress",
  "In progress",
  "inProgress",
  2,
);
export const qaColumn = createColumn("column-qa", "QA", "QA", 3);
export const doneColumn = createColumn("column-done", "Done", "completed", 4);

export const columns = [
  backlogColumn,
  todoColumn,
  inProgressColumn,
  qaColumn,
  doneColumn,
];

export const task: Task = {
  _id: TASK_ID,
  tenant: TENANT_ID,
  workspaceId: WORKSPACE_ID,
  boardId: BOARD_ID,
  columnId: backlogColumn._id,
  title: "Fix login redirect",
  description: "The redirect loops after login.",
  status: "backlog",
  priority: "high",
  assignee: null,
  dueDate: null,
  createdBy: USER_ID,
  position: 0,
};

export const invitation: Invitation = {
  _id: "invitation-1",
  tenant: TENANT_ID,
  workspace: WORKSPACE_ID,
  email: testUser.email,
  role: "member",
  invitedBy: USER_ID,
  expiresAt: FUTURE_DATE,
  acceptedAt: null,
};
