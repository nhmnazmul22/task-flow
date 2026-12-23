import * as BoardRepo from "@/repositories/board.repo.js";
import * as BoardColumnRepo from "@/repositories/board-column.repo.js";
import {AppError} from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import {getTenantId} from "@/lib/asyncStore.js";
import {normalizeColumnTitle} from "@/types/board.js";
import type {BoardColumnDocument} from "@/types/board.js";
import type {Request} from "express";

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

const findColumnInBoardOrThrow = async (
    boardId: string,
    columnId?: string,
): Promise<BoardColumnDocument> => {
    if (!columnId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Column not found");
    }

    const column = await BoardColumnRepo.findColumnById(columnId);

    if (!column || column.boardId.toString() !== boardId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Column not found");
    }

    return column;
};

export const getBoardColumns = async (req: Request) => {
    const board = await findBoardInWorkspaceOrThrow(req);
    const columns = await BoardColumnRepo.findColumnsByBoard(board._id.toString());

    return columns.map((column) => ({
        ...column.toObject(),
        title: normalizeColumnTitle(column.title),
    }));
};

export const createColumn = async (req: Request) => {
    const board = await findBoardInWorkspaceOrThrow(req);
    const boardId = board._id.toString();
    const {title, status} = req.body;

    const existingColumn = await BoardColumnRepo.findColumnByQuery({boardId, status});

    if (existingColumn) {
        throw new AppError(
            ResponseStatus.CONFLICT,
            "A column with this status already exists on the board",
        );
    }

    const columns = await BoardColumnRepo.findColumnsByBoard(boardId);

    const [column] = await BoardColumnRepo.createColumns([
        {
            tenant: getTenantId(),
            boardId,
            title: normalizeColumnTitle(title),
            status,
            cards: [],
            position: columns.length,
        },
    ]);

    return column;
};

export const updateColumn = async (req: Request) => {
    const board = await findBoardInWorkspaceOrThrow(req);
    const boardId = board._id.toString();
    const column = await findColumnInBoardOrThrow(boardId, req.params.columnId as string);
    const {title, status} = req.body;

    if (status && status !== column.status) {
        const existingColumn = await BoardColumnRepo.findColumnByQuery({boardId, status});

        if (existingColumn) {
            throw new AppError(
                ResponseStatus.CONFLICT,
                "A column with this status already exists on the board",
            );
        }
    }

    const updatedColumn = await BoardColumnRepo.updateColumn(
        column._id.toString(),
        {
            ...(title ? {title: normalizeColumnTitle(title)} : {}),
            status,
        },
    );

    if (!updatedColumn) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Column not found");
    }

    return updatedColumn;
};

export const deleteColumn = async (req: Request) => {
    const board = await findBoardInWorkspaceOrThrow(req);
    const column = await findColumnInBoardOrThrow(board._id.toString(), req.params.columnId as string);

    if (column.cards.length > 0) {
        throw new AppError(
            ResponseStatus.CONFLICT,
            "Cannot delete a column that has cards",
        );
    }

    await BoardColumnRepo.deleteColumn(column._id.toString());

    return null;
};

export const reorderBoardColumns = async (req: Request) => {
    const board = await findBoardInWorkspaceOrThrow(req);
    const boardId = board._id.toString();
    const columnIds: string[] = req.body.columnIds;

    const columns = await BoardColumnRepo.findColumnsByBoard(boardId);
    const boardColumnIds = new Set(columns.map((column) => column._id.toString()));

    const uniqueColumnIds = new Set(columnIds);
    const isValidOrder =
        uniqueColumnIds.size === columnIds.length &&
        columnIds.length === boardColumnIds.size &&
        columnIds.every((columnId) => boardColumnIds.has(columnId));

    if (!isValidOrder) {
        throw new AppError(
            ResponseStatus.BAD_REQUEST,
            "Column ids must match the columns of this board",
        );
    }

    return await BoardColumnRepo.reorderColumns(boardId, columnIds);
};
