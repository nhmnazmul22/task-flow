import * as TaskRepo from "@/repositories/task.repo.js";
import * as BoardRepo from "@/repositories/board.repo.js";
import * as BoardColumnRepo from "@/repositories/board-column.repo.js";
import {AppError} from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import {getTenantId} from "@/lib/asyncStore.js";
import type {TaskDocument} from "@/types/task.js";
import {WorkspaceMemberRoleEnum} from "@/types/workspace.js";
import type {Request} from "express";

const taskManagerRoles = [
    WorkspaceMemberRoleEnum.OWNER,
    WorkspaceMemberRoleEnum.ADMIN,
    WorkspaceMemberRoleEnum.PROJECT_MANAGER,
    WorkspaceMemberRoleEnum.QUALITY_ASSURANCE,
];

const findBoardInWorkspaceOrThrow = async (req: Request) => {
    const workspaceId = req.params.id as string;
    const boardId = req.params.boardId as string;

    if (!workspaceId || !boardId) {
        throw new AppError(ResponseStatus.BAD_REQUEST, "Workspace and board ids are required");
    }

    const board = await BoardRepo.findBoardById(boardId);

    if (!board || board.workspaceId.toString() !== workspaceId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Board not found");
    }

    return board;
};

const findColumnInBoardOrThrow = async (boardId: string, columnId?: string) => {
    if (!columnId) {
        throw new AppError(ResponseStatus.BAD_REQUEST, "Column id is required");
    }

    const column = await BoardColumnRepo.findColumnById(columnId);

    if (!column || column.boardId.toString() !== boardId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Column not found");
    }

    return column;
};

const findTaskInBoardOrThrow = async (
    boardId: string,
    taskId?: string,
): Promise<TaskDocument> => {
    if (!taskId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Task not found");
    }

    const task = await TaskRepo.findTaskById(taskId);

    if (!task || task.boardId.toString() !== boardId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Task not found");
    }

    return task;
};

export const getBoardTasks = async (req: Request) => {
    const board = await findBoardInWorkspaceOrThrow(req);
    const columnId = req.query.columnId as string | undefined;

    return await TaskRepo.findTasksByBoard(board._id.toString(), columnId);
};

export const getTask = async (req: Request) => {
    const board = await findBoardInWorkspaceOrThrow(req);

    return await findTaskInBoardOrThrow(board._id.toString(), req.params.taskId as string);
};

export const createTask = async (req: Request) => {
    const board = await findBoardInWorkspaceOrThrow(req);
    const column = await findColumnInBoardOrThrow(
        board._id.toString(),
        req.body.columnId,
    );
    const boardId = board._id.toString();
    const columnId = column._id.toString();

    const columnTasks = await TaskRepo.findTasksByBoard(boardId, columnId);

    const task = await TaskRepo.createTask({
        tenant: getTenantId(),
        workspaceId: req.params.id as string,
        boardId,
        columnId,
        title: req.body.title,
        description: req.body.description,
        status: column.status,
        priority: req.body.priority ?? "medium",
        assignee: req.body.assignee ?? null,
        dueDate: req.body.dueDate ?? null,
        createdBy: req.authInfo?.userId as string,
        position: columnTasks.length,
    });

    if (!task) {
        throw new AppError(
            ResponseStatus.INTERNAL_SERVER_ERROR,
            "Task create failed",
        );
    }

    await BoardColumnRepo.addCardToColumn(columnId, task._id.toString());

    return task;
};

export const updateTask = async (req: Request) => {
    const board = await findBoardInWorkspaceOrThrow(req);
    const boardId = board._id.toString();
    const task = await findTaskInBoardOrThrow(boardId, req.params.taskId as string);

    const member = req.workspaceMember;
    const isManager = Boolean(member && taskManagerRoles.includes(member.role));
    const isColumnMoveOnly = Object.keys(req.body).every(
        (key) => key === "columnId",
    );
    const isAssigned = Boolean(
        member && task.assignee?.toString() === member.userId,
    );

    if (!isManager && !isColumnMoveOnly && !isAssigned) {
        throw new AppError(
            ResponseStatus.FORBIDDEN,
            "Only the assignee or a board manager can edit this task",
        );
    }

    const currentColumnId = task.columnId.toString();
    const targetColumnId = req.body.columnId as string | undefined;

    const updateData: Record<string, unknown> = {
        title: req.body.title,
        description: req.body.description,
        priority: req.body.priority,
        assignee: req.body.assignee,
        dueDate: req.body.dueDate,
    };

    if (targetColumnId && targetColumnId !== currentColumnId) {
        const targetColumn = await findColumnInBoardOrThrow(boardId, targetColumnId);
        const targetPosition = (
            await TaskRepo.findTasksByBoard(boardId, targetColumnId)
        ).length;

        await BoardColumnRepo.removeCardFromColumn(currentColumnId, task._id.toString());
        await BoardColumnRepo.addCardToColumn(targetColumnId, task._id.toString());

        updateData.columnId = targetColumnId;
        updateData.status = targetColumn.status;
        updateData.position = targetPosition;
    }

    const updatedTask = await TaskRepo.updateTask(task._id.toString(), updateData);

    if (!updatedTask) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Task not found");
    }

    return updatedTask;
};

export const deleteTask = async (req: Request) => {
    const board = await findBoardInWorkspaceOrThrow(req);
    const task = await findTaskInBoardOrThrow(
        board._id.toString(),
        req.params.taskId as string,
    );

    await BoardColumnRepo.removeCardFromColumn(task.columnId.toString(), task._id.toString());
    await TaskRepo.deleteTask(task._id.toString());

    return null;
};
