import * as TaskRepo from "@/repositories/task.repo.js";
import * as BoardRepo from "@/repositories/board.repo.js";
import * as WorkspaceRepo from "@/repositories/workspace.repo.js";
import * as WorkspaceMemberRepo from "@/repositories/workspace-member.repo.js";
import {AppError} from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import type {
  AssignedTaskSummary,
  PersonalTasksSummary,
} from "@/types/dashboard.js";
import type {TaskDocument} from "@/types/task.js";
import type {Request} from "express";

const startOfDay = (date: Date) =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));

const startOfWeek = (date: Date) => {
  const day = startOfDay(date);
  const offset = (day.getUTCDay() + 6) % 7;
  day.setUTCDate(day.getUTCDate() - offset);
  return day;
};

const toSummary = (
  task: TaskDocument,
  workspaceNames: Map<string, string>,
  boardNames: Map<string, string>,
): AssignedTaskSummary => {
  const workspaceId = task.workspaceId.toString();
  const boardId = task.boardId.toString();

  return {
    _id: task._id.toString(),
    workspaceId,
    workspaceName: workspaceNames.get(workspaceId) ?? "Workspace",
    boardId,
    boardName: boardNames.get(boardId) ?? "Board",
    title: task.title,
    priority: task.priority,
    status: task.status,
    dueDate: task.dueDate ? new Date(task.dueDate).toISOString() : null,
  };
};

const byDueDate = (a: AssignedTaskSummary, b: AssignedTaskSummary) => {
  if (!a.dueDate && !b.dueDate) {
    return a.title.localeCompare(b.title);
  }
  if (!a.dueDate) {
    return 1;
  }
  if (!b.dueDate) {
    return -1;
  }

  return (
    new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime() ||
    a.title.localeCompare(b.title)
  );
};

export const getPersonalTasks = async (
  req: Request,
): Promise<PersonalTasksSummary> => {
  const userId = req.authInfo?.userId;

  if (!userId) {
    throw new AppError(ResponseStatus.UNAUTHORIZED, "User not authenticated");
  }

  const memberships =
    await WorkspaceMemberRepo.findActiveWorkspaceMembershipsByUser(userId);
  const workspaceIds = memberships.map((member) => member.workspaceId.toString());

  if (workspaceIds.length === 0) {
    return {
      counts: {
        assigned: 0,
        dueToday: 0,
        overdue: 0,
        completedThisWeek: 0,
      },
      groups: {dueToday: [], overdue: [], upcoming: []},
    };
  }

  const [tasks, workspaces] = await Promise.all([
    TaskRepo.findTasksAssignedToUser(userId, workspaceIds),
    WorkspaceRepo.findWorkspacesByIds(workspaceIds),
  ]);
  const boards = await BoardRepo.findBoardsByIds(
    tasks.map((task) => task.boardId.toString()),
  );

  const workspaceNames = new Map(
    workspaces.map((workspace) => [workspace._id.toString(), workspace.name]),
  );
  const boardNames = new Map(
    boards.map((board) => [board._id.toString(), board.name]),
  );
  const summaries = tasks.map((task) =>
    toSummary(task, workspaceNames, boardNames),
  );

  const today = startOfDay(new Date());
  const tomorrow = new Date(today);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const weekStart = startOfWeek(today);
  const openTasks = summaries.filter((task) => task.status !== "completed");

  const overdue = openTasks
    .filter((task) => task.dueDate && new Date(task.dueDate) < today)
    .sort(byDueDate);
  const dueToday = openTasks
    .filter(
      (task) =>
        task.dueDate &&
        new Date(task.dueDate) >= today &&
        new Date(task.dueDate) < tomorrow,
    )
    .sort(byDueDate);
  const upcoming = openTasks
    .filter((task) => task.dueDate && new Date(task.dueDate) >= tomorrow)
    .sort(byDueDate);
  const completedThisWeek = tasks.filter(
    (task) =>
      task.status === "completed" &&
      task.updatedAt &&
      new Date(task.updatedAt) >= weekStart,
  ).length;

  return {
    counts: {
      assigned: openTasks.length,
      dueToday: dueToday.length,
      overdue: overdue.length,
      completedThisWeek,
    },
    groups: {dueToday, overdue, upcoming},
  };
};
