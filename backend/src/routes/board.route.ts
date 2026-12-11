import {Router} from "express";
import * as BoardController from "@/controllers/board.controller.js";
import {validationMiddleware} from "@/middlewares/validation.middleware.js";
import {createBoardSchema, updateBoardSchema} from "@/validations/board.validation.js";
import {
    workspaceBoardManagerMiddleware,
    workspaceMemberOnlyMiddleware,
} from "@/middlewares/rbac.middleware.js";
import boardColumnRouter from "@/routes/board-column.route.js";
import taskRouter from "@/routes/task.route.js";

const boardRouter = Router();

boardRouter.post(
    "/:id/boards",
    workspaceBoardManagerMiddleware,
    validationMiddleware(createBoardSchema),
    BoardController.createBoard,
);

boardRouter.get(
    "/:id/boards",
    workspaceMemberOnlyMiddleware,
    BoardController.getWorkspaceBoards,
);

boardRouter.get(
    "/:id/boards/:boardId",
    workspaceMemberOnlyMiddleware,
    BoardController.getBoard,
);

boardRouter.put(
    "/:id/boards/:boardId",
    workspaceBoardManagerMiddleware,
    validationMiddleware(updateBoardSchema),
    BoardController.updateBoard,
);

boardRouter.delete(
    "/:id/boards/:boardId",
    workspaceBoardManagerMiddleware,
    BoardController.deleteBoard,
);

boardRouter.use("/:id/boards/:boardId/columns", boardColumnRouter);
boardRouter.use("/:id/boards/:boardId/tasks", taskRouter);

export default boardRouter;
