import z from "zod";
import { BOARD_COLUMN_STATUSES } from "@/types/board";

export const boardSchema = z.object({
  name: z.string().trim().min(1, "Board name is required"),
  projectId: z.string().trim().min(1).nullable().optional(),
});

export type BoardFormData = z.infer<typeof boardSchema>;

export const boardColumnSchema = z.object({
  title: z.string().trim().min(1, "Column title is required"),
  status: z.enum(BOARD_COLUMN_STATUSES),
});

export type BoardColumnFormData = z.infer<typeof boardColumnSchema>;
