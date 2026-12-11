import * as BoardService from "@/services/board.service.js";
import * as BoardColumnService from "@/services/board-column.service.js";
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

export const updateBoard = async (req: Request, res: Response) => {
    const result = await BoardService.updateBoard(req);

    return res.status(200).json({
        success: true,
        message: "Board updated successfully",
        data: result,
    });
};

export const deleteBoard = async (req: Request, res: Response) => {
    const result = await BoardService.deleteBoard(req);

    return res.status(ResponseStatus.NO_CONTENT).json({
        success: true,
        message: "Board deleted successfully",
        data: result,
    });
};

export const reorderColumns = async (req: Request, res: Response) => {
    const result = await BoardService.reorderColumns(req.body);

    return res.status(200).json({
        success: true,
        message: "Columns reordered successfully",
        data: result,
    });
};

export const createColumns = async (req: Request, res: Response) => {
    const result = await BoardColumnService.createColumns(req);

    return res.status(ResponseStatus.CREATED).json({
        success: true,
        message: "Columns created successfully",
        data: result,
    });
};

export const updateColumn = async (req: Request, res: Response) => {
    const result = await BoardColumnService.updateColumn(req);

    return res.status(200).json({
        success: true,
        message: "Column updated successfully",
        data: result,
    });
};

export const deleteColumn = async (req: Request, res: Response) => {
    const result = await BoardColumnService.deleteColumn(req);

    return res.status(ResponseStatus.NO_CONTENT).json({
        success: true,
        message: "Column deleted successfully",
        data: result,
    });
};