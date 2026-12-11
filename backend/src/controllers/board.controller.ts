import * as BoardService from "@/services/board.service.js";
import ResponseStatus from "@/config/status.js";
import type {Request, Response} from "express";

export const createBoard = async (req: Request, res: Response) => {
    const result = await BoardService.createBoard(req);

    return res.status(ResponseStatus.CREATED).json({
        success: true,
        message: "Board created successfully",
        data: result,
    });
};

export const getWorkspaceBoards = async (req: Request, res: Response) => {
    const result = await BoardService.getWorkspaceBoards(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Boards fetched successfully",
        data: result,
    });
};

export const getBoard = async (req: Request, res: Response) => {
    const result = await BoardService.getBoard(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Board fetched successfully",
        data: result,
    });
};

export const updateBoard = async (req: Request, res: Response) => {
    const result = await BoardService.updateBoard(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Board updated successfully",
        data: result,
    });
};

export const deleteBoard = async (req: Request, res: Response) => {
    await BoardService.deleteBoard(req);

    return res.status(ResponseStatus.NO_CONTENT).send();
};
