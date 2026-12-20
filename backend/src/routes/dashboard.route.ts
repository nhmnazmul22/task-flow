import {Router} from "express";
import * as DashboardController from "@/controllers/dashboard.controller.js";

const dashboardRouter = Router();

dashboardRouter.get("/tasks", DashboardController.getPersonalTasks);

export default dashboardRouter;
