import z from "zod";
import {BOARD_COLUMN_STATUSES} from "@/types/board.js";

const boardColumnStatusValues = BOARD_COLUMN_STATUSES;

export const createBoardSchema = z.object({
    name: z.string().trim().min(1, "Board name is required"),
    projectId: z.string().trim().min(1).optional(),
});

export type createBoardPayloadType = z.infer<typeof createBoardSchema>;

export const updateBoardSchema = z.object({
    name: z.string().trim().min(1, "Board name is required").optional(),
    projectId: z.string().trim().min(1).nullable().optional(),
    isActive: z.boolean().optional(),
});

export type updateBoardPayloadType = z.infer<typeof updateBoardSchema>;

export const createBoardColumnSchema = z.object({
    title: z.string().trim().min(1, "Column title is required"),
    status: z.enum(boardColumnStatusValues),
});

export type createBoardColumnPayloadType = z.infer<typeof createBoardColumnSchema>;

export const updateBoardColumnSchema = z.object({
    title: z.string().trim().min(1, "Column title is required").optional(),
    status: z.enum(boardColumnStatusValues).optional(),
});

export type updateBoardColumnPayloadType = z.infer<typeof updateBoardColumnSchema>;

export const reorderBoardColumnsSchema = z.object({
    columnIds: z.array(z.string().trim().min(1)).min(1, "Column ids are required"),
});

export type reorderBoardColumnsPayloadType = z.infer<typeof reorderBoardColumnsSchema>;
