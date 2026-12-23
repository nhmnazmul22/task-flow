import type {HydratedDocument, Schema} from "mongoose";

export const BOARD_COLUMN_STATUSES = [
    "backlog",
    "task",
    "inProgress",
    "QA",
    "completed",
] as const;

export type BoardColumnStatus = (typeof BOARD_COLUMN_STATUSES)[number];

export const normalizeColumnTitle = (title: string): string =>
    title
        .trim()
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/\s([A-Z])(?=[a-z])/g, (_match, letter: string) => ` ${letter.toLowerCase()}`)
        .replace(/^./, (character) => character.toUpperCase());

export interface BoardType {
    tenant: string | typeof Schema.Types.ObjectId;
    workspaceId: string | typeof Schema.Types.ObjectId;
    name: string;
    projectId?: string | typeof Schema.Types.ObjectId | null;
    isActive?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export type BoardDocument = HydratedDocument<BoardType>;

export interface BoardColumnType {
    tenant: string | typeof Schema.Types.ObjectId;
    boardId: string | typeof Schema.Types.ObjectId;
    title: string;
    status: BoardColumnStatus;
    cards: string[];
    position: number;
    createdAt?: Date;
    updatedAt?: Date;
}

export type BoardColumnDocument = HydratedDocument<BoardColumnType>;
