import {Router} from "express";
import * as BoardColumnController from "@/controllers/board-column.controller.js";
import * as BoardController from "@/controllers/board.controller.js";
import {validationMiddleware} from "@/middlewares/validation.middleware.js";
import {createBoardColumnSchema, updateBoardColumnSchema} from "@/validations/board.validation.js";
import {workspaceOwnerOrAdminMiddleware} from "@/middlewares/rbac.middleware.js";
import * as BoardColumnService from "@/services/board-column.service.js";
import * as BoardService from "@/services/board.service.js";

const boardColumnRouter = Router();

// Board Columns CRUD
boardColumnRouter.post(
    "/",
    workspaceOwnerOrAdminMiddleware,
    validationMiddleware(createBoardColumnSchema),
    BoardColumnService.createColumns,
);

boardColumnRouter.put(
    "/:columnId",
    workspaceOwnerOrAdminMiddleware,
    validationMiddleware(updateBoardColumnSchema),
    BoardColumnService.updateColumn,
);

boardColumnRouter.delete(
    "/:columnId",
    workspaceOwnerOrAdminMiddleware,
    BoardColumnService.deleteColumn,
);

boardColumnRouter.put(
    "/reorder",
    workspaceOwnerOrAdminMiddleware,
    BoardColumnService.reorderColumns,
);

export default boardColumnRouter;