import * as BoardRepo from "@/repositories/board.repo.js";
import * as BoardColumnRepo from "@/repositories/board-column.repo.js";
import * as WorkspaceRepo from "@/repositories/workspace.repo.js";
import * as WorkspaceMemberRepo from "@/repositories/workspace-member.repo.js";
import {AppError} from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import type {Request} from "express";
import type {createBoardPayloadType, updateBoardPayloadType} from "@/validations/board.validation.js";
import type {BoardType, BoardColumnType} from "@/types/board.js";

const findBoardOrThrow = async (boardId?: string): Promise<BoardType> => {
    if (!boardId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Board id not found.");
    }

    const board = await BoardRepo.findBoardById(boardId);

    if (!board) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Board not found.");
    }

    return board;
};

const findBoardByWorkspaceOrThrow = async (workspaceId?: string): Promise<BoardType> => {
    if (!workspaceId) {
        throw new AppError(ResponseStatus.BAD_REQUEST, "Workspace id is required.");
    }

    const board = (await BoardRepo.findBoardByWorkspace(workspaceId))[0];

    if (!board) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Board not found in this workspace.");
    }

    return board;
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

export const createBoard = async (req: any) => {
    const payload = req.body;
    const workspaceId = req.params.workspaceId;

    const workspace = await WorkspaceRepo.findWorkspaceByQuery({_id: workspaceId});

    if (!workspace) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Workspace not found.");
    }

    checkBoardPermission(req);

    const board = await BoardRepo.createBoard({
        tenant: req.authInfo?.tenantId as string,
        workspaceId,
        name: payload.name,
    } as BoardType);

    if (!board) {
        throw new AppError(ResponseStatus.INTERNAL_SERVER_ERROR, "Board create failed.");
    }

    // Create default columns
    const defaultColumns: BoardColumnType[] = [
        { id: `${board._id}-backlog`, title: "backlog", status: "backlog", cards: [], position: 0 },
        { id: `${board._id}-task`, title: "task", status: "task", cards: [], position: 1 },
        { id: `${board._id}-inProgress`, title: "inProgress", status: "inProgress", cards: [], position: 2 },
        { id: `${board._id}-QA`, title: "QA", status: "QA", cards: [], position: 3 },
        { id: `${board._id}-completed`, title: "completed", status: "completed", cards: [], position: 4 },
    ];

    await BoardColumnRepo.bulkCreateColumns(board._id, defaultColumns);

    return board;
};

export const updateBoard = async (req: any) => {
    const boardId = req.params.boardId;

    const board = await findBoardOrThrow(boardId);

    checkBoardPermission(req);

    const updatedBoard = await BoardRepo.updateBoard(boardId, {
        name: req.body.name,
        isActive: req.body.isActive,
    } as Partial<BoardType>);

    return updatedBoard;
};

export const deleteBoard = async (req: any) => {
    const boardId = req.params.boardId;

    const board = await findBoardOrThrow(boardId);

    checkBoardPermission(req);

    // Check if board has columns with cards
    const columns = await BoardColumnRepo.findColumnsByBoard(boardId);

    if (columns.some((column) => column.cards.length > 0)) {
        throw new AppError(
            ResponseStatus.CONFLICT,
            "Cannot delete board with columns that have cards.",
        );
    }

    return await BoardRepo.deleteBoard(boardId);
};

export const reorderColumns = async (columnIds: string[]) => {
    const repo = await import("/mnt/d/Web-developement/Full-stack/task-flow/backend/src/repositories/board.repo.js");
    return (repo as any).reorderColumns(columnIds);
};