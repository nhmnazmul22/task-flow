import * as BoardColumnService from "@/services/board-column.service.js";
import ResponseStatus from "@/config/status.js";
import type {Request, Response} from "express";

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

    return res.status(ResponseStatus.OK).json({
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

export const reorderColumns = async (req: Request, res: Response) => {
    const result = await BoardColumnService.reorderColumns(req.body);

    return res.status(ResponseStatus.OK).json({
        success: true,
        message: "Columns reordered successfully",
        data: result,
    });
};