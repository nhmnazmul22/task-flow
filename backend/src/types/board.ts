import type {HydratedDocument, Schema} from "mongoose";

export interface BoardType {
    _id: string;
    tenant: string | typeof Schema.Types.ObjectId;
    workspaceId: string | typeof Schema.Types.ObjectId;
    name: string;
    columns: BoardColumnType[];
    isActive?: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

export type BoardDocument = HydratedDocument<BoardType>;

export interface BoardColumnType {
    id: string;
    title: string;
    status: "backlog" | "task" | "inProgress" | "QA" | "completed";
    cards: string[]; // card IDs
    position: number;
}

export interface BoardColumnFormType {
    title: string;
    status: "backlog" | "task" | "inProgress" | "QA" | "completed";
}