import ResponseStatus from "@/config/status.js";
import * as DashboardService from "@/services/dashboard.service.js";
import type {Request, Response} from "express";

export const getPersonalTasks = async (req: Request, res: Response) => {
    const result = await DashboardService.getPersonalTasks(req);

    return res.status(ResponseStatus.SUCCESS).json({
        success: true,
        message: "Personal tasks retrieved successfully",
        data: result,
    });
};
