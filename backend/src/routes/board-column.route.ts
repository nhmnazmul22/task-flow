import {Router} from "express";
import * as BoardColumnController from "@/controllers/board-column.controller.js";
import {validationMiddleware} from "@/middlewares/validation.middleware.js";
import {
    createBoardColumnSchema,
    reorderBoardColumnsSchema,
    updateBoardColumnSchema,
} from "@/validations/board.validation.js";
import {
    workspaceBoardManagerMiddleware,
    workspaceMemberOnlyMiddleware,
} from "@/middlewares/rbac.middleware.js";

const boardColumnRouter = Router({mergeParams: true});

boardColumnRouter.get("/", workspaceMemberOnlyMiddleware, BoardColumnController.getBoardColumns);

boardColumnRouter.post(
    "/",
    workspaceBoardManagerMiddleware,
    validationMiddleware(createBoardColumnSchema),
    BoardColumnController.createColumn,
);

boardColumnRouter.put(
    "/reorder",
    workspaceBoardManagerMiddleware,
    validationMiddleware(reorderBoardColumnsSchema),
    BoardColumnController.reorderColumns,
);

boardColumnRouter.put(
    "/:columnId",
    workspaceBoardManagerMiddleware,
    validationMiddleware(updateBoardColumnSchema),
    BoardColumnController.updateColumn,
);

boardColumnRouter.delete(
    "/:columnId",
    workspaceBoardManagerMiddleware,
    BoardColumnController.deleteColumn,
);

export default boardColumnRouter;
