import * as BoardRepo from "@/repositories/board.repo.js";
import * as BoardColumnRepo from "@/repositories/board-column.repo.js";
import * as ProjectRepo from "@/repositories/project.repo.js";
import * as WorkspaceRepo from "@/repositories/workspace.repo.js";
import {AppError} from "@/errors/appError.js";
import ResponseStatus from "@/config/status.js";
import {getTenantId} from "@/lib/asyncStore.js";
import {BOARD_COLUMN_STATUSES, normalizeColumnTitle} from "@/types/board.js";
import type {BoardDocument} from "@/types/board.js";
import type {Request} from "express";

const findWorkspaceOrThrow = async (workspaceId?: string) => {
    if (!workspaceId) {
        throw new AppError(ResponseStatus.BAD_REQUEST, "Workspace id is required");
    }

    const workspace = await WorkspaceRepo.findWorkspaceByQuery({_id: workspaceId});

    if (!workspace) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Workspace not found");
    }

    return workspace;
};

const findProjectInWorkspaceOrThrow = async (
    workspaceId: string,
    projectId?: string | null,
) => {
    if (!projectId) {
        return null;
    }

    const project = await ProjectRepo.findProjectByQuery({_id: projectId});

    if (!project || project.workspaceId.toString() !== workspaceId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Project not found");
    }

    return project;
};

const findBoardInWorkspaceOrThrow = async (
    workspaceId: string,
    boardId?: string,
): Promise<BoardDocument> => {
    if (!boardId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Board not found");
    }

    const board = await BoardRepo.findBoardById(boardId);

    if (!board || board.workspaceId.toString() !== workspaceId) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Board not found");
    }

    return board;
};

export const createBoard = async (req: Request) => {
    const workspaceId = req.params.id as string;
    const {name, projectId} = req.body;

    await findWorkspaceOrThrow(workspaceId);
    await findProjectInWorkspaceOrThrow(workspaceId, projectId);

    const existingBoard = await BoardRepo.findBoardByQuery({workspaceId, name});

    if (existingBoard) {
        throw new AppError(
            ResponseStatus.CONFLICT,
            "A board with this name already exists in the workspace",
        );
    }

    const board = await BoardRepo.createBoard({
        tenant: getTenantId(),
        workspaceId,
        name,
        ...(projectId ? {projectId} : {}),
    });

    if (!board) {
        throw new AppError(
            ResponseStatus.INTERNAL_SERVER_ERROR,
            "Board create failed",
        );
    }

    const columns = await BoardColumnRepo.createColumns(
        BOARD_COLUMN_STATUSES.map((status, position) => ({
            tenant: getTenantId(),
            boardId: board._id.toString(),
            title: normalizeColumnTitle(status),
            status,
            cards: [],
            position,
        })),
    );

    return {...board.toObject(), columns};
};

export const getWorkspaceBoards = async (req: Request) => {
    const workspaceId = req.params.id as string;

    await findWorkspaceOrThrow(workspaceId);

    return await BoardRepo.findBoardsByWorkspace(workspaceId);
};

export const getBoard = async (req: Request) => {
    const workspaceId = req.params.id as string;
    const board = await findBoardInWorkspaceOrThrow(workspaceId, req.params.boardId as string);

    const columns = await BoardColumnRepo.findColumnsByBoard(board._id.toString());

    return {
        ...board.toObject(),
        columns: columns.map((column) => ({
            ...column.toObject(),
            title: normalizeColumnTitle(column.title),
        })),
    };
};

export const updateBoard = async (req: Request) => {
    const workspaceId = req.params.id as string;
    const board = await findBoardInWorkspaceOrThrow(workspaceId, req.params.boardId as string);

    if ("projectId" in req.body) {
        await findProjectInWorkspaceOrThrow(workspaceId, req.body.projectId);
    }

    const updatedBoard = await BoardRepo.updateBoard(board._id.toString(), req.body);

    if (!updatedBoard) {
        throw new AppError(ResponseStatus.NOT_FOUND, "Board not found");
    }

    return updatedBoard;
};

export const deleteBoard = async (req: Request) => {
    const workspaceId = req.params.id as string;
    const board = await findBoardInWorkspaceOrThrow(workspaceId, req.params.boardId as string);

    const columns = await BoardColumnRepo.findColumnsByBoard(board._id.toString());

    if (columns.some((column) => column.cards.length > 0)) {
        throw new AppError(
            ResponseStatus.CONFLICT,
            "Cannot delete a board that has cards in its columns",
        );
    }

    await BoardColumnRepo.deleteColumnsByBoard(board._id.toString());
    await BoardRepo.deleteBoard(board._id.toString());

    return null;
};
