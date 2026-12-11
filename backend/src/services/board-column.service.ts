import * as BoardColumnRepo from "@/repositories/board-column.repo.js";
import * as BoardRepo from "@/repositories/board.repo.js";
import * as WorkspaceRepo from "@/repositories/workspace.repo.js";
import * as WorkspaceMemberRepo from "@/repositories/workspace-member.repo.js";
import {AppError} from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import type {Request} from "express";
import type {createBoardColumnPayloadType, updateBoardColumnPayloadType} from "@/validations/board.validation.js";

const findColumnOrThrow = async (columnId?: string): Promise<BoardColumnType> => {
    if (!columnId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Column id not found.");
    }

    const column = await BoardColumnRepo.findColumnById(columnId);

    if (!column) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Column not found.");
    }

    return column;
};

const checkBoardPermission = (req: any) => {
    const requester = req.workspaceMember;

    if (!requester) {
        throw new AppError(ResponseStatus.FORBIDDEN, "Workspace member info not found.");
    }

    const allowedRoles = ["owner", "admin"];

    if (!allowedRoles.includes(requester.role)) {
        throw new AppError(ResponseStatus.FORBIDDEN, "Only workspace owner or admin can perform this action.");
    }
};

export const createColumns = async (req: any) => {
    const boardId = req.params.boardId;

    const board = await BoardRepo.findBoardById(boardId);

    if (!board) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Board not found.");
    }

    checkBoardPermission(req);

    const {columns} = req.body;

    const createdColumns = await BoardColumnRepo.bulkCreateColumns(boardId, columns);

    return createdColumns;
};

export const updateColumn = async (req: any) => {
    const columnId = req.params.columnId;

    const column = await findColumnOrThrow(columnId);

    checkBoardPermission(req);

    const updatedColumn = await BoardColumnRepo.updateColumn(columnId, {
        title: req.body.title,
        status: req.body.status,
    });

    return updatedColumn;
};

export const deleteColumn = async (req: any) => {
    const columnId = req.params.columnId;

    const column = await findColumnOrThrow(columnId);

    checkBoardPermission(req);

    return await BoardColumnRepo.deleteColumn(columnId);
};