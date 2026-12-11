import * as BoardColumnService from "@/services/board-column.service.js";
import ResponseStatus from "@/config/status.js";
import type {Request, Response} from "express";

export const getBoardColumns = async (req: Request, res: Response) => {
    const result = await BoardColumnService.getBoardColumns(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Columns fetched successfully",
        data: result,
    });
};

export const createColumn = async (req: Request, res: Response) => {
    const result = await BoardColumnService.createColumn(req);

    return res.status(ResponseStatus.CREATED).json({
        success: true,
        message: "Column created successfully",
        data: result,
    });
};

export const updateColumn = async (req: Request, res: Response) => {
    const result = await BoardColumnService.updateColumn(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Column updated successfully",
        data: result,
    });
};

export const deleteColumn = async (req: Request, res: Response) => {
    await BoardColumnService.deleteColumn(req);

    return res.status(ResponseStatus.NO_CONTENT).send();
};

export const reorderColumns = async (req: Request, res: Response) => {
    const result = await BoardColumnService.reorderBoardColumns(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Columns reordered successfully",
        data: result,
    });
};
