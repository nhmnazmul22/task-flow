import {Router} from "express";
import * as TaskController from "@/controllers/task.controller.js";
import {validationMiddleware} from "@/middlewares/validation.middleware.js";
import {createTaskSchema, updateTaskSchema} from "@/validations/task.validation.js";
import {workspaceBoardManagerMiddleware} from "@/middlewares/rbac.middleware.js";

const taskRouter = Router({mergeParams: true});

taskRouter.get("/", workspaceBoardManagerMiddleware, TaskController.getBoardTasks);

taskRouter.post(
    "/",
    workspaceBoardManagerMiddleware,
    validationMiddleware(createTaskSchema),
    TaskController.createTask,
);

taskRouter.get(
    "/:taskId",
    workspaceBoardManagerMiddleware,
    TaskController.getTask,
);

taskRouter.put(
    "/:taskId",
    workspaceBoardManagerMiddleware,
    validationMiddleware(updateTaskSchema),
    TaskController.updateTask,
);

taskRouter.delete(
    "/:taskId",
    workspaceBoardManagerMiddleware,
    TaskController.deleteTask,
);

export default taskRouter;
