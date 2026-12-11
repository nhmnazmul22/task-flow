import {Router} from "express";
import * as BoardController from "@/controllers/board.controller.js";
import * as BoardColumnController from "@/controllers/board-column.controller.js";
import {validationMiddleware} from "@/middlewares/validation.middleware.js";
import {createBoardColumnSchema, updateBoardColumnSchema} from "@/validations/board.validation.js";
import {workspaceOwnerOrAdminMiddleware} from "@/middlewares/rbac.middleware.js";
import * as BoardColumnService from "@/services/board-column.service.js";
import * as BoardService from "@/services/board.service.js";

const boardRouter = Router();

// Board CRUD
boardRouter.post(
    "/",
    workspaceOwnerOrAdminMiddleware,
    BoardController.createBoard,
);

boardRouter.put(
    "/:boardId",
    workspaceOwnerOrAdminMiddleware,
    BoardController.updateBoard,
);

boardRouter.delete(
    "/:boardId",
    workspaceOwnerOrAdminMiddleware,
    BoardController.deleteBoard,
);

/**
 * Board Columns
 * - POST /workspaces/:id/boards/:boardId/columns - create default columns
 * - PUT /workspaces/:id/boards/:boardId/columns - update columns order
 * - DELETE /workspaces/:id/boards/:boardId/columns/:columnId - delete column
 */
boardRouter.post(
    "/:boardId/columns",
    workspaceOwnerOrAdminMiddleware,
    BoardController.createColumns,
);

boardRouter.put(
    "/:boardId/columns/reorder",
    workspaceOwnerOrAdminMiddleware,
    BoardColumnController.reorderColumns,
);

boardRouter.delete(
    "/:boardId/columns/:columnId",
    workspaceOwnerOrAdminMiddleware,
    BoardColumnController.deleteColumn,
);

boardRouter.post(
    "/:boardId/columns",
    workspaceOwnerOrAdminMiddleware,
    validationMiddleware(createBoardColumnSchema),
    BoardColumnController.createColumns,
);

boardRouter.put(
    "/:boardId/columns",
    workspaceOwnerOrAdminMiddleware,
    validationMiddleware(updateBoardColumnSchema),
    BoardColumnController.updateColumn,
);

export default boardRouter;